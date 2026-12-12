import csv
import io
import os
import re
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, BackgroundTasks, Depends, File, HTTPException, Request, UploadFile, status
from fastapi.responses import HTMLResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.deps import CurrentUser, require_permission
from app.db import AsyncSessionLocal, get_db
from app.models.campaign import CampaignStatus, EmailCampaign, EmailSend
from app.schemas.email import (
    CampaignCreate, CampaignOut, CampaignSendOut, CsvParseResult, CsvRecipientError, ExtraRecipientIn,
    SegmentFilter, SegmentPreviewOut, SegmentRecipientOut, UploadOut,
)
from app.services import crm_client
from app.services.flyer_renderer import render_campaign_html
from app.services.sender import SmtpNotConfigured, send_batch
from app.services.settings_service import get_effective_settings
from app.services.unsubscribe import unsubscribe_url as make_unsubscribe_url, verify_token

router = APIRouter(prefix="/email", tags=["email"])

ALLOWED_IMAGE_EXT = {".png", ".jpg", ".jpeg", ".webp", ".gif"}


@router.get("/config")
async def config_status(
    db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("email:write")),
):
    """Lets the composer show "SMTP not configured yet" instead of silently
    failing every send — no fake "sent" state is ever shown."""
    effective = await get_effective_settings(db)
    return {"smtp_configured": effective.smtp_configured, "from_email": effective.from_email, "from_name": effective.from_name}


@router.post("/uploads", response_model=UploadOut)
async def upload_banner(file: UploadFile = File(...), user: CurrentUser = Depends(require_permission("email:write"))):
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED_IMAGE_EXT:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Unsupported image type")
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    name = f"{uuid.uuid4().hex}{ext}"
    dest = os.path.join(settings.UPLOAD_DIR, name)
    content = await file.read()
    if len(content) > 8 * 1024 * 1024:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Image too large (max 8MB)")
    with open(dest, "wb") as f:
        f.write(content)
    return UploadOut(url=f"{settings.PUBLIC_BASE_URL}/api/email/static/{name}")


_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
_CSV_COLUMN_ALIASES = {
    "name": "name", "full name": "name", "recipient name": "name", "passenger name": "name",
    "email": "email", "email address": "email",
}


@router.post("/recipients/parse-csv", response_model=CsvParseResult)
async def parse_recipients_csv(
    file: UploadFile = File(...), user: CurrentUser = Depends(require_permission("email:write")),
):
    """Parses an ad-hoc recipient list (name optional, email required) for a
    one-off send — these people don't need to already exist in the CRM."""
    raw = await file.read()
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "File must be UTF-8 encoded CSV")

    reader = csv.DictReader(io.StringIO(text))
    if not reader.fieldnames:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "CSV has no header row")
    field_map = {raw_name: _CSV_COLUMN_ALIASES.get((raw_name or "").strip().lower()) for raw_name in reader.fieldnames}

    recipients: list[ExtraRecipientIn] = []
    errors: list[CsvRecipientError] = []
    seen_emails: set[str] = set()
    total_rows = 0

    for i, raw_row in enumerate(reader, start=2):
        total_rows += 1
        row = {field_map[k]: (v or "").strip() for k, v in raw_row.items() if field_map.get(k)}
        email = (row.get("email") or "").lower()
        if not email:
            errors.append(CsvRecipientError(row=i, reason="Missing email"))
            continue
        if not _EMAIL_RE.match(email):
            errors.append(CsvRecipientError(row=i, reason=f"Invalid email: {email}"))
            continue
        if email in seen_emails:
            errors.append(CsvRecipientError(row=i, reason="Duplicate email in file"))
            continue
        seen_emails.add(email)
        recipients.append(ExtraRecipientIn(name=row.get("name") or None, email=email))

    return CsvParseResult(total_rows=total_rows, recipients=recipients, errors=errors[:50])


@router.post("/recipients/preview", response_model=SegmentPreviewOut)
async def preview_recipients(
    body: SegmentFilter,
    request: Request,
    user: CurrentUser = Depends(require_permission("email:write")),
):
    auth_header = request.headers.get("Authorization", "")
    data = await crm_client.resolve_segment(auth_header, body.model_dump())
    return SegmentPreviewOut(
        total_matched=data["total_matched"], with_email=data["with_email"], with_phone=data["with_phone"],
        sample=[SegmentRecipientOut(**r) for r in data["sample"]],
    )


@router.get("/campaigns", response_model=list[CampaignOut])
async def list_campaigns(
    db: AsyncSession = Depends(get_db), user: CurrentUser = Depends(require_permission("email:write")),
):
    rows = (await db.execute(select(EmailCampaign).order_by(EmailCampaign.created_at.desc()))).scalars().all()
    return rows


@router.get("/campaigns/{campaign_id}", response_model=CampaignOut)
async def get_campaign(
    campaign_id: str, db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("email:write")),
):
    row = (await db.execute(select(EmailCampaign).where(EmailCampaign.id == campaign_id))).scalar_one_or_none()
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Campaign not found")
    return row


@router.get("/campaigns/{campaign_id}/sends", response_model=list[CampaignSendOut])
async def list_sends(
    campaign_id: str, db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("email:write")),
):
    rows = (
        await db.execute(select(EmailSend).where(EmailSend.campaign_id == campaign_id).order_by(EmailSend.created_at))
    ).scalars().all()
    return rows


@router.post("/campaigns", response_model=CampaignOut)
async def create_and_send_campaign(
    body: CampaignCreate,
    request: Request,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("email:write")),
):
    if body.source == "manual":
        seen: set[str] = set()
        recipients = []
        for r in body.extra_recipients:
            email = r.email.strip().lower()
            if not email or email in seen:
                continue
            seen.add(email)
            recipients.append({"id": None, "name": r.name or email, "email": email})
        if not recipients:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "No recipients given — add at least one email")
    else:
        auth_header = request.headers.get("Authorization", "")
        segment_data = await crm_client.resolve_segment(auth_header, body.segment.model_dump())
        recipients = segment_data["recipients"]
        if not recipients:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "No passengers match this segment (with a known email)")
    if len(recipients) > settings.MAX_RECIPIENTS_PER_SEND:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Segment too large ({len(recipients)}); max {settings.MAX_RECIPIENTS_PER_SEND} per send")

    cc_emails = list(dict.fromkeys(e.strip().lower() for e in body.cc_emails if e.strip()))
    reply_to = body.reply_to.strip() or None if body.reply_to else None

    campaign = EmailCampaign(
        name=body.name, subject=body.subject, preheader=body.preheader,
        banner_image_url=body.banner_image_url, headline=body.headline, subheading=body.subheading,
        body_html=body.body_html, promo_route=body.promo_route, promo_price=body.promo_price,
        travel_window=body.travel_window, cta_label=body.cta_label, cta_url=body.cta_url,
        cc_emails=cc_emails, reply_to=reply_to,
        segment_filters=body.segment.model_dump(), status=CampaignStatus.SENDING,
        recipient_count=len(recipients), created_by_id=user.id, created_by_name=user.email,
    )
    db.add(campaign)
    await db.flush()
    campaign_id = campaign.id

    for r in recipients:
        db.add(EmailSend(campaign_id=campaign_id, passenger_id=r["id"], recipient_name=r["name"], recipient_email=r["email"]))
    await db.commit()
    await db.refresh(campaign)

    background_tasks.add_task(_run_send, campaign_id, body.model_dump(), recipients, cc_emails, reply_to)
    return campaign


async def _run_send(
    campaign_id: str, body: dict, recipients: list[dict], cc_emails: list[str] | None = None,
    reply_to: str | None = None,
) -> None:
    sent, failed = 0, 0
    async with AsyncSessionLocal() as db:
        effective = await get_effective_settings(db)
        logo_url = effective.logo_url
        send_rows = (
            await db.execute(select(EmailSend).where(EmailSend.campaign_id == campaign_id))
        ).scalars().all()
        send_by_recipient = {(row.passenger_id, row.recipient_email): row for row in send_rows}

        items: list[tuple[str, str, str, str | None]] = []
        rows_in_order: list[EmailSend] = []
        for r in recipients:
            row = send_by_recipient.get((r["id"], r["email"]))
            if row is None:
                continue
            # Ad-hoc (CSV/typed-in) recipients aren't CRM passengers, so there's
            # no record to opt out of — skip the unsubscribe link for them.
            unsub = make_unsubscribe_url(r["id"]) if r["id"] else None
            html = render_campaign_html(
                recipient_name=r["name"], headline=body["headline"], subheading=body.get("subheading"),
                body_html=body.get("body_html"), banner_image_url=body.get("banner_image_url"),
                promo_route=body.get("promo_route"), promo_price=body.get("promo_price"),
                travel_window=body.get("travel_window"), cta_label=body["cta_label"], cta_url=body["cta_url"],
                logo_url=logo_url, unsubscribe_url=unsub, signature=effective.signature,
            )
            items.append((r["email"], body["subject"], html, unsub))
            rows_in_order.append(row)

        try:
            results = await send_batch(
                items, host=effective.host, port=effective.port, user=effective.user,
                password=effective.password, use_tls=effective.use_tls,
                from_email=effective.from_email, from_name=effective.from_name,
                cc_emails=cc_emails, reply_to=reply_to,
            )
            for row, (_, error) in zip(rows_in_order, results):
                if error is None:
                    row.status = "sent"
                    row.sent_at = datetime.now(timezone.utc)
                    sent += 1
                else:
                    row.status = "failed"
                    row.error = str(error)[:500]
                    failed += 1
        except SmtpNotConfigured as exc:
            for row in rows_in_order:
                row.status = "failed"
                row.error = str(exc)
            failed = len(rows_in_order)
        await db.flush()

        campaign = (await db.execute(select(EmailCampaign).where(EmailCampaign.id == campaign_id))).scalar_one_or_none()
        if campaign is not None:
            campaign.sent_count = sent
            campaign.failed_count = failed
            campaign.status = CampaignStatus.COMPLETED if failed == 0 or sent > 0 else CampaignStatus.FAILED
            campaign.sent_at = datetime.now(timezone.utc)
            if failed and not campaign.last_error:
                campaign.last_error = f"{failed} recipient(s) failed — see per-recipient errors"
        await db.commit()


@router.get("/unsubscribe", response_class=HTMLResponse)
async def unsubscribe(pid: str, token: str):
    """Public, unauthenticated — this is the link a passenger clicks from
    their inbox. Token-verified instead of JWT-gated since there's no staff
    session behind it."""
    if not verify_token(pid, token):
        return HTMLResponse("<p style='font-family:sans-serif;padding:2rem;'>This unsubscribe link is invalid.</p>", status_code=400)
    try:
        await crm_client.opt_out_passenger(pid)
    except Exception:  # noqa: BLE001 — show the passenger a clean page either way
        pass
    return HTMLResponse(
        "<div style='font-family:-apple-system,Segoe UI,Arial,sans-serif;max-width:420px;margin:4rem auto;text-align:center;"
        "color:#0f2630;'><h2 style='color:#023f57;'>You've been unsubscribed</h2>"
        "<p style='color:#5b7480;'>You won't receive further marketing emails from Skyward Airlines. "
        "You may still receive essential booking/transactional messages.</p></div>"
    )
