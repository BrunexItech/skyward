"""Calls the CRM service's service-to-service lead intake
(POST /crm/leads/ingest), authenticated with the shared ingest token rather
than a staff JWT — this runs from a background poller with no logged-in
user attached, so it can't forward a bearer token the way the email
service does."""
import httpx

from app.core.config import settings


async def ingest_lead(payload: dict) -> dict:
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.post(
            f"{settings.CRM_BASE_URL}/crm/leads/ingest",
            json=payload,
            headers={"X-Ingest-Token": settings.LEAD_INGEST_TOKEN},
        )
    resp.raise_for_status()
    return resp.json()
