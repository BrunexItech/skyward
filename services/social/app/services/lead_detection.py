"""Heuristic buying-signal classifier for comments/DMs. Tolkyn's equivalent
calls OpenAI with a heuristic fallback; Skyward starts with just the
heuristic (same keyword logic as that fallback) so lead capture works with
zero extra API keys, and can be swapped for a model call later without
changing the poller around it."""
import re

BUYING_SIGNAL_WORDS = [
    "book", "booking", "price", "fare", "cost", "how much", "available",
    "ticket", "flight", "when do you fly", "schedule", "seat", "seats",
    "reserve", "reservation", "fly to", "flights to",
]

ROUTE_HINT_RE = re.compile(
    r"\b(nairobi|mombasa|dar es salaam|garissa|malindi|lamu|eldoret|ukunda|migori|kitale|lodwar|vipingo ridge|wilson)\b",
    re.IGNORECASE,
)


def classify(message: str) -> dict:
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
