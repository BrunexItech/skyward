"""Seeds the five default roles and one Super Admin user.

Run inside the auth service container (has the venv + DATABASE_URL):
    docker compose exec auth python scripts/seed.py
"""
import asyncio
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import select

from app.core.security import hash_password
from app.db import AsyncSessionLocal, init_db
from app.models.role import Role
from app.models.user import User, UserStatus

ROLES = [
    ("super_admin", "Super Admin", "Full platform access", ["admin:*"]),
    ("crm_agent", "CRM Agent", "Manages passengers, bookings and the sales pipeline", ["crm:read", "crm:write"]),
    ("social_manager", "Social Media Manager", "Posts content and manages social leads", ["crm:read", "social:read", "social:write"]),
    ("email_manager", "Marketing Manager", "Sends bulk email, WhatsApp and SMS campaigns", ["crm:read", "email:write", "messaging:read", "messaging:write"]),
    ("viewer", "Viewer", "Read-only access across the platform", ["crm:read", "social:read", "messaging:read"]),
]

SUPER_ADMIN_EMAIL = os.environ.get("SEED_SUPER_ADMIN_EMAIL", "admin@skywardairlines.co.ke")
SUPER_ADMIN_PASSWORD = os.environ.get("SEED_SUPER_ADMIN_PASSWORD", "ChangeMe123!")


async def main():
    await init_db()
    async with AsyncSessionLocal() as db:
        role_by_slug: dict[str, Role] = {}
        for slug, name, desc, perms in ROLES:
            existing = (await db.execute(select(Role).where(Role.slug == slug))).scalar_one_or_none()
            if existing is None:
                existing = Role(slug=slug, name=name, description=desc, permissions=perms, is_system=True)
                db.add(existing)
                await db.flush()
            role_by_slug[slug] = existing

        existing_admin = (await db.execute(select(User).where(User.email == SUPER_ADMIN_EMAIL))).scalar_one_or_none()
        if existing_admin is None:
            admin = User(
                name="Skyward Super Admin",
                email=SUPER_ADMIN_EMAIL,
                password_hash=hash_password(SUPER_ADMIN_PASSWORD),
                role_id=role_by_slug["super_admin"].id,
                status=UserStatus.ACTIVE,
            )
            db.add(admin)
            print(f"Created super admin: {SUPER_ADMIN_EMAIL} / {SUPER_ADMIN_PASSWORD}")
        else:
            print(f"Super admin already exists: {SUPER_ADMIN_EMAIL}")

        await db.commit()
    print("Seed complete.")


if __name__ == "__main__":
    asyncio.run(main())
