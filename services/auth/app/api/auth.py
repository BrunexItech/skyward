from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import CurrentUser, get_current_user
from app.core.security import create_access_token, create_refresh_token, hash_password, verify_password
from app.db import get_db
from app.models.activity_log import ActivityLog
from app.models.invite import Invite
from app.models.user import User, UserStatus
from app.schemas.auth import AcceptInviteRequest, LoginRequest, MeResponse, TokenResponse

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=TokenResponse)
async def login(body: LoginRequest, request: Request, db: AsyncSession = Depends(get_db)):
    user = (await db.execute(select(User).where(User.email == body.email))).scalar_one_or_none()
    if user is None or not user.password_hash or not verify_password(body.password, user.password_hash):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid email or password")
    if user.status != UserStatus.ACTIVE:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Account is not active")

    user.last_login_at = datetime.now(timezone.utc)
    user.last_login_ip = request.client.host if request.client else None
    db.add(ActivityLog(actor_id=user.id, actor_email=user.email, action="user.login", meta={}))
    await db.commit()

    perms = user.role.permissions
    access = create_access_token(user_id=user.id, email=user.email, role=user.role.slug, perms=perms)
    refresh = create_refresh_token(user_id=user.id)
    return TokenResponse(access_token=access, refresh_token=refresh)


@router.get("/me", response_model=MeResponse)
async def me(current: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    user = (await db.execute(select(User).where(User.id == current.id))).scalar_one_or_none()
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "User no longer exists")
    return MeResponse(
        id=user.id,
        name=user.name,
        email=user.email,
        role_slug=user.role.slug,
        role_name=user.role.name,
        permissions=user.role.permissions,
        status=user.status.value,
        last_login_at=user.last_login_at,
    )


@router.post("/accept-invite", response_model=TokenResponse)
async def accept_invite(body: AcceptInviteRequest, db: AsyncSession = Depends(get_db)):
    invite = (await db.execute(select(Invite).where(Invite.token == body.token))).scalar_one_or_none()
    if invite is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Invite not found")
    if invite.accepted_at is not None:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invite already used")
    if invite.expires_at < datetime.now(timezone.utc):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invite has expired")

    user = (await db.execute(select(User).where(User.id == invite.user_id))).scalar_one_or_none()
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Invited user not found")

    user.password_hash = hash_password(body.password)
    user.status = UserStatus.ACTIVE
    invite.accepted_at = datetime.now(timezone.utc)
    db.add(ActivityLog(actor_id=user.id, actor_email=user.email, action="user.accepted_invite", meta={}))
    await db.commit()

    perms = user.role.permissions
    access = create_access_token(user_id=user.id, email=user.email, role=user.role.slug, perms=perms)
    refresh = create_refresh_token(user_id=user.id)
    return TokenResponse(access_token=access, refresh_token=refresh)
