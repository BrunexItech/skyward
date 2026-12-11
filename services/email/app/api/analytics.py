from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import CurrentUser, require_permission
from app.db import get_db
from app.schemas.email import AnalyticsReportIn
from app.services.sender import SmtpNotConfigured, send_one
from app.services.settings_service import get_effective_settings

router = APIRouter(prefix="/email/analytics", tags=["email-analytics"])


def _render_report_html(period_label: str, sections: list) -> str:
    """A simple, readable table-per-section report — not the branded flyer
    template, since this is an internal ops digest, not a customer email."""
    body = ""
    for section in sections:
        rows = "".join(
            f'<tr><td style="padding:6px 12px;color:#64748b;">{label}</td>'
            f'<td style="padding:6px 12px;font-weight:600;text-align:right;">{value}</td></tr>'
            for label, value in section.rows
        )
        body += f"""
        <div style="margin-bottom:24px;">
          <h2 style="font-size:14px;margin:0 0 8px;color:#0f172a;">{section.title}</h2>
          <table style="width:100%;border-collapse:collapse;background:#f8fafc;border-radius:8px;overflow:hidden;">
            {rows}
          </table>
        </div>
        """
    return f"""
    <div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#0f172a;">
      <h1 style="font-size:18px;margin:0 0 4px;">Skyward Airlines — Platform Analytics</h1>
      <p style="font-size:12.5px;color:#64748b;margin:0 0 20px;">{period_label}</p>
      {body}
    </div>
    """


@router.post("/send")
async def send_analytics_report(
    body: AnalyticsReportIn,
    db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("email:write")),
):
    effective = await get_effective_settings(db)
    if not effective.smtp_configured:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "SMTP isn't configured yet — set it up in Settings first")

    html = _render_report_html(body.period_label, body.sections)
    try:
        await send_one(
            body.recipient_email, f"Skyward Analytics — {body.period_label}", html,
            host=effective.host, port=effective.port, user=effective.user,
            password=effective.password, use_tls=effective.use_tls,
            from_email=effective.from_email, from_name=effective.from_name,
        )
    except SmtpNotConfigured:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "SMTP isn't configured yet — set it up in Settings first")
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, f"Could not send: {exc}")
    return {"sent": True}
