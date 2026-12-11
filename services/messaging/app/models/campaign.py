import enum

from sqlalchemy import Column, DateTime, Enum, Integer, JSON, String, Text

from app.db.base import BaseModel


class CampaignStatus(str, enum.Enum):
    DRAFT = "draft"
    SENDING = "sending"
    COMPLETED = "completed"
    FAILED = "failed"


class Channel(str, enum.Enum):
    WHATSAPP = "whatsapp"
    SMS = "sms"


class MessagingCampaign(BaseModel):
    """A bulk WhatsApp or SMS send to a passenger segment pulled live from
    the CRM — same "see exactly who this reaches before you send" shape as
    the email service's EmailCampaign, just text instead of a flyer."""

    __tablename__ = "messaging_campaigns"

    channel = Column(Enum(Channel), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    body = Column(Text, nullable=False)

    # Snapshot of the segment filter used to resolve recipients at send
    # time, kept for audit even if passenger data changes later.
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
        return f"<MessagingCampaign {self.channel} | {self.name} | {self.status}>"


class MessagingSend(BaseModel):
    """One recipient row within a campaign send — proof of exactly who was
    messaged, through which provider, and whether it actually went out."""

    __tablename__ = "messaging_sends"

    campaign_id = Column(String(36), nullable=False, index=True)
    passenger_id = Column(String(36), nullable=True, index=True)
    phone_book_contact_id = Column(String(36), nullable=True, index=True)
    recipient_name = Column(String(255), nullable=True)
    recipient_phone = Column(String(32), nullable=False)
    provider = Column(String(40), nullable=True)
    status = Column(String(20), nullable=False, default="pending")  # pending|sent|failed
    error = Column(Text, nullable=True)
    sent_at = Column(DateTime(timezone=True), nullable=True)
