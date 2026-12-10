"""Resolves effective SMS/WhatsApp provider credentials: the DB-stored row
(editable from the Settings UI) takes priority, falling back to the .env
defaults for any field a super admin hasn't filled in yet."""

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings as env_settings
from app.models.settings import SETTINGS_ROW_ID, MessagingSettings


async def get_settings_row(db: AsyncSession) -> MessagingSettings:
    row = await db.get(MessagingSettings, SETTINGS_ROW_ID)
    if row is None:
        row = MessagingSettings(id=SETTINGS_ROW_ID)
        db.add(row)
        await db.flush()
        await db.refresh(row)
    return row


class EffectiveSettings:
    def __init__(self, *, mobilesasa_token, mobilesasa_sender_id, twilio_sid, twilio_token, twilio_from,
                 whatsapp_cloud_token, whatsapp_cloud_phone_number_id):
        self.mobilesasa_token = mobilesasa_token
        self.mobilesasa_sender_id = mobilesasa_sender_id
        self.twilio_sid = twilio_sid
        self.twilio_token = twilio_token
        self.twilio_from = twilio_from
        self.whatsapp_cloud_token = whatsapp_cloud_token
        self.whatsapp_cloud_phone_number_id = whatsapp_cloud_phone_number_id

    @property
    def mobilesasa_ready(self) -> bool:
        return bool(self.mobilesasa_token and self.mobilesasa_sender_id)

    @property
    def twilio_ready(self) -> bool:
        return bool(self.twilio_sid and self.twilio_token and self.twilio_from)

    @property
    def sms_ready(self) -> bool:
        return self.mobilesasa_ready or self.twilio_ready

    @property
    def sms_provider_name(self) -> str:
        if self.mobilesasa_ready:
            return "mobilesasa"
        if self.twilio_ready:
            return "twilio"
        return "simulated"

    @property
    def whatsapp_cloud_ready(self) -> bool:
        return bool(self.whatsapp_cloud_token and self.whatsapp_cloud_phone_number_id)


async def get_effective_settings(db: AsyncSession) -> EffectiveSettings:
    row = await get_settings_row(db)
    return EffectiveSettings(
        mobilesasa_token=row.mobilesasa_token or env_settings.MOBILESASA_TOKEN,
        mobilesasa_sender_id=row.mobilesasa_sender_id or env_settings.MOBILESASA_SENDER_ID,
        twilio_sid=row.twilio_account_sid or env_settings.TWILIO_ACCOUNT_SID,
        twilio_token=row.twilio_auth_token or env_settings.TWILIO_AUTH_TOKEN,
        twilio_from=row.twilio_sms_from or env_settings.TWILIO_SMS_FROM,
        whatsapp_cloud_token=row.whatsapp_cloud_token or env_settings.WHATSAPP_CLOUD_TOKEN,
        whatsapp_cloud_phone_number_id=row.whatsapp_cloud_phone_number_id or env_settings.WHATSAPP_CLOUD_PHONE_NUMBER_ID,
    )
