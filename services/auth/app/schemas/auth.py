from datetime import datetime

from pydantic import BaseModel, EmailStr


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class AcceptInviteRequest(BaseModel):
    token: str
    password: str


class MeResponse(BaseModel):
    id: str
    name: str
    email: str
    role_slug: str
    role_name: str
    permissions: list[str]
    status: str
    last_login_at: datetime | None = None


class RoleOut(BaseModel):
    id: str
    slug: str
    name: str
    description: str | None = None
    permissions: list[str]
    is_system: bool


class RoleUpdateRequest(BaseModel):
    name: str | None = None
    description: str | None = None
    permissions: list[str] | None = None


class UserOut(BaseModel):
    id: str
    name: str
    email: str
    status: str
    role: RoleOut
    last_login_at: datetime | None = None
    created_at: datetime


class InviteRequest(BaseModel):
    name: str
    email: EmailStr
    role_id: str


class InviteOut(BaseModel):
    id: str
    email: str
    role_id: str
    expires_at: datetime
    accepted_at: datetime | None = None
    accept_url: str | None = None


class ChangeRoleRequest(BaseModel):
    role_id: str


class SetStatusRequest(BaseModel):
    status: str  # active | suspended


class ActivityLogOut(BaseModel):
    id: str
    actor_email: str | None = None
    action: str
    target_type: str | None = None
    target_id: str | None = None
    meta: dict
    created_at: datetime
