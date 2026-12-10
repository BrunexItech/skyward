from sqlalchemy import Column, String

from app.db.base import BaseModel

# Singleton row id — there is exactly one settings record for this service.
SETTINGS_ROW_ID = "default"


class MessagingSettings(BaseModel):
    """SMS provider + WhatsApp Cloud API credentials, editable from the
    Settings UI so staff never need to touch .env or rebuild a container."""

    __tablename__ = "messaging_settings"

    mobilesasa_token = Column(String(500), nullable=True)
    mobilesasa_sender_id = Column(String(60), nullable=True)

    twilio_account_sid = Column(String(255), nullable=True)
    twilio_auth_token = Column(String(500), nullable=True)
    twilio_sms_from = Column(String(60), nullable=True)

    whatsapp_cloud_token = Column(String(1000), nullable=True)
    whatsapp_cloud_phone_number_id = Column(String(60), nullable=True)
