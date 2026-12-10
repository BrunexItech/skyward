"""Buying-signal classifier for comments/DMs. Calls OpenAI when
OPENAI_API_KEY is set, for intent it doesn't need an exact keyword match to
catch (e.g. "any seats left next week?"); falls back to the keyword
heuristic below when the key is unset or the call fails, so lead capture
never silently stops working because of an API hiccup or a blank key."""
import json
import logging
import re

import httpx

from app.core.config import settings

logger = logging.getLogger("social.lead_detection")

BUYING_SIGNAL_WORDS = [
    "book", "booking", "price", "fare", "cost", "how much", "available",
    "ticket", "flight", "when do you fly", "schedule", "seat", "seats",
    "reserve", "reservation", "fly to", "flights to",
]

ROUTE_HINT_RE = re.compile(
    r"\b(nairobi|mombasa|dar es salaam|garissa|malindi|lamu|eldoret|ukunda|migori|kitale|lodwar|vipingo ridge|wilson)\b",
    re.IGNORECASE,
)

_SYSTEM_PROMPT = (
    "You classify a single social media comment or DM sent to Skyward Airlines. "
    "Decide whether it shows real buying intent (asking about booking, fares, "
    "schedules, seat availability, a specific route) as opposed to a generic "
    "compliment, complaint, or unrelated comment. Respond with strict JSON only: "
    '{"is_lead": bool, "intent": "hot"|"warm"|"none", "confidence": 0.0-1.0, '
    '"route_interest": string or null}. "hot" means a clear, specific booking '
    'intent; "warm" means general interest; "none" means no buying signal.'
)


def _heuristic(message: str) -> dict:
    text = (message or "").lower()
    hits = [w for w in BUYING_SIGNAL_WORDS if w in text]
    route_match = ROUTE_HINT_RE.search(message or "")
    is_lead = bool(hits)
    if len(hits) >= 2:
        intent = "hot"
    elif hits:
        intent = "warm"
    else:
        intent = "none"
    return {
        "is_lead": is_lead,
        "intent": intent,
        "confidence": min(0.4 + 0.15 * len(hits), 0.95) if hits else 0.1,
        "buying_signals": hits,
        "route_interest": route_match.group(0).title() if route_match else None,
    }


async def _ai_classify(message: str) -> dict | None:
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {settings.OPENAI_API_KEY}"},
                json={
                    "model": settings.OPENAI_MODEL,
                    "response_format": {"type": "json_object"},
                    "messages": [
                        {"role": "system", "content": _SYSTEM_PROMPT},
                        {"role": "user", "content": message or ""},
                    ],
                    "temperature": 0,
                },
            )
        resp.raise_for_status()
        content = resp.json()["choices"][0]["message"]["content"]
        data = json.loads(content)
        route_match = ROUTE_HINT_RE.search(message or "")
        return {
            "is_lead": bool(data.get("is_lead")),
            "intent": data.get("intent") if data.get("intent") in ("hot", "warm", "none") else "none",
            "confidence": max(0.0, min(1.0, float(data.get("confidence", 0.5)))),
            "buying_signals": [],
            "route_interest": data.get("route_interest") or (route_match.group(0).title() if route_match else None),
        }
    except Exception as exc:  # noqa: BLE001 — any failure falls back to the heuristic, never blocks the poller
        logger.warning("OpenAI lead classification failed, falling back to heuristic: %s", exc)
        return None


async def classify(message: str) -> dict:
    if settings.OPENAI_API_KEY:
        result = await _ai_classify(message)
        if result is not None:
            return result
    return _heuristic(message)
