from datetime import date, datetime

from pydantic import BaseModel


class BookingOut(BaseModel):
    id: str
    origin: str
    destination: str
    travel_date: date | None = None
    pax_count: int
    status: str
    fare_quoted: float | None = None
    currency: str
    notes: str | None = None
    created_at: datetime


class BookingCreate(BaseModel):
    origin: str
    destination: str
    travel_date: date | None = None
    pax_count: int = 1
    status: str = "inquiry"
    fare_quoted: float | None = None
    currency: str = "KES"
    notes: str | None = None


class InteractionOut(BaseModel):
    id: str
    kind: str
    direction: str | None = None
    note: str | None = None
    occurred_at: datetime
    created_by_id: str | None = None


class InteractionCreate(BaseModel):
    kind: str
    direction: str | None = None
    note: str | None = None
    occurred_at: datetime | None = None


class PassengerOut(BaseModel):
    id: str
    name: str
    email: str | None = None
    phone: str | None = None
    passport_number: str | None = None
    nationality: str | None = None
    date_of_birth: date | None = None
    frequent_flyer_number: str | None = None
    loyalty_tier: str
    preferred_route: str | None = None
    location: str | None = None
    country: str | None = None
    instagram_handle: str | None = None
    twitter_handle: str | None = None
    facebook_url: str | None = None
    stage: str
    source: str
    tags: list[str]
    notes: str | None = None
    ai_summary: str | None = None
    created_at: datetime
    bookings: list[BookingOut] = []


class PassengerListItem(BaseModel):
    id: str
    name: str
    email: str | None = None
    phone: str | None = None
    loyalty_tier: str
    preferred_route: str | None = None
    stage: str
    source: str
    created_at: datetime


class SegmentRecipient(BaseModel):
    id: str
    name: str
    email: str | None = None
    phone: str | None = None
    loyalty_tier: str
    preferred_route: str | None = None
    stage: str


class SegmentSummary(BaseModel):
    total_matched: int
    with_email: int
    with_phone: int
    sample: list[SegmentRecipient]
    recipients: list[SegmentRecipient]


class ImportError_(BaseModel):
    row: int
    reason: str


class ImportSummary(BaseModel):
    total_rows: int
    created: int
    skipped_duplicates: int
    errors: list[ImportError_]


class PassengerCreate(BaseModel):
    name: str
    email: str | None = None
    phone: str | None = None
    passport_number: str | None = None
    nationality: str | None = None
    date_of_birth: date | None = None
    frequent_flyer_number: str | None = None
    loyalty_tier: str = "none"
    preferred_route: str | None = None
    location: str | None = None
    country: str | None = None
    instagram_handle: str | None = None
    twitter_handle: str | None = None
    facebook_url: str | None = None
    stage: str = "lead"
    source: str = "manual"
    tags: list[str] = []
    notes: str | None = None


class PassengerUpdate(BaseModel):
    name: str | None = None
    email: str | None = None
    phone: str | None = None
    loyalty_tier: str | None = None
    preferred_route: str | None = None
    stage: str | None = None
    tags: list[str] | None = None
    notes: str | None = None


class PipelineStat(BaseModel):
    stage: str
    count: int


class CrmStats(BaseModel):
    total_passengers: int
    new_leads_7d: int
    booked_this_month: int
    pipeline: list[PipelineStat]


class ActivityItem(BaseModel):
    id: str
    passenger_id: str
    passenger_name: str
    kind: str
    direction: str | None = None
    note: str | None = None
    occurred_at: datetime


class SocialLeadOut(BaseModel):
    id: str
    platform: str
    kind: str
    author_name: str
    author_handle: str | None = None
    message: str
    post_context: str | None = None
    route_interest: str | None = None
    intent: str
    confidence: float | None = None
    ai_summary: str | None = None
    suggested_reply: str | None = None
    status: str
    converted_passenger_id: str | None = None
    detected_at: datetime | None = None
    created_at: datetime


class SocialLeadIngest(BaseModel):
    """What a future social-service (or a manual test call) posts to create
    a lead from a social comment/DM."""
    platform: str
    kind: str = "comment"
    author_name: str
    author_handle: str | None = None
    author_avatar: str | None = None
    message: str
    post_context: str | None = None
    permalink: str | None = None
    route_interest: str | None = None
    intent: str = "warm"
    confidence: float | None = None
    ai_summary: str | None = None
    suggested_reply: str | None = None
    thread_external_id: str | None = None


class SocialLeadConvert(BaseModel):
    name: str | None = None  # defaults to author_name
    email: str | None = None
    phone: str | None = None
