from fastapi import Depends, HTTPException, Request, status
from jose.exceptions import JWTError
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import decode_token
from app.db import get_db
from app.models.user import User


class CurrentUser:
    def __init__(self, user_id: str, email: str, role: str, perms: list[str]):
        self.id = user_id
        self.email = email
        self.role = role
        self.perms = perms

    def has(self, perm: str) -> bool:
        return "admin:*" in self.perms or perm in self.perms


def _bearer_token(request: Request) -> str:
    header = request.headers.get("Authorization", "")
    if not header.startswith("Bearer "):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Missing bearer token")
    return header.removeprefix("Bearer ").strip()


async def get_current_user(request: Request) -> CurrentUser:
    token = _bearer_token(request)
    try:
        payload = decode_token(token)
    except JWTError:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid or expired token")
    if payload.get("type") != "access":
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not an access token")
    return CurrentUser(payload["sub"], payload["email"], payload["role"], payload.get("perms", []))


def require_permission(perm: str):
    async def _dep(user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
        if not user.has(perm):
            raise HTTPException(status.HTTP_403_FORBIDDEN, f"Missing permission: {perm}")
        return user

    return _dep


async def get_current_db_user(
    user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> User:
    row = (await db.execute(select(User).where(User.id == user.id))).scalar_one_or_none()
    if row is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "User no longer exists")
    return row
