import enum

from sqlalchemy import Boolean, Column, DateTime, Enum, ForeignKey, String
from sqlalchemy.orm import relationship

from app.db.base import BaseModel


class UserStatus(str, enum.Enum):
    INVITED = "invited"
    ACTIVE = "active"
    SUSPENDED = "suspended"


class User(BaseModel):
    __tablename__ = "users"

    name = Column(String(255), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=True)  # NULL until an invited user accepts

    role_id = Column(String(36), ForeignKey("roles.id"), nullable=False, index=True)
    role = relationship("Role", lazy="selectin")

    status = Column(Enum(UserStatus), nullable=False, default=UserStatus.INVITED)

    last_login_at = Column(DateTime(timezone=True), nullable=True)
    last_login_ip = Column(String(50), nullable=True)

    two_factor_enabled = Column(Boolean, nullable=False, default=False)
    two_factor_secret = Column(String(255), nullable=True)

    def __repr__(self) -> str:
        return f"<User {self.email}>"
