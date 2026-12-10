from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import CurrentUser, require_permission
from app.db import get_db
from app.models.settings import MessagingSettings
from app.schemas.messaging import MessagingSettingsOut, MessagingSettingsUpdate
from app.services.settings_service import get_effective_settings, get_settings_row

router = APIRouter(prefix="/messaging/settings", tags=["messaging-settings"])


async def _to_out(db: AsyncSession, row: MessagingSettings) -> MessagingSettingsOut:
    effective = await get_effective_settings(db)
    return MessagingSettingsOut(
        mobilesasa_token_set=bool(row.mobilesasa_token),
        mobilesasa_sender_id=row.mobilesasa_sender_id,
        twilio_account_sid=row.twilio_account_sid,
        twilio_auth_token_set=bool(row.twilio_auth_token),
        twilio_sms_from=row.twilio_sms_from,
        whatsapp_cloud_token_set=bool(row.whatsapp_cloud_token),
        whatsapp_cloud_phone_number_id=row.whatsapp_cloud_phone_number_id,
        sms_ready=effective.sms_ready,
        sms_provider_name=effective.sms_provider_name,
        whatsapp_cloud_ready=effective.whatsapp_cloud_ready,
    )


@router.get("", response_model=MessagingSettingsOut)
async def read_settings(
    db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("admin:*")),
):
    row = await get_settings_row(db)
    return await _to_out(db, row)


@router.put("", response_model=MessagingSettingsOut)
async def update_settings(
    body: MessagingSettingsUpdate,
    db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("admin:*")),
):
    row = await get_settings_row(db)
    data = body.model_dump(exclude_unset=True)
    for key, value in data.items():
        if value is None or value == "":
            continue
        setattr(row, key, value)
    await db.commit()
    await db.refresh(row)
    return await _to_out(db, row)
