"""Verify-only side of the contract described in /shared/jwt_contract.md.
This service never signs a token — only `auth` holds the private key."""
from jose import jwt

from app.core.config import settings


def decode_token(token: str) -> dict:
    return jwt.decode(token, settings.JWT_PUBLIC_KEY, algorithms=[settings.JWT_ALGORITHM])
