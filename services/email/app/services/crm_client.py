"""Calls the CRM service's audience-segment endpoint to resolve exactly
which passengers a filter matches. Forwards the caller's own staff JWT —
every service in this stack verifies the same RS256 token independently
(see /shared/jwt_contract.md), so no separate service-to-service credential
is needed here, unlike the social-service's lead-ingest seam."""
import httpx

from app.core.config import settings


async def resolve_segment(auth_header: str, filters: dict) -> dict:
    params = {k: v for k, v in filters.items() if v not in (None, "")}
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.get(
            f"{settings.CRM_BASE_URL}/crm/audience/segment",
            params=params,
            headers={"Authorization": auth_header},
        )
    resp.raise_for_status()
    return resp.json()


async def opt_out_passenger(passenger_id: str) -> None:
    """Server-to-server call made when someone clicks "unsubscribe" in a
    campaign email — authenticated the same way the social service's lead
    ingest is, since there's no staff JWT behind an email click."""
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.post(
            f"{settings.CRM_BASE_URL}/crm/passengers/{passenger_id}/opt-out",
            headers={"X-Ingest-Token": settings.LEAD_INGEST_TOKEN},
        )
    resp.raise_for_status()
