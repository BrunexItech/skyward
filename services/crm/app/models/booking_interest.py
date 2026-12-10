import enum

from sqlalchemy import Column, Date, Enum, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.db.base import BaseModel


class BookingStatus(str, enum.Enum):
    INQUIRY = "inquiry"
    QUOTED = "quoted"
    BOOKED = "booked"
    FLOWN = "flown"
    CANCELLED = "cancelled"


class BookingInterest(BaseModel):
    """A flight a passenger is interested in / has booked — this is the
    'deal' in an airline CRM (route + travel date + fare), as opposed to a
    generic SaaS opportunity."""

    __tablename__ = "booking_interests"

    passenger_id = Column(String(36), ForeignKey("passengers.id", ondelete="CASCADE"), nullable=False, index=True)

    origin = Column(String(100), nullable=False)
    destination = Column(String(100), nullable=False)
    travel_date = Column(Date, nullable=True)
    pax_count = Column(Integer, nullable=False, default=1)

    status = Column(Enum(BookingStatus), nullable=False, default=BookingStatus.INQUIRY, index=True)
    fare_quoted = Column(Float, nullable=True)
    currency = Column(String(8), nullable=False, default="KES")

    notes = Column(Text, nullable=True)

    passenger = relationship("Passenger", back_populates="bookings")

    def __repr__(self) -> str:
        return f"<BookingInterest {self.origin}->{self.destination} | {self.status}>"
