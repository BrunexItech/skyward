from sqlalchemy import Column, DateTime, ForeignKey, String, Text
from sqlalchemy.orm import relationship

from app.db.base import BaseModel


class PassengerInteraction(BaseModel):
    """One logged touchpoint with a passenger — a call, email, WhatsApp, SMS,
    meeting, social-DM reply or a plain note. Feeds the passenger timeline."""

    __tablename__ = "passenger_interactions"

    passenger_id = Column(String(36), ForeignKey("passengers.id", ondelete="CASCADE"), nullable=False, index=True)
    kind = Column(String(20), nullable=False)          # call | email | whatsapp | sms | meeting | social_reply | note
    direction = Column(String(10), nullable=True)      # in | out
    note = Column(Text, nullable=True)
    occurred_at = Column(DateTime(timezone=True), nullable=False)
    created_by_id = Column(String(36), nullable=True)   # auth-service User.id

    passenger = relationship("Passenger", backref="interactions")
