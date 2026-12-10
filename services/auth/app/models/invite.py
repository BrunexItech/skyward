from sqlalchemy import Column, DateTime, ForeignKey, String

from app.db.base import BaseModel


class Invite(BaseModel):
    """A pending invitation. The super admin creates one with an email + role;
    the recipient follows a tokenized link to set their password, which
    activates the matching User row (created at invite time in INVITED
    status) — same shape as Tolkyn's AuthToken-driven accept-invite flow."""

    __tablename__ = "invites"

    email = Column(String(255), nullable=False, index=True)
    role_id = Column(String(36), ForeignKey("roles.id"), nullable=False)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    token = Column(String(128), nullable=False, unique=True, index=True)

    invited_by_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    accepted_at = Column(DateTime(timezone=True), nullable=True)
