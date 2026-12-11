"""One-click unsubscribe tokens (RFC 8058 List-Unsubscribe-Post pattern).

No separate secret or DB table: the token is an HMAC of the passenger id
keyed by the existing LEAD_INGEST_TOKEN shared secret, so it's verifiable
statelessly and can't be forged without that secret."""
import hashlib
import hmac

from app.core.config import settings


def make_token(passenger_id: str) -> str:
    return hmac.new(settings.LEAD_INGEST_TOKEN.encode(), passenger_id.encode(), hashlib.sha256).hexdigest()[:32]


def verify_token(passenger_id: str, token: str) -> bool:
    return hmac.compare_digest(make_token(passenger_id), token or "")


def unsubscribe_url(passenger_id: str) -> str:
    token = make_token(passenger_id)
    # Matches the nginx gateway's path shape for this service: /api/email/
    # strips to the service root, and this router is itself mounted at
    # /email, so the externally-reachable path is /api/email/email/... —
    # same doubling as the existing static-upload URL in campaigns.py.
    return f"{settings.PUBLIC_BASE_URL}/api/email/email/unsubscribe?pid={passenger_id}&token={token}"
