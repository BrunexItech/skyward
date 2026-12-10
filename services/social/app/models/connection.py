import enum

from sqlalchemy import Column, DateTime, Enum, Integer, String

from app.db.base import BaseModel


class ConnectionStatus(str, enum.Enum):
    CONNECTED = "connected"
    DISCONNECTED = "disconnected"
    ERROR = "error"


class SocialConnection(BaseModel):
    """One Upload Post profile/platform pair — e.g. the Skyward Instagram
    account connected through Upload Post's hosted OAuth flow."""

    __tablename__ = "social_connections"

    profile_username = Column(String(255), nullable=False, index=True)  # Upload Post "user" handle
    platform = Column(String(30), nullable=False, index=True)
    handle = Column(String(255), nullable=True)
    display_name = Column(String(255), nullable=True)
    status = Column(Enum(ConnectionStatus), nullable=False, default=ConnectionStatus.DISCONNECTED)
    followers = Column(Integer, nullable=True)
    last_synced_at = Column(DateTime(timezone=True), nullable=True)
    last_error = Column(String(500), nullable=True)

    def __repr__(self) -> str:
        return f"<SocialConnection {self.platform}:{self.handle}>"
