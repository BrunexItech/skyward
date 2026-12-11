from datetime import datetime, timezone

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.deps import CurrentUser, require_permission
from app.db import AsyncSessionLocal, get_db
from app.models.campaign import CampaignStatus, Channel, MessagingCampaign, MessagingSend
from app.models.phone_book import PhoneBookContact
from app.schemas.messaging import CampaignCreate, CampaignOut, CampaignSendOut, SegmentFilter, SegmentPreviewOut
from app.services import crm_client, provider
from app.services.settings_service import EffectiveSettings, get_effective_settings

router = APIRouter(prefix="/messaging", tags=["messaging"])


@router.get("/config")
async def config_status(
    db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("messaging:write")),
):
    effective = await get_effective_settings(db)
    return {
        "sms_ready": effective.sms_ready,
        "sms_provider_name": effective.sms_provider_name,
        "whatsapp_cloud_ready": effective.whatsapp_cloud_ready,
    }


@router.post("/recipients/preview", response_model=SegmentPreviewOut)
async def preview_recipients(
    body: SegmentFilter,
    request: Request,
    user: CurrentUser = Depends(require_permission("messaging:write")),
):
    auth_header = request.headers.get("Authorization", "")
    data = await crm_client.resolve_segment(auth_header, body.model_dump())
    recipients = data["recipients"]
    return SegmentPreviewOut(total_matched=data["total_matched"], with_phone=data["with_phone"], sample=recipients[:8])


@router.get("/campaigns", response_model=list[CampaignOut])
async def list_campaigns(
    channel: str | None = None,
    db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("messaging:read")),
):
    stmt = select(MessagingCampaign).order_by(MessagingCampaign.created_at.desc())
    if channel:
        stmt = stmt.where(MessagingCampaign.channel == channel)
    rows = (await db.execute(stmt)).scalars().all()
    return rows


@router.get("/campaigns/{campaign_id}", response_model=CampaignOut)
async def get_campaign(
    campaign_id: str,
    db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("messaging:read")),
):
    row = (await db.execute(select(MessagingCampaign).where(MessagingCampaign.id == campaign_id))).scalar_one_or_none()
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Campaign not found")
    return row


@router.get("/campaigns/{campaign_id}/sends", response_model=list[CampaignSendOut])
async def list_sends(
    campaign_id: str,
    db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("messaging:read")),
):
    rows = (await db.execute(select(MessagingSend).where(MessagingSend.campaign_id == campaign_id))).scalars().all()
    return rows


@router.post("/campaigns", response_model=CampaignOut)
async def create_campaign(
    body: CampaignCreate,
    request: Request,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("messaging:write")),
):
    if body.channel not in ("whatsapp", "sms"):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "channel must be 'whatsapp' or 'sms'")

    from_phone_book = bool(body.phone_book_ids)
    from_manual = bool(body.extra_numbers)
    if from_phone_book and body.channel != "whatsapp":
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Phone book contacts can only be messaged over WhatsApp")

    if from_manual:
        seen_phones: set[str] = set()
        recipients = []
        for raw in body.extra_numbers:
            phone = provider.normalize_phone(raw) or raw.strip()
            if not phone or phone in seen_phones:
                continue
            seen_phones.add(phone)
            recipients.append({"id": None, "name": phone, "phone": phone})
        if not recipients:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "No valid phone numbers were given")
    elif from_phone_book:
        contacts = (
            await db.execute(select(PhoneBookContact).where(PhoneBookContact.phone_book_id.in_(body.phone_book_ids)))
        ).scalars().all()
        seen_phones: set[str] = set()
        recipients = []
        for c in contacts:
            if c.phone in seen_phones:
                continue
            seen_phones.add(c.phone)
            recipients.append({"id": c.id, "name": c.name or c.phone, "phone": c.phone})
        if not recipients:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Selected phone book(s) have no contacts")
    else:
        auth_header = request.headers.get("Authorization", "")
        segment_data = await crm_client.resolve_segment(auth_header, body.segment.model_dump())
        recipients = segment_data["recipients"]
        if not recipients:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "No passengers match this segment (with a known phone number)")

    if len(recipients) > settings.MAX_RECIPIENTS_PER_SEND:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Segment too large ({len(recipients)}); max {settings.MAX_RECIPIENTS_PER_SEND} per send")

    campaign = MessagingCampaign(
        channel=Channel(body.channel), name=body.name, body=body.body,
        segment_filters=(
            {"extra_numbers": True} if from_manual
            else {"phone_book_ids": body.phone_book_ids} if from_phone_book
            else body.segment.model_dump()
        ),
        status=CampaignStatus.SENDING,
        recipient_count=len(recipients), created_by_id=user.id, created_by_name=user.email,
    )
    db.add(campaign)
    await db.flush()
    campaign_id = campaign.id

    for r in recipients:
        phone = provider.normalize_phone(r["phone"]) or r["phone"]
        send = MessagingSend(campaign_id=campaign_id, recipient_name=r["name"], recipient_phone=phone)
        if from_phone_book:
            send.phone_book_contact_id = r["id"]
        else:
            send.passenger_id = r["id"]
        db.add(send)
    await db.commit()
    await db.refresh(campaign)

    background_tasks.add_task(_run_send, campaign_id, body.channel, body.body, recipients)
    return campaign


async def _run_send(campaign_id: str, channel: str, body: str, recipients: list[dict]) -> None:
    sent, failed = 0, 0
    async with AsyncSessionLocal() as db:
        effective = await get_effective_settings(db)
        send_rows = (await db.execute(select(MessagingSend).where(MessagingSend.campaign_id == campaign_id))).scalars().all()
        send_by_recipient = {(row.passenger_id or row.phone_book_contact_id): row for row in send_rows}

        for r in recipients:
            row = send_by_recipient.get(r["id"])
            if row is None:
                continue
            phone = provider.normalize_phone(r["phone"]) or r["phone"]
            try:
                if channel == "whatsapp":
                    result = await provider.send_whatsapp(phone, body, effective)
                else:
                    result = await provider.send_sms(phone, body, effective)
                row.provider = result.provider
                if result.ok:
                    row.status = "sent"
                    row.sent_at = datetime.now(timezone.utc)
                    sent += 1
                else:
                    row.status = "failed"
                    row.error = result.error
                    failed += 1
            except Exception as exc:  # noqa: BLE001 — one bad recipient must not kill the batch
                row.status = "failed"
                row.error = str(exc)[:500]
                failed += 1
            await db.flush()

        campaign = (await db.execute(select(MessagingCampaign).where(MessagingCampaign.id == campaign_id))).scalar_one_or_none()
        if campaign is not None:
            campaign.sent_count = sent
            campaign.failed_count = failed
            campaign.status = CampaignStatus.COMPLETED if failed == 0 else (CampaignStatus.FAILED if sent == 0 else CampaignStatus.COMPLETED)
            campaign.sent_at = datetime.now(timezone.utc)
        await db.commit()
