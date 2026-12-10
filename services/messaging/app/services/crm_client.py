"""Calls the CRM service's audience-segment endpoint to resolve exactly
which passengers a WhatsApp/SMS filter matches — same seam the email
service uses, but asking for phone numbers instead of emails. Forwards the
caller's own staff JWT; every service in this stack verifies the same
RS256 token independently (see /shared/jwt_contract.md)."""
import httpx

from app.core.config import settings


async def resolve_segment(auth_header: str, filters: dict) -> dict:
    params = {k: v for k, v in filters.items() if v not in (None, "")}
    params["require_email"] = "false"
    params["require_phone"] = "true"
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.get(
            f"{settings.CRM_BASE_URL}/crm/audience/segment",
            params=params,
            headers={"Authorization": auth_header},
        )
    resp.raise_for_status()
    return resp.json()
