import csv
import io
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, File, Header, HTTPException, UploadFile, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.core.deps import CurrentUser, require_permission
from app.db import get_db
from app.models.booking_interest import BookingInterest, BookingStatus
from app.models.passenger import LoyaltyTier, Passenger, PassengerSource, PassengerStage
from app.models.passenger_interaction import PassengerInteraction
from app.models.routes import SKYWARD_DESTINATIONS
from app.schemas.crm import (
    ActivityItem, BookingCreate, BookingOut, CrmStats, ImportError_, ImportSummary, InteractionCreate, InteractionOut,
    PassengerCreate, PassengerListItem, PassengerOut, PassengerUpdate, PipelineStat,
    SegmentRecipient, SegmentSummary,
)

router = APIRouter(prefix="/crm", tags=["crm"])


def _verify_internal_token(x_ingest_token: str | None = Header(default=None)):
    """Same shared-secret pattern as /crm/leads/ingest — lets another
    service (here, the email service acting on an unsubscribe click) write
    to the CRM without a staff JWT."""
    if x_ingest_token != settings.LEAD_INGEST_TOKEN:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid internal token")


@router.get("/routes")
async def list_routes(user: CurrentUser = Depends(require_permission("crm:read"))):
    return {"destinations": SKYWARD_DESTINATIONS}


@router.get("/audience/segment", response_model=SegmentSummary)
async def audience_segment(
    stage: str | None = None,
    loyalty_tier: str | None = None,
    preferred_route: str | None = None,
    source: str | None = None,
    require_email: bool = True,
    require_phone: bool = False,
    db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("crm:read")),
):
    """Resolves a filter into the exact list of passengers it matches, so
    staff can see who a bulk email/SMS send will actually reach before they
    send it — used by the email service's recipient-preview step."""
    stmt = select(Passenger)
    if stage:
        stmt = stmt.where(Passenger.stage == stage)
    if loyalty_tier:
        stmt = stmt.where(Passenger.loyalty_tier == loyalty_tier)
    if preferred_route:
        stmt = stmt.where(Passenger.preferred_route == preferred_route)
    if source:
        stmt = stmt.where(Passenger.source == source)
    rows = (await db.execute(stmt.order_by(Passenger.created_at.desc()))).scalars().all()

    recipients = [
        SegmentRecipient(
            id=p.id, name=p.name, email=p.email, phone=p.phone,
            loyalty_tier=p.loyalty_tier.value if hasattr(p.loyalty_tier, "value") else p.loyalty_tier,
            preferred_route=p.preferred_route,
            stage=p.stage.value if hasattr(p.stage, "value") else p.stage,
        )
        for p in rows
    ]
    opted_out_ids = {p.id for p in rows if p.email_opt_out}
    with_email = [r for r in recipients if r.email]
    with_phone = [r for r in recipients if r.phone]
    matched = recipients
    if require_email:
        # Opted-out passengers are never emailed, regardless of segment —
        # this is the only place that needs to check it, since every
        # email send resolves its recipients through this endpoint.
        matched = [r for r in matched if r.email and r.id not in opted_out_ids]
    if require_phone:
        matched = [r for r in matched if r.phone]
    return SegmentSummary(
        total_matched=len(recipients),
        with_email=len(with_email),
        with_phone=len(with_phone),
        sample=matched[:8],
        recipients=matched,
    )


@router.get("/stats", response_model=CrmStats)
async def stats(db: AsyncSession = Depends(get_db), user: CurrentUser = Depends(require_permission("crm:read"))):
    total = (await db.execute(select(func.count()).select_from(Passenger))).scalar_one()
    since = datetime.now(timezone.utc) - timedelta(days=7)
    new_leads = (
        await db.execute(select(func.count()).select_from(Passenger).where(Passenger.created_at >= since))
    ).scalar_one()
    month_start = datetime.now(timezone.utc).replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    booked = (
        await db.execute(
            select(func.count()).select_from(BookingInterest).where(
                BookingInterest.status.in_([BookingStatus.BOOKED, BookingStatus.FLOWN]),
                BookingInterest.created_at >= month_start,
            )
        )
    ).scalar_one()
    pipeline_rows = (
        await db.execute(select(Passenger.stage, func.count()).group_by(Passenger.stage))
    ).all()
    pipeline = {row[0].value: row[1] for row in pipeline_rows}
    ordered = [PipelineStat(stage=s.value, count=pipeline.get(s.value, 0)) for s in PassengerStage]
    return CrmStats(total_passengers=total, new_leads_7d=new_leads, booked_this_month=booked, pipeline=ordered)


@router.get("/activity/recent", response_model=list[ActivityItem])
async def recent_activity(
    limit: int = 15,
    db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("crm:read")),
):
    """Every logged touchpoint across all passengers, newest first — the
    cross-passenger trail a manager checks to see whether leads are
    actually being followed up on."""
    stmt = (
        select(PassengerInteraction, Passenger.name)
        .join(Passenger, Passenger.id == PassengerInteraction.passenger_id)
        .order_by(PassengerInteraction.occurred_at.desc())
        .limit(min(limit, 50))
    )
    rows = (await db.execute(stmt)).all()
    return [
        ActivityItem(
            id=interaction.id, passenger_id=interaction.passenger_id, passenger_name=name,
            kind=interaction.kind, direction=interaction.direction, note=interaction.note,
            occurred_at=interaction.occurred_at,
        )
        for interaction, name in rows
    ]


@router.get("/passengers", response_model=list[PassengerListItem])
async def list_passengers(
    stage: str | None = None,
    q: str | None = None,
    limit: int = 25,
    offset: int = 0,
    db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("crm:read")),
):
    stmt = select(Passenger)
    if stage:
        stmt = stmt.where(Passenger.stage == stage)
    if q:
        like = f"%{q}%"
        stmt = stmt.where(Passenger.name.ilike(like) | Passenger.email.ilike(like) | Passenger.phone.ilike(like))
    stmt = stmt.order_by(Passenger.created_at.desc()).offset(offset).limit(min(limit, 100))
    rows = (await db.execute(stmt)).scalars().all()
    return rows


@router.post("/passengers", response_model=PassengerOut)
async def create_passenger(
    body: PassengerCreate,
    db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("crm:write")),
):
    passenger = Passenger(**body.model_dump(), owner_id=user.id)
    db.add(passenger)
    await db.commit()
    await db.refresh(passenger, attribute_names=["bookings"])
    return passenger


_CSV_COLUMN_ALIASES = {
    "name": "name", "full name": "name", "passenger name": "name",
    "email": "email", "email address": "email",
    "phone": "phone", "phone number": "phone", "mobile": "phone",
    "preferred_route": "preferred_route", "preferred route": "preferred_route", "route": "preferred_route",
    "loyalty_tier": "loyalty_tier", "loyalty tier": "loyalty_tier", "loyalty": "loyalty_tier",
    "stage": "stage",
    "nationality": "nationality",
    "passport_number": "passport_number", "passport number": "passport_number", "passport": "passport_number",
    "frequent_flyer_number": "frequent_flyer_number", "frequent flyer number": "frequent_flyer_number", "ffn": "frequent_flyer_number",
    "location": "location",
    "country": "country",
    "notes": "notes",
    "tags": "tags",
}
_VALID_LOYALTY = {t.value for t in LoyaltyTier}
_VALID_STAGE = {s.value for s in PassengerStage}


@router.post("/passengers/import", response_model=ImportSummary)
async def import_passengers(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("crm:write")),
):
    """Bulk-loads existing passengers from a CSV export (of a spreadsheet,
    another CRM, a booking system, etc.) instead of adding them one at a
    time. Expected columns (any order, header spelling is forgiving): name,
    email, phone, preferred_route, loyalty_tier, stage, nationality,
    passport_number, frequent_flyer_number, location, country, notes, tags
    (semicolon-separated). Only "name" is required per row."""
    raw = await file.read()
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "File must be UTF-8 encoded CSV")

    reader = csv.DictReader(io.StringIO(text))
    if not reader.fieldnames:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "CSV has no header row")
    field_map = {raw_name: _CSV_COLUMN_ALIASES.get((raw_name or "").strip().lower()) for raw_name in reader.fieldnames}

    existing = (await db.execute(select(Passenger.email, Passenger.phone))).all()
    seen_emails = {e.lower() for e, _ in existing if e}
    seen_phones = {p for _, p in existing if p}

    errors: list[ImportError_] = []
    created = 0
    skipped_duplicates = 0
    total_rows = 0

    for i, raw_row in enumerate(reader, start=2):  # row 1 is the header
        total_rows += 1
        row = {field_map[k]: (v or "").strip() for k, v in raw_row.items() if field_map.get(k)}

        name = row.get("name")
        if not name:
            errors.append(ImportError_(row=i, reason="Missing name"))
            continue

        email = row.get("email") or None
        phone = row.get("phone") or None
        if (email and email.lower() in seen_emails) or (phone and phone in seen_phones):
            skipped_duplicates += 1
            continue

        loyalty_tier = row.get("loyalty_tier", "").lower() or "none"
        if loyalty_tier not in _VALID_LOYALTY:
            loyalty_tier = "none"
        stage = row.get("stage", "").lower() or "lead"
        if stage not in _VALID_STAGE:
            stage = "lead"
        tags = [t.strip() for t in row.get("tags", "").split(";") if t.strip()]

        passenger = Passenger(
            name=name, email=email, phone=phone,
            preferred_route=row.get("preferred_route") or None,
            loyalty_tier=loyalty_tier, stage=stage,
            nationality=row.get("nationality") or None,
            passport_number=row.get("passport_number") or None,
            frequent_flyer_number=row.get("frequent_flyer_number") or None,
            location=row.get("location") or None,
            country=row.get("country") or None,
            notes=row.get("notes") or None,
            tags=tags,
            source=PassengerSource.IMPORT,
            owner_id=user.id,
        )
        db.add(passenger)
        created += 1
        if email:
            seen_emails.add(email.lower())
        if phone:
            seen_phones.add(phone)

    await db.commit()
    return ImportSummary(total_rows=total_rows, created=created, skipped_duplicates=skipped_duplicates, errors=errors[:50])


@router.get("/passengers/{passenger_id}", response_model=PassengerOut)
async def get_passenger(
    passenger_id: str, db: AsyncSession = Depends(get_db), user: CurrentUser = Depends(require_permission("crm:read"))
):
    stmt = select(Passenger).options(selectinload(Passenger.bookings)).where(Passenger.id == passenger_id)
    passenger = (await db.execute(stmt)).scalar_one_or_none()
    if passenger is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Passenger not found")
    return passenger


@router.patch("/passengers/{passenger_id}", response_model=PassengerOut)
async def update_passenger(
    passenger_id: str,
    body: PassengerUpdate,
    db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("crm:write")),
):
    passenger = (await db.execute(select(Passenger).where(Passenger.id == passenger_id))).scalar_one_or_none()
    if passenger is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Passenger not found")
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(passenger, field, value)
    await db.commit()
    await db.refresh(passenger, attribute_names=["bookings"])
    return passenger


@router.post("/passengers/{passenger_id}/opt-out", dependencies=[Depends(_verify_internal_token)])
async def opt_out_passenger(passenger_id: str, db: AsyncSession = Depends(get_db)):
    """Called server-to-server by the email service when a passenger clicks
    the unsubscribe link in a campaign email — no staff JWT involved."""
    passenger = (await db.execute(select(Passenger).where(Passenger.id == passenger_id))).scalar_one_or_none()
    if passenger is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Passenger not found")
    passenger.email_opt_out = True
    await db.commit()
    return {"ok": True}


# ---- bookings --------------------------------------------------------
@router.post("/passengers/{passenger_id}/bookings", response_model=BookingOut)
async def add_booking(
    passenger_id: str,
    body: BookingCreate,
    db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("crm:write")),
):
    passenger = (await db.execute(select(Passenger).where(Passenger.id == passenger_id))).scalar_one_or_none()
    if passenger is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Passenger not found")
    booking = BookingInterest(passenger_id=passenger_id, **body.model_dump())
    db.add(booking)
    if passenger.stage == PassengerStage.LEAD:
        passenger.stage = PassengerStage.INQUIRY
    await db.commit()
    await db.refresh(booking)
    return booking


# ---- interactions ------------------------------------------------------
@router.get("/passengers/{passenger_id}/interactions", response_model=list[InteractionOut])
async def list_interactions(
    passenger_id: str, db: AsyncSession = Depends(get_db), user: CurrentUser = Depends(require_permission("crm:read"))
):
    rows = (
        await db.execute(
            select(PassengerInteraction)
            .where(PassengerInteraction.passenger_id == passenger_id)
            .order_by(PassengerInteraction.occurred_at.desc())
        )
    ).scalars().all()
    return rows


@router.post("/passengers/{passenger_id}/interactions", response_model=InteractionOut)
async def add_interaction(
    passenger_id: str,
    body: InteractionCreate,
    db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("crm:write")),
):
    passenger = (await db.execute(select(Passenger).where(Passenger.id == passenger_id))).scalar_one_or_none()
    if passenger is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Passenger not found")
    interaction = PassengerInteraction(
        passenger_id=passenger_id,
        kind=body.kind,
        direction=body.direction,
        note=body.note,
        occurred_at=body.occurred_at or datetime.now(timezone.utc),
        created_by_id=user.id,
    )
    db.add(interaction)
    await db.commit()
    await db.refresh(interaction)
    return interaction
