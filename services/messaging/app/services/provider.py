"""Outbound SMS / WhatsApp delivery.

SMS routes through Mobile Sasa when configured, else Twilio, else a
*simulated* send (clearly marked, never shown as real) so the composer is
usable before real credentials exist.

WhatsApp routes through the official Cloud API first (zero ban risk) and
falls back to the self-hosted Baileys session only when the Cloud API
isn't configured."""
from __future__ import annotations

import re
import uuid
from dataclasses import dataclass

import httpx

from app.core.config import settings
from app.services.settings_service import EffectiveSettings
from app.services.whatsapp_worker_client import WhatsAppWorkerError, send_message as wa_worker_send

_E164 = re.compile(r"^\+[1-9]\d{6,14}$")


def normalize_phone(raw: str, default_cc: str = "") -> str | None:
    if not raw:
        return None
    cc = default_cc or settings.DEFAULT_COUNTRY_CODE or ""
    s = re.sub(r"[^\d+]", "", str(raw))
    if s.startswith("00"):
        s = "+" + s[2:]
    if not s.startswith("+"):
        if cc and s.startswith(cc.lstrip("+")):
            s = "+" + s
        elif cc:
            s = cc + s.lstrip("0")
    return s if _E164.match(s) else None


def _mobilesasa_phone(e164: str) -> str:
    """Mobile Sasa wants the local Kenyan format (0712345678)."""
    digits = re.sub(r"[^\d]", "", e164 or "")
    if digits.startswith("254") and len(digits) == 12:
        return "0" + digits[3:]
    if digits.startswith("0"):
        return digits
    return e164


@dataclass
class SendResult:
    to: str
    ok: bool
    provider: str
    id: str | None = None
    error: str | None = None
    simulated: bool = False


def _extract_error(r: httpx.Response) -> str:
    try:
        j = r.json()
        return str(j.get("message") or j.get("error", {}).get("message") or j)[:240]
    except Exception:
        return f"HTTP {r.status_code}"


async def _send_sms_mobilesasa(to: str, body: str, effective: EffectiveSettings) -> SendResult:
    url = f"{settings.MOBILESASA_BASE_URL.rstrip('/')}/v1/send/message"
    headers = {
        "Authorization": f"Bearer {effective.mobilesasa_token}",
        "Content-Type": "application/json",
        "Accept": "application/json",
    }
    payload = {"senderID": effective.mobilesasa_sender_id, "phone": _mobilesasa_phone(to), "message": body}
    try:
        async with httpx.AsyncClient(timeout=25) as client:
            r = await client.post(url, json=payload, headers=headers)
    except Exception as exc:  # noqa: BLE001
        return SendResult(to, False, "mobilesasa", error=str(exc))

    try:
        data = r.json() if r.text else {}
    except Exception:
        data = {}

    code = str(data.get("responseCode") or "").lstrip("0")
    if r.status_code >= 300 or data.get("status") is False:
        ok = False
    else:
        ok = data.get("status") is True or code in ("200", "")
    if ok:
        msg_id = data.get("messageId") or data.get("bulkId") or data.get("id")
        return SendResult(to, True, "mobilesasa", id=str(msg_id) if msg_id else None)
    err = str(data.get("message") or data.get("error") or data or f"HTTP {r.status_code}")[:240]
    return SendResult(to, False, "mobilesasa", error=err)


async def _send_sms_twilio(to: str, body: str, effective: EffectiveSettings) -> SendResult:
    sid = effective.twilio_sid
    url = f"https://api.twilio.com/2010-04-01/Accounts/{sid}/Messages.json"
    data = {"To": to, "Body": body}
    frm = effective.twilio_from or ""
    if frm.startswith("MG"):
        data["MessagingServiceSid"] = frm
    else:
        data["From"] = frm
    try:
        async with httpx.AsyncClient(timeout=20) as client:
            r = await client.post(url, data=data, auth=(sid, effective.twilio_token))
        if r.status_code >= 300:
            return SendResult(to, False, "twilio", error=_extract_error(r))
        return SendResult(to, True, "twilio", id=r.json().get("sid"))
    except Exception as exc:  # noqa: BLE001
        return SendResult(to, False, "twilio", error=str(exc))


async def send_sms(to: str, body: str, effective: EffectiveSettings) -> SendResult:
    if effective.mobilesasa_ready:
        return await _send_sms_mobilesasa(to, body, effective)
    if effective.twilio_ready:
        return await _send_sms_twilio(to, body, effective)
    return SendResult(to, True, "simulated", id=f"sim_{uuid.uuid4().hex[:12]}", simulated=True)


async def _send_whatsapp_cloud(to: str, body: str, effective: EffectiveSettings) -> SendResult:
    pnid = effective.whatsapp_cloud_phone_number_id
    url = f"https://graph.facebook.com/v21.0/{pnid}/messages"
    payload = {"messaging_product": "whatsapp", "to": to.lstrip("+"), "type": "text", "text": {"body": body}}
    headers = {"Authorization": f"Bearer {effective.whatsapp_cloud_token}"}
    try:
        async with httpx.AsyncClient(timeout=20) as client:
            r = await client.post(url, json=payload, headers=headers)
        if r.status_code >= 300:
            return SendResult(to, False, "whatsapp_cloud", error=_extract_error(r))
        msgs = r.json().get("messages") or [{}]
        return SendResult(to, True, "whatsapp_cloud", id=msgs[0].get("id"))
    except Exception as exc:  # noqa: BLE001
        return SendResult(to, False, "whatsapp_cloud", error=str(exc))


async def _send_whatsapp_self_hosted(to: str, body: str) -> SendResult:
    """Each recipient gets their own private 1:1 message, not a shared
    group or thread, so a campaign recipient never sees another recipient."""
    try:
        result = await wa_worker_send(to, body)
        return SendResult(to, True, "whatsapp_web", id=result.get("id"))
    except WhatsAppWorkerError as exc:
        return SendResult(to, False, "whatsapp_web", error=exc.message)


async def send_whatsapp(to: str, body: str, effective: EffectiveSettings) -> SendResult:
    if effective.whatsapp_cloud_ready:
        return await _send_whatsapp_cloud(to, body, effective)
    return await _send_whatsapp_self_hosted(to, body)
