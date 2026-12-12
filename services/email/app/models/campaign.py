import enum

from sqlalchemy import Column, DateTime, Enum, Integer, JSON, String, Text

from app.db.base import BaseModel


class CampaignStatus(str, enum.Enum):
    DRAFT = "draft"
    SENDING = "sending"
    COMPLETED = "completed"
    FAILED = "failed"


class EmailCampaign(BaseModel):
    """A branded flyer/poster-style email campaign sent to a passenger
    segment pulled live from the CRM. Fields map directly onto the visual
    flyer template so the composer is "fill in a flyer", not "write HTML"."""

    __tablename__ = "email_campaigns"

    name = Column(String(255), nullable=False)
    subject = Column(String(255), nullable=False)
    preheader = Column(String(255), nullable=True)

    banner_image_url = Column(String(1000), nullable=True)
    headline = Column(String(255), nullable=False)
    subheading = Column(String(500), nullable=True)
    body_html = Column(Text, nullable=True)

    promo_route = Column(String(255), nullable=True)
    promo_price = Column(String(100), nullable=True)
    travel_window = Column(String(255), nullable=True)

    cta_label = Column(String(80), nullable=False, default="Book Now")
    cta_url = Column(String(1000), nullable=False, default="https://skywardairlines.com")
    cc_emails = Column(JSON, default=list, nullable=False)
    reply_to = Column(String(255), nullable=True)

    # Snapshot of the segment filter used to resolve recipients at send time,
    # kept for audit ("who did we actually target") even if passenger data
    # changes later.
    segment_filters = Column(JSON, default=dict, nullable=False)

    status = Column(Enum(CampaignStatus), nullable=False, default=CampaignStatus.DRAFT, index=True)
    recipient_count = Column(Integer, nullable=False, default=0)
    sent_count = Column(Integer, nullable=False, default=0)
    failed_count = Column(Integer, nullable=False, default=0)

    created_by_id = Column(String(36), nullable=True, index=True)
    created_by_name = Column(String(255), nullable=True)
    sent_at = Column(DateTime(timezone=True), nullable=True)
    last_error = Column(Text, nullable=True)

    def __repr__(self) -> str:
        return f"<EmailCampaign {self.name} | {self.status}>"


class EmailSend(BaseModel):
    """One recipient row within a campaign send — the trail that proves
    exactly who was emailed, and whether it actually went out."""

    __tablename__ = "email_sends"

    campaign_id = Column(String(36), nullable=False, index=True)
    passenger_id = Column(String(36), nullable=True, index=True)
    recipient_name = Column(String(255), nullable=True)
    recipient_email = Column(String(255), nullable=False)
    status = Column(String(20), nullable=False, default="pending")  # pending|sent|failed
    error = Column(Text, nullable=True)
    sent_at = Column(DateTime(timezone=True), nullable=True)
