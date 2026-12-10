from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Header, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.deps import CurrentUser, require_permission
from app.db import get_db
from app.models.passenger import Passenger, PassengerSource, PassengerStage
from app.models.social_lead import SocialLead, SocialLeadStatus
from app.schemas.crm import PassengerOut, SocialLeadConvert, SocialLeadIngest, SocialLeadOut

router = APIRouter(prefix="/crm/leads", tags=["social-leads"])


def _verify_ingest_token(x_ingest_token: str | None = Header(default=None)):
    if x_ingest_token != settings.LEAD_INGEST_TOKEN:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid ingest token")


@router.post("/ingest", response_model=SocialLeadOut, dependencies=[Depends(_verify_ingest_token)])
async def ingest_lead(body: SocialLeadIngest, db: AsyncSession = Depends(get_db)):
    """Service-to-service intake: the future social-service calls this
    (authenticated with X-Ingest-Token, not a staff JWT) every time it polls
    Upload Post's /comments or /dms/conversations and spots a buying signal.
    For now this is also the endpoint a manual test POST exercises."""
    lead = SocialLead(
        **body.model_dump(),
        is_lead=True,
        detected_at=datetime.now(timezone.utc),
        last_message_at=datetime.now(timezone.utc),
    )
    db.add(lead)
    await db.commit()
    await db.refresh(lead)
    return lead


@router.get("", response_model=list[SocialLeadOut])
async def list_leads(
    status_filter: str | None = None,
    db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("crm:read")),
):
    stmt = select(SocialLead).order_by(SocialLead.created_at.desc())
    if status_filter:
        stmt = stmt.where(SocialLead.status == status_filter)
    rows = (await db.execute(stmt)).scalars().all()
    return rows


@router.get("/summary")
async def leads_summary(db: AsyncSession = Depends(get_db), user: CurrentUser = Depends(require_permission("crm:read"))):
    rows = (await db.execute(select(SocialLead.status))).all()
    new_count = sum(1 for r in rows if r[0] == SocialLeadStatus.NEW)
    return {"new": new_count, "total": len(rows)}


@router.patch("/{lead_id}/status", response_model=SocialLeadOut)
async def set_lead_status(
    lead_id: str,
    new_status: str,
    db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("crm:write")),
):
    lead = (await db.execute(select(SocialLead).where(SocialLead.id == lead_id))).scalar_one_or_none()
    if lead is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Lead not found")
    lead.status = SocialLeadStatus(new_status)
    await db.commit()
    await db.refresh(lead)
    return lead


@router.post("/{lead_id}/convert", response_model=PassengerOut)
async def convert_lead(
    lead_id: str,
    body: SocialLeadConvert,
    db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("crm:write")),
):
    lead = (await db.execute(select(SocialLead).where(SocialLead.id == lead_id))).scalar_one_or_none()
    if lead is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Lead not found")
    if lead.converted_passenger_id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Lead already converted")

    passenger = Passenger(
        name=body.name or lead.author_name,
        email=body.email,
        phone=body.phone,
        preferred_route=lead.route_interest,
        source=PassengerSource.SOCIAL,
        stage=PassengerStage.INQUIRY,
        instagram_handle=lead.author_handle if lead.platform == "instagram" else None,
        twitter_handle=lead.author_handle if lead.platform == "x" else None,
        ai_summary=lead.ai_summary,
        social_lead_id=lead.id,
        owner_id=user.id,
    )
    db.add(passenger)
    await db.flush()

    lead.status = SocialLeadStatus.CONVERTED
    lead.converted_passenger_id = passenger.id
    await db.commit()
    await db.refresh(passenger)
    return passenger
