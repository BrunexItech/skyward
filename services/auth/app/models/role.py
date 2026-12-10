from sqlalchemy import Boolean, Column, JSON, String, Text

from app.db.base import BaseModel

# Canonical permission keys used across this service and read verbatim off the
# JWT `perms` claim by other services (see shared/jwt_contract.md). Keep this
# list and the seeded roles in scripts/seed.py in sync.
PERMISSIONS = [
    "admin:*",          # full super-admin: manage users, roles, invites, activity
    "crm:read",
    "crm:write",
    "social:read",
    "social:write",
    "email:write",
    "messaging:read",
    "messaging:write",
]


class Role(BaseModel):
    """A named set of permissions, assignable to users. Mirrors the shape of
    Tolkyn's Package.modules (a plain list of granted keys) but scoped to
    internal staff roles rather than multi-tenant pricing tiers."""

    __tablename__ = "roles"

    slug = Column(String(40), nullable=False, unique=True)   # super_admin | crm_agent | ...
    name = Column(String(80), nullable=False)
    description = Column(Text, nullable=True)
    permissions = Column(JSON, nullable=False, default=list)  # subset of PERMISSIONS, or ["admin:*"]
    is_system = Column(Boolean, nullable=False, default=False)  # seeded role; cannot be deleted
