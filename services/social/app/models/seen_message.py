from sqlalchemy import Boolean, Column, String, Text, UniqueConstraint

from app.db.base import BaseModel


class SeenMessage(BaseModel):
    """Dedupe + audit log for the inbox poller: every comment/DM Upload
    Post has returned, whether or not it turned out to be a lead, so the
    poller never double-ingests the same message into the CRM."""

    __tablename__ = "social_seen_messages"

    platform = Column(String(30), nullable=False, index=True)
    external_id = Column(String(255), nullable=False, index=True)
    kind = Column(String(20), nullable=False, default="comment")  # comment|dm
    author_name = Column(String(255), nullable=True)
    message = Column(Text, nullable=True)
    is_lead = Column(Boolean, nullable=False, default=False)
    ingested = Column(Boolean, nullable=False, default=False)
    profile_username = Column(String(255), nullable=True)  # which connected profile this came in on, needed to reply
    recipient_id = Column(String(255), nullable=True)  # DM participant id to reply to (dm_send's recipient_id)
    post_id = Column(String(255), nullable=True)  # which post this comment was on, needed to reply
    replied = Column(Boolean, nullable=False, default=False)
    replied_message = Column(Text, nullable=True)

    __table_args__ = (UniqueConstraint("platform", "external_id", name="uq_social_seen_platform_external"),)
