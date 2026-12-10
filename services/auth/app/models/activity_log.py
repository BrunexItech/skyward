from sqlalchemy import Column, ForeignKey, JSON, String

from app.db.base import BaseModel


class ActivityLog(BaseModel):
    """One audit row per sensitive admin action (invite sent, role changed,
    user suspended, login) — feeds the super-admin Activity screen."""

    __tablename__ = "activity_logs"

    actor_id = Column(String(36), ForeignKey("users.id"), nullable=True, index=True)
    actor_email = Column(String(255), nullable=True)
    action = Column(String(60), nullable=False, index=True)  # e.g. "user.invited", "role.changed"
    target_type = Column(String(40), nullable=True)
    target_id = Column(String(36), nullable=True)
    meta = Column(JSON, nullable=False, default=dict)
    ip_address = Column(String(50), nullable=True)
