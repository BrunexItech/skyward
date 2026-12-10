import enum

from sqlalchemy import Boolean, Column, DateTime, Enum, Float, Index, JSON, String, Text

from app.db.base import BaseModel


class SocialLeadIntent(str, enum.Enum):
    HOT = "hot"
    WARM = "warm"
    COLD = "cold"
    NONE = "none"


class SocialLeadStatus(str, enum.Enum):
    NEW = "new"
    CONTACTED = "contacted"
    QUALIFIED = "qualified"
    CONVERTED = "converted"
    DISMISSED = "dismissed"


class SocialLead(BaseModel):
    """A person who commented / messaged on a connected Skyward social page
    and looks like a potential passenger lead. Populated by `POST
    /crm/leads/ingest` — the seam the future social-service's Upload Post
    comment/DM polling (see Tolkyn's upload_post_client.py) plugs into."""

    __tablename__ = "social_leads"

    platform = Column(String(30), nullable=False, index=True)   # facebook | instagram | x | tiktok | ...
    kind = Column(String(16), nullable=False, default="comment")  # comment | dm | mention
    author_name = Column(String(160), nullable=False)
    author_handle = Column(String(160), nullable=True)
    author_avatar = Column(String(500), nullable=True)

    message = Column(Text, nullable=False)
    post_context = Column(String(500), nullable=True)
    permalink = Column(String(600), nullable=True)

    is_lead = Column(Boolean, nullable=False, default=False)
    route_interest = Column(String(255), nullable=True)   # e.g. "Nairobi - Mombasa"
    intent = Column(Enum(SocialLeadIntent), nullable=False, default=SocialLeadIntent.NONE)
    buying_signals = Column(JSON, default=list, nullable=False)
    confidence = Column(Float, nullable=True)
    ai_summary = Column(Text, nullable=True)
    suggested_reply = Column(Text, nullable=True)

    # indexed via the explicit Index() entries in __table_args__ below —
    # index=True here would collide with those under SQLAlchemy's
    # auto-naming convention (both resolve to "ix_social_leads_status" /
    # "ix_social_leads_islead").
    status = Column(Enum(SocialLeadStatus), nullable=False, default=SocialLeadStatus.NEW)

    thread_external_id = Column(String(200), nullable=True, index=True)
    converted_passenger_id = Column(String(36), nullable=True, index=True)

    detected_at = Column(DateTime(timezone=True), nullable=True)
    last_message_at = Column(DateTime(timezone=True), nullable=True)

    __table_args__ = (
        Index("ix_social_leads_status", "status"),
        Index("ix_social_leads_islead", "is_lead"),
    )

    def __repr__(self) -> str:
        return f"<SocialLead {self.author_name} | {self.platform} | {self.intent}>"
