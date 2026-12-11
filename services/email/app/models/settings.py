from sqlalchemy import Boolean, Column, Integer, String, Text

from app.db.base import BaseModel

# Singleton row id — there is exactly one settings record for this service.
SETTINGS_ROW_ID = "default"


class EmailSettings(BaseModel):
    """SMTP credentials and branding, editable from the Settings UI so staff
    never need to touch .env or rebuild a container to change them."""

    __tablename__ = "email_settings"

    smtp_host = Column(String(255), nullable=True)
    smtp_port = Column(Integer, nullable=True)
    smtp_user = Column(String(255), nullable=True)
    smtp_password = Column(String(500), nullable=True)
    smtp_use_tls = Column(Boolean, nullable=False, default=True)
    from_email = Column(String(255), nullable=True)
    from_name = Column(String(255), nullable=True)
    logo_url = Column(String(1000), nullable=True)
    brand_color = Column(String(20), nullable=True)

    # Appended under every campaign's body copy automatically, so staff
    # never have to type a sign-off by hand on each send. Plain text with
    # line breaks — rendered as its own paragraph, same for every campaign
    # until a super admin changes it here.
    signature = Column(Text, nullable=True)
