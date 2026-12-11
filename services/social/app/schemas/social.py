from datetime import datetime

from pydantic import BaseModel


class ConnectionOut(BaseModel):
    id: str
    profile_username: str
    platform: str
    handle: str | None = None
    display_name: str | None = None
    status: str
    followers: int | None = None
    last_synced_at: datetime | None = None
    last_error: str | None = None
    created_at: datetime


class ConnectRequest(BaseModel):
    profile_username: str
    platforms: list[str] = []
    redirect_path: str = "/dashboard/social?connected=1"


class ConnectResponse(BaseModel):
    access_url: str


class PostCreate(BaseModel):
    profile_username: str
    kind: str = "text"  # text | photos | video
    platforms: list[str] = []
    caption: str | None = None
    media_urls: list[str] = []
    media_type: str | None = None  # Instagram-only: "STORIES" to post as a story instead of feed/REELS
    scheduled_at: datetime | None = None
    save_as_draft: bool = False  # true: just save it, never calls Upload Post


class PostOut(BaseModel):
    id: str
    profile_username: str
    kind: str
    platforms: list[str]
    caption: str | None = None
    media_urls: list[str]
    media_type: str | None = None
    status: str
    scheduled_at: datetime | None = None
    published_at: datetime | None = None
    per_platform_result: dict
    error: str | None = None
    created_by_name: str | None = None
    created_at: datetime


class MediaUploadOut(BaseModel):
    url: str
    kind: str  # image | video


class AnalyticsOut(BaseModel):
    profile_username: str
    configured: bool
    raw: dict


class InboxSyncResult(BaseModel):
    new_messages: int
    new_leads: int
    errors: list[str]


class SeenMessageOut(BaseModel):
    id: str
    platform: str
    kind: str
    author_name: str | None = None
    message: str | None = None
    is_lead: bool
    ingested: bool
    profile_username: str | None = None
    recipient_id: str | None = None
    post_id: str | None = None
    replied: bool
    replied_message: str | None = None
    created_at: datetime


class InboxReplyIn(BaseModel):
    message: str
