from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import CurrentUser, require_permission
from app.db import get_db
from app.models.settings import EmailSettings
from app.schemas.email import EmailSettingsOut, EmailSettingsUpdate
from app.services.settings_service import get_effective_settings, get_settings_row

router = APIRouter(prefix="/email/settings", tags=["email-settings"])


async def _to_out(db: AsyncSession, row: EmailSettings) -> EmailSettingsOut:
    effective = await get_effective_settings(db)
    return EmailSettingsOut(
        smtp_host=row.smtp_host,
        smtp_port=row.smtp_port,
        smtp_user=row.smtp_user,
        smtp_password_set=bool(row.smtp_password),
        smtp_use_tls=row.smtp_use_tls,
        from_email=row.from_email,
        from_name=row.from_name,
        logo_url=row.logo_url,
        brand_color=row.brand_color,
        signature=effective.signature,
        smtp_configured=effective.smtp_configured,
    )


@router.get("", response_model=EmailSettingsOut)
async def read_settings(
    db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("admin:*")),
):
    row = await get_settings_row(db)
    return await _to_out(db, row)


@router.put("", response_model=EmailSettingsOut)
async def update_settings(
    body: EmailSettingsUpdate,
    db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("admin:*")),
):
    row = await get_settings_row(db)
    data = body.model_dump(exclude_unset=True)
    password = data.pop("smtp_password", None)
    for key, value in data.items():
        setattr(row, key, value)
    if password:
        row.smtp_password = password
    await db.commit()
    await db.refresh(row)
    return await _to_out(db, row)
