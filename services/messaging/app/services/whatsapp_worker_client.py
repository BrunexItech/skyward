"""Talks to the self-hosted WhatsApp worker (Baileys), internal-only over
the Docker network, authenticated with a shared secret."""
import httpx

from app.core.config import settings


class WhatsAppWorkerError(Exception):
    def __init__(self, message: str, code: str | None = None):
        super().__init__(message)
        self.message = message
        self.code = code


def _headers() -> dict:
    return {"X-Internal-Secret": settings.INTERNAL_SHARED_SECRET}


async def connect() -> dict:
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.post(
            f"{settings.WHATSAPP_WORKER_URL}/sessions/{settings.WHATSAPP_WORKSPACE_ID}/connect",
            headers=_headers(),
        )
    resp.raise_for_status()
    return resp.json()


async def status() -> dict:
    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.get(
            f"{settings.WHATSAPP_WORKER_URL}/sessions/{settings.WHATSAPP_WORKSPACE_ID}/status",
            headers=_headers(),
        )
    resp.raise_for_status()
    return resp.json()


async def send_message(to: str, text: str) -> dict:
    async with httpx.AsyncClient(timeout=30.0) as client:
        resp = await client.post(
            f"{settings.WHATSAPP_WORKER_URL}/sessions/{settings.WHATSAPP_WORKSPACE_ID}/send",
            headers=_headers(),
            json={"to": to, "text": text},
        )
    if resp.status_code >= 400:
        data = {}
        try:
            data = resp.json()
        except Exception:
            pass
        raise WhatsAppWorkerError(data.get("error") or f"HTTP {resp.status_code}", data.get("code"))
    return resp.json()


async def disconnect() -> None:
    async with httpx.AsyncClient(timeout=15.0) as client:
        await client.delete(
            f"{settings.WHATSAPP_WORKER_URL}/sessions/{settings.WHATSAPP_WORKSPACE_ID}",
            headers=_headers(),
        )
