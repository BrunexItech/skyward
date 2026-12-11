from sqlalchemy import Column, ForeignKey, String, Text, UniqueConstraint
from sqlalchemy.orm import relationship

from app.db.base import BaseModel


class PhoneBook(BaseModel):
    """A named list of saved phone numbers (e.g. "VIP flyers", "Mombasa
    agents") kept independently of the CRM, for contacts who aren't — or
    don't need to be — a tracked Passenger. Feeds WhatsApp/SMS sends as an
    alternative recipient source to a CRM segment."""

    __tablename__ = "phone_books"

    name = Column(String(120), nullable=False)
    description = Column(Text, nullable=True)

    created_by_id = Column(String(36), nullable=True, index=True)

    contacts = relationship(
        "PhoneBookContact", back_populates="phone_book", cascade="all, delete-orphan",
        order_by="PhoneBookContact.created_at.desc()",
    )


class PhoneBookContact(BaseModel):
    __tablename__ = "phone_book_contacts"
    __table_args__ = (
        UniqueConstraint("phone_book_id", "phone", name="uq_phonebook_phone"),
    )

    phone_book_id = Column(String(36), ForeignKey("phone_books.id", ondelete="CASCADE"), nullable=False, index=True)
    phone = Column(String(32), nullable=False, index=True)
    name = Column(String(160), nullable=True)
    source = Column(String(16), nullable=False, default="manual")  # manual | csv

    phone_book = relationship("PhoneBook", back_populates="contacts")
