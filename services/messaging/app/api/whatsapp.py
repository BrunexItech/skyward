from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.deps import CurrentUser, require_permission
from app.db import get_db
from app.models.whatsapp import CONNECTION_ROW_ID, WhatsAppConnection, WhatsAppMessage
from app.schemas.messaging import WhatsAppMessageOut, WhatsAppReplyIn, WhatsAppStatusOut
from app.services import whatsapp_worker_client

router = APIRouter(prefix="/messaging/whatsapp", tags=["messaging-whatsapp"])


def _require_worker_secret(request: Request) -> None:
    if request.headers.get("X-Internal-Secret") != settings.INTERNAL_SHARED_SECRET:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid internal secret")


async def _get_connection_row(db: AsyncSession) -> WhatsAppConnection:
    row = await db.get(WhatsAppConnection, CONNECTION_ROW_ID)
    if row is None:
        row = WhatsAppConnection(id=CONNECTION_ROW_ID)
        db.add(row)
        await db.flush()
        await db.refresh(row)
    return row


@router.get("/status", response_model=WhatsAppStatusOut)
async def wa_status(
    db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("messaging:read")),
):
    try:
        live = await whatsapp_worker_client.status()
        return WhatsAppStatusOut(**live)
    except Exception:
        # worker unreachable — fall back to the last status we were told
        row = await _get_connection_row(db)
        return WhatsAppStatusOut(status=row.status, qr=None, phone=row.phone)


@router.post("/connect", response_model=WhatsAppStatusOut)
async def wa_connect(
    user: CurrentUser = Depends(require_permission("messaging:write")),
):
    try:
        live = await whatsapp_worker_client.connect()
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, f"Could not reach the WhatsApp worker: {exc}")
    return WhatsAppStatusOut(**live)


@router.delete("/connect", status_code=status.HTTP_204_NO_CONTENT)
async def wa_disconnect(
    db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("messaging:write")),
):
    await whatsapp_worker_client.disconnect()
    row = await _get_connection_row(db)
    row.status = "disconnected"
    row.phone = None
    row.connected_at = None
    # Cached conversation history belongs to the session that's being torn down —
    # a fresh scan starts clean rather than showing a stale previous number's chats.
    await db.execute(delete(WhatsAppMessage))
    await db.commit()


@router.get("/inbox", response_model=list[WhatsAppMessageOut])
async def wa_inbox(
    limit: int = 30,
    db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("messaging:read")),
):
    rows = (
        await db.execute(select(WhatsAppMessage).order_by(WhatsAppMessage.occurred_at.desc()).limit(limit))
    ).scalars().all()
    return rows


@router.post("/reply", response_model=WhatsAppMessageOut)
async def wa_reply(
    body: WhatsAppReplyIn,
    db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("messaging:write")),
):
    try:
        await whatsapp_worker_client.send_message(body.contact_jid, body.body)
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, f"Could not send: {exc}")
    msg = WhatsAppMessage(
        contact_jid=body.contact_jid,
        direction="out",
        body=body.body,
        occurred_at=datetime.now(timezone.utc),
    )
    db.add(msg)
    await db.commit()
    await db.refresh(msg)
    return msg


# ---- webhooks called by the Node worker, not staff — shared-secret auth ----


@router.post("/webhook/status")
async def webhook_status(request: Request, db: AsyncSession = Depends(get_db)):
    _require_worker_secret(request)
    payload = await request.json()
    row = await _get_connection_row(db)
    row.status = payload.get("status", row.status)
    if payload.get("phone"):
        row.phone = payload["phone"]
    if row.status == "connected" and row.connected_at is None:
        row.connected_at = datetime.now(timezone.utc)
    if row.status in ("disconnected", "logged_out"):
        row.phone = None
        row.connected_at = None
        await db.execute(delete(WhatsAppMessage))
    await db.commit()
    return {"ok": True}


@router.post("/webhook/message")
async def webhook_message(request: Request, db: AsyncSession = Depends(get_db)):
    _require_worker_secret(request)
    payload = await request.json()
    at = payload.get("at")
    db.add(WhatsAppMessage(
        external_id=payload.get("external_id"),
        contact_jid=payload.get("from_jid") or payload.get("from") or "",
        contact_phone=payload.get("from_pn") or payload.get("from"),
        contact_name=payload.get("from_name"),
        direction="in",
        body=payload.get("body", ""),
        occurred_at=datetime.fromtimestamp(at / 1000, tz=timezone.utc) if at else datetime.now(timezone.utc),
    ))
    await db.commit()
    return {"ok": True}


@router.post("/webhook/history")
async def webhook_history(request: Request, db: AsyncSession = Depends(get_db)):
    _require_worker_secret(request)
    payload = await request.json()
    for msg in payload.get("messages", []):
        at = msg.get("at")
        db.add(WhatsAppMessage(
            external_id=msg.get("external_id"),
            contact_jid=msg.get("contact_jid") or msg.get("contact") or "",
            contact_phone=msg.get("contact_pn") or msg.get("contact"),
            contact_name=msg.get("contact_name"),
            direction=msg.get("direction", "in"),
            body=msg.get("body", ""),
            occurred_at=datetime.fromtimestamp(at / 1000, tz=timezone.utc) if at else datetime.now(timezone.utc),
        ))
    await db.commit()
    return {"ok": True}
