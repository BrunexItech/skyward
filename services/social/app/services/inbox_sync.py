"""Polls Upload Post for new comments/DMs on each connected profile and,
for anything that reads like a genuine booking inquiry, pushes it into the
CRM as a SocialLead — the seam /crm/leads/ingest was built for. Dedupes
against SeenMessage so a re-poll never double-ingests the same comment."""
import logging

from sqlalchemy import select

from app.db import AsyncSessionLocal
from app.models.connection import ConnectionStatus, SocialConnection
from app.models.seen_message import SeenMessage
from app.services import crm_client
from app.services.lead_detection import classify
from app.services.upload_post_client import UploadPostError, upload_post_client

logger = logging.getLogger("social.inbox_sync")


async def sync_all() -> dict:
    """Runs one sweep across every connected profile/platform. Returns a
    small summary dict so both the manual-trigger endpoint and the
    background loop can log/report the same thing."""
    new_messages = 0
    new_leads = 0
    errors: list[str] = []

    async with AsyncSessionLocal() as db:
        connections = (
            await db.execute(select(SocialConnection).where(SocialConnection.status == ConnectionStatus.CONNECTED))
        ).scalars().all()

        for conn in connections:
            try:
                if conn.platform == "instagram":
                    data = await upload_post_client.dm_conversations(conn.profile_username, platform=conn.platform)
                    messages = _flatten_dms(data)
                else:
                    messages = []  # comment polling needs a post_id per Upload Post's API; DMs cover the common case
            except UploadPostError as exc:
                errors.append(f"{conn.platform}: {exc}")
                continue

            for msg in messages:
                external_id = msg["external_id"]
                exists = (
                    await db.execute(
                        select(SeenMessage).where(SeenMessage.platform == conn.platform, SeenMessage.external_id == external_id)
                    )
                ).scalar_one_or_none()
                if exists is not None:
                    continue

                new_messages += 1
                classification = await classify(msg["text"])
                seen = SeenMessage(
                    platform=conn.platform, external_id=external_id, kind="dm",
                    author_name=msg.get("author_name") or "Unknown", message=msg["text"],
                    is_lead=classification["is_lead"],
                    profile_username=conn.profile_username,
                    recipient_id=msg.get("recipient_id"),
                )

                if classification["is_lead"]:
                    try:
                        await crm_client.ingest_lead({
                            "platform": conn.platform,
                            "kind": "dm",
                            "author_name": msg.get("author_name") or "Unknown",
                            "author_handle": msg.get("author_handle"),
                            "message": msg["text"],
                            "route_interest": classification["route_interest"],
                            "intent": classification["intent"],
                            "confidence": classification["confidence"],
                            "ai_summary": classification.get("summary"),
                            "suggested_reply": classification.get("suggested_reply"),
                            "thread_external_id": external_id,
                        })
                        seen.ingested = True
                        new_leads += 1
                    except Exception as exc:  # noqa: BLE001 — one failed ingest must not break the sweep
                        errors.append(f"ingest failed for {external_id}: {exc}")

                db.add(seen)
        await db.commit()

    return {"new_messages": new_messages, "new_leads": new_leads, "errors": errors}


def _flatten_dms(data: dict) -> list[dict]:
    """Upload Post's conversation shape varies by platform; this pulls out
    just the inbound messages we care about for lead detection."""
    out = []
    for convo in data.get("conversations", data.get("data", [])) or []:
        for m in convo.get("messages", []) or []:
            if m.get("from_me") or m.get("direction") == "out":
                continue
            out.append({
                "external_id": str(m.get("id") or m.get("message_id") or f"{convo.get('id')}-{m.get('timestamp')}"),
                "text": m.get("text") or m.get("message") or "",
                "author_name": convo.get("participant_name") or convo.get("username"),
                "author_handle": convo.get("username"),
                "recipient_id": str(convo.get("participant_id") or convo.get("id") or ""),
            })
    return out
