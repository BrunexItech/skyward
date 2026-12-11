import enum

from sqlalchemy import Column, DateTime, Enum, JSON, String, Text

from app.db.base import BaseModel


class PostKind(str, enum.Enum):
    TEXT = "text"
    PHOTOS = "photos"
    VIDEO = "video"


class PostStatus(str, enum.Enum):
    DRAFT = "draft"
    SCHEDULED = "scheduled"
    PUBLISHING = "publishing"
    PUBLISHED = "published"
    PARTIAL = "partial"
    FAILED = "failed"


class Post(BaseModel):
    """A piece of content composed in Skyward's platform and pushed out to
    one or more connected platforms through Upload Post."""

    __tablename__ = "social_posts"

    profile_username = Column(String(255), nullable=False)
    kind = Column(Enum(PostKind), nullable=False, default=PostKind.TEXT)
    platforms = Column(JSON, default=list, nullable=False)  # ["instagram", "facebook", ...]
    caption = Column(Text, nullable=True)
    media_urls = Column(JSON, default=list, nullable=False)
    media_type = Column(String(20), nullable=True)  # Instagram-only: "STORIES" or null (feed/REELS)

    status = Column(Enum(PostStatus), nullable=False, default=PostStatus.DRAFT, index=True)
    scheduled_at = Column(DateTime(timezone=True), nullable=True)
    published_at = Column(DateTime(timezone=True), nullable=True)

    provider_request_id = Column(String(255), nullable=True)
    provider_job_id = Column(String(255), nullable=True)
    per_platform_result = Column(JSON, default=dict, nullable=False)
    error = Column(Text, nullable=True)

    created_by_id = Column(String(36), nullable=True, index=True)
    created_by_name = Column(String(255), nullable=True)
    campaign_id = Column(String(36), nullable=True, index=True)

    def __repr__(self) -> str:
        return f"<Post {self.kind} | {self.status}>"
