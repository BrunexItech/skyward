from sqlalchemy import Column, DateTime, String, Text

from app.db.base import BaseModel

# Singleton row id — one linked WhatsApp number for the whole airline.
CONNECTION_ROW_ID = "default"


class WhatsAppConnection(BaseModel):
    """Tracks the self-hosted WhatsApp session's status, pushed here by the
    worker's status webhook — the frontend polls this instead of the worker
    directly, same indirection the social service uses for Upload Post."""

    __tablename__ = "whatsapp_connection"

    status = Column(String(20), nullable=False, default="disconnected")  # disconnected|qr|linking|connected|logged_out
    phone = Column(String(32), nullable=True)
    connected_at = Column(DateTime(timezone=True), nullable=True)


class WhatsAppMessage(BaseModel):
    """Inbound/outbound WhatsApp messages logged for a basic inbox view and
    for lead/reply visibility alongside the CRM."""

    __tablename__ = "whatsapp_messages"

    external_id = Column(String(255), nullable=True, index=True)
    contact_jid = Column(String(120), nullable=False, index=True)  # exact identity to reply to (may be @lid)
    contact_phone = Column(String(32), nullable=True)  # genuine E.164 when known, display only
    contact_name = Column(String(255), nullable=True)
    direction = Column(String(10), nullable=False)  # in|out
    body = Column(Text, nullable=False)
    occurred_at = Column(DateTime(timezone=True), nullable=True)
