"""Resolves effective SMTP/branding settings: the DB-stored row (editable
from the Settings UI) takes priority, falling back to the .env defaults for
any field a super admin hasn't filled in yet."""

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings as env_settings
from app.models.settings import SETTINGS_ROW_ID, EmailSettings


async def get_settings_row(db: AsyncSession) -> EmailSettings:
    row = await db.get(EmailSettings, SETTINGS_ROW_ID)
    if row is None:
        row = EmailSettings(id=SETTINGS_ROW_ID)
        db.add(row)
        await db.flush()
        await db.refresh(row)
    return row


DEFAULT_SIGNATURE = "Warm regards,\nThe Skyward Airlines Team"


class EffectiveSettings:
    def __init__(self, *, host, port, user, password, use_tls, from_email, from_name, logo_url, brand_color, signature):
        self.host = host
        self.port = port
        self.user = user
        self.password = password
        self.use_tls = use_tls
        self.from_email = from_email
        self.from_name = from_name
        self.logo_url = logo_url
        self.brand_color = brand_color
        self.signature = signature

    @property
    def smtp_configured(self) -> bool:
        return bool(self.host and self.user and self.password)


async def get_effective_settings(db: AsyncSession) -> EffectiveSettings:
    row = await get_settings_row(db)
    return EffectiveSettings(
        host=row.smtp_host or env_settings.SMTP_HOST,
        port=row.smtp_port or env_settings.SMTP_PORT,
        user=row.smtp_user or env_settings.SMTP_USER,
        password=row.smtp_password or env_settings.SMTP_PASSWORD,
        use_tls=row.smtp_use_tls if row.smtp_use_tls is not None else env_settings.SMTP_USE_TLS,
        from_email=row.from_email or env_settings.SMTP_FROM_EMAIL,
        from_name=row.from_name or env_settings.SMTP_FROM_NAME,
        logo_url=row.logo_url or f"{env_settings.PUBLIC_BASE_URL}/brand/skyward-logo.png",
        brand_color=row.brand_color or "#023f57",
        signature=row.signature if row.signature is not None else DEFAULT_SIGNATURE,
    )
