import enum

from sqlalchemy import Boolean, Column, Date, Enum, ForeignKey, Index, JSON, String, Text
from sqlalchemy.orm import relationship

from app.db.base import BaseModel


class PassengerStage(str, enum.Enum):
    """Where the passenger sits in the airline's sales funnel."""
    LEAD = "lead"
    INQUIRY = "inquiry"
    QUOTED = "quoted"
    BOOKED = "booked"
    FLOWN = "flown"
    REPEAT = "repeat"
    LAPSED = "lapsed"


class PassengerSource(str, enum.Enum):
    SOCIAL = "social"
    MANUAL = "manual"
    IMPORT = "import"
    REFERRAL = "referral"


class LoyaltyTier(str, enum.Enum):
    NONE = "none"
    SILVER = "silver"
    GOLD = "gold"
    PLATINUM = "platinum"


class Passenger(BaseModel):
    """A traveller tracked in the CRM — the airline equivalent of a
    'customer', shaped around the data an airline actually needs: identity
    documents, frequent-flyer standing and preferred routes, rather than a
    generic company/MRR shape."""

    __tablename__ = "passengers"

    name = Column(String(255), nullable=False, index=True)
    email = Column(String(255), nullable=True, index=True)
    phone = Column(String(50), nullable=True)

    passport_number = Column(String(50), nullable=True)
    nationality = Column(String(100), nullable=True)
    date_of_birth = Column(Date, nullable=True)

    frequent_flyer_number = Column(String(30), nullable=True, index=True)
    loyalty_tier = Column(Enum(LoyaltyTier), nullable=False, default=LoyaltyTier.NONE)

    preferred_route = Column(String(255), nullable=True)   # e.g. "Nairobi - Mombasa"
    location = Column(String(255), nullable=True)
    country = Column(String(100), nullable=True)
    language = Column(String(10), nullable=True, default="en")

    instagram_handle = Column(String(255), nullable=True)
    twitter_handle = Column(String(255), nullable=True)
    facebook_url = Column(String(500), nullable=True)

    stage = Column(Enum(PassengerStage), nullable=False, default=PassengerStage.LEAD, index=True)
    source = Column(Enum(PassengerSource), nullable=False, default=PassengerSource.MANUAL)

    tags = Column(JSON, default=list, nullable=False)
    notes = Column(Text, nullable=True)
    custom_fields = Column(JSON, default=dict, nullable=False)

    ai_summary = Column(Text, nullable=True)

    # Set when the passenger clicks "unsubscribe" on a campaign email.
    # Honored by audience_segment, which excludes opted-out passengers from
    # every email send — regardless of segment filters — so a bulk send can
    # never legally/accidentally re-contact someone who opted out.
    email_opt_out = Column(Boolean, nullable=False, default=False)

    owner_id = Column(String(36), nullable=True, index=True)  # auth-service User.id (no FK — different DB)

    # link back to the originating SocialLead, if converted from one
    social_lead_id = Column(String(36), nullable=True, index=True)

    bookings = relationship("BookingInterest", back_populates="passenger", cascade="all, delete-orphan")

    __table_args__ = (
        Index("ix_passengers_stage_created", "stage", "created_at"),
    )

    def __repr__(self) -> str:
        return f"<Passenger {self.name} | {self.stage}>"
