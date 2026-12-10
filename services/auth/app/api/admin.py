import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import CurrentUser, require_permission
from app.db import get_db
from app.models.activity_log import ActivityLog
from app.models.invite import Invite
from app.models.role import Role
from app.models.user import User, UserStatus
from app.schemas.auth import (
    ActivityLogOut,
    ChangeRoleRequest,
    InviteOut,
    InviteRequest,
    RoleOut,
    RoleUpdateRequest,
    SetStatusRequest,
    UserOut,
)

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_permission("admin:*"))])


def _log(db: AsyncSession, actor: CurrentUser, action: str, target_type: str, target_id: str, meta: dict | None = None):
    db.add(
        ActivityLog(
            actor_id=actor.id, actor_email=actor.email, action=action,
            target_type=target_type, target_id=target_id, meta=meta or {},
        )
    )


# ---- roles -----------------------------------------------------------
@router.get("/roles", response_model=list[RoleOut])
async def list_roles(db: AsyncSession = Depends(get_db)):
    rows = (await db.execute(select(Role).order_by(Role.name))).scalars().all()
    return rows


@router.patch("/roles/{role_id}", response_model=RoleOut)
async def update_role(role_id: str, body: RoleUpdateRequest, actor: CurrentUser = Depends(require_permission("admin:*")), db: AsyncSession = Depends(get_db)):
    role = (await db.execute(select(Role).where(Role.id == role_id))).scalar_one_or_none()
    if role is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Role not found")
    if role.is_system and body.permissions is not None and role.slug == "super_admin":
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Cannot edit permissions of the Super Admin role")
    if body.name is not None:
        role.name = body.name
    if body.description is not None:
        role.description = body.description
    if body.permissions is not None:
        role.permissions = body.permissions
    _log(db, actor, "role.changed", "role", role.id, {"permissions": role.permissions})
    await db.commit()
    return role


# ---- users -------------------------------------------------------------
@router.get("/users", response_model=list[UserOut])
async def list_users(db: AsyncSession = Depends(get_db)):
    rows = (await db.execute(select(User).order_by(User.created_at.desc()))).scalars().all()
    return rows


@router.patch("/users/{user_id}/role", response_model=UserOut)
async def change_role(user_id: str, body: ChangeRoleRequest, actor: CurrentUser = Depends(require_permission("admin:*")), db: AsyncSession = Depends(get_db)):
    user = (await db.execute(select(User).where(User.id == user_id))).scalar_one_or_none()
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    role = (await db.execute(select(Role).where(Role.id == body.role_id))).scalar_one_or_none()
    if role is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Role not found")
    user.role_id = role.id
    _log(db, actor, "user.role_changed", "user", user.id, {"role_slug": role.slug})
    await db.commit()
    await db.refresh(user)
    return user


@router.patch("/users/{user_id}/status", response_model=UserOut)
async def set_status(user_id: str, body: SetStatusRequest, actor: CurrentUser = Depends(require_permission("admin:*")), db: AsyncSession = Depends(get_db)):
    if body.status not in ("active", "suspended"):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "status must be active or suspended")
    if user_id == actor.id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Cannot change your own status")
    user = (await db.execute(select(User).where(User.id == user_id))).scalar_one_or_none()
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    user.status = UserStatus(body.status)
    _log(db, actor, "user.status_changed", "user", user.id, {"status": body.status})
    await db.commit()
    await db.refresh(user)
    return user


# ---- invites -------------------------------------------------------------
@router.get("/invites", response_model=list[InviteOut])
async def list_invites(db: AsyncSession = Depends(get_db)):
    rows = (await db.execute(select(Invite).order_by(Invite.created_at.desc()))).scalars().all()
    return rows


@router.post("/invites", response_model=InviteOut)
async def create_invite(body: InviteRequest, request: Request, actor: CurrentUser = Depends(require_permission("admin:*")), db: AsyncSession = Depends(get_db)):
    existing = (await db.execute(select(User).where(User.email == body.email))).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "A user with this email already exists")
    role = (await db.execute(select(Role).where(Role.id == body.role_id))).scalar_one_or_none()
    if role is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Role not found")

    user = User(name=body.name, email=body.email, role_id=role.id, status=UserStatus.INVITED)
    db.add(user)
    await db.flush()

    token = secrets.token_urlsafe(32)
    invite = Invite(
        email=body.email, role_id=role.id, user_id=user.id, token=token,
        invited_by_id=actor.id, expires_at=datetime.now(timezone.utc) + timedelta(days=7),
    )
    db.add(invite)
    _log(db, actor, "user.invited", "user", user.id, {"email": body.email, "role_slug": role.slug})
    await db.commit()

    base = str(request.base_url).rstrip("/")
    return InviteOut(
        id=invite.id, email=invite.email, role_id=invite.role_id,
        expires_at=invite.expires_at, accepted_at=invite.accepted_at,
        accept_url=f"{base.replace('/api/auth', '')}/accept-invite/{token}",
    )


# ---- activity -------------------------------------------------------------
@router.get("/activity", response_model=list[ActivityLogOut])
async def list_activity(limit: int = 50, db: AsyncSession = Depends(get_db)):
    limit = min(limit, 200)
    rows = (await db.execute(select(ActivityLog).order_by(ActivityLog.created_at.desc()).limit(limit))).scalars().all()
    return rows
