import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.deps import CurrentUser, require_permission
from app.db import get_db
from app.models.campaign import Campaign
from app.models.connection import ConnectionStatus, SocialConnection
from app.models.post import Post, PostKind, PostStatus
from app.models.seen_message import SeenMessage
from app.schemas.social import (
    AnalyticsOut, CampaignCreate, CampaignOut, CampaignUpdate, ConnectionOut, ConnectRequest, ConnectResponse,
    InboxReplyIn, InboxSyncResult, MediaUploadOut, PostCreate, PostOut, SeenMessageOut,
)
from app.services import inbox_sync
from app.services.upload_post_client import UploadPostError, upload_post_client

router = APIRouter(prefix="/social", tags=["social"])

_MEDIA_DIR = Path(__file__).resolve().parents[2] / "media" / "uploads"
_MEDIA_DIR.mkdir(parents=True, exist_ok=True)
_MAX_UPLOAD_BYTES = 100 * 1024 * 1024  # 100 MB
_IMAGE_EXT = {".jpg", ".jpeg", ".png", ".gif", ".webp", ".heic"}
_VIDEO_EXT = {".mp4", ".mov", ".webm", ".m4v", ".avi", ".mkv"}


@router.post("/media/upload", response_model=MediaUploadOut)
async def upload_media(
    file: UploadFile = File(...), user: CurrentUser = Depends(require_permission("social:write")),
):
    """Accepts an actual image or video file from the composer, stores it,
    and hands back the public URL Upload Post needs to fetch it from —
    this is the one upload button behind both the photo and video paths."""
    ext = Path(file.filename or "").suffix.lower()
    if ext in _IMAGE_EXT:
        kind = "image"
    elif ext in _VIDEO_EXT:
        kind = "video"
    else:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Unsupported file type. Use an image or video file.")

    data = await file.read()
    if not data:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "File is empty")
    if len(data) > _MAX_UPLOAD_BYTES:
        raise HTTPException(status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, "File is larger than 100 MB")

    name = f"{uuid.uuid4().hex}{ext}"
    (_MEDIA_DIR / name).write_bytes(data)
    return MediaUploadOut(url=f"{settings.PUBLIC_BASE_URL}/api/social/media/uploads/{name}", kind=kind)


@router.get("/config")
async def config_status(user: CurrentUser = Depends(require_permission("social:read"))):
    return {"upload_post_configured": upload_post_client.is_configured}


@router.get("/connections", response_model=list[ConnectionOut])
async def list_connections(
    db: AsyncSession = Depends(get_db), user: CurrentUser = Depends(require_permission("social:read")),
):
    rows = (await db.execute(select(SocialConnection).order_by(SocialConnection.created_at.desc()))).scalars().all()
    return rows


@router.post("/connections/connect", response_model=ConnectResponse)
async def start_connect(
    body: ConnectRequest, user: CurrentUser = Depends(require_permission("social:write")),
):
    if not upload_post_client.is_configured:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "UPLOAD_POST_API_KEY is not configured")
    redirect_url = f"{settings.PUBLIC_BASE_URL}{body.redirect_path}"
    try:
        data = await upload_post_client.generate_connect_url(body.profile_username, redirect_url, body.platforms or None)
    except UploadPostError as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, f"Upload Post error: {exc}")
    url = data.get("access_url") or data.get("url")
    if not url:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, "Upload Post did not return a connect URL")
    return ConnectResponse(access_url=url)


@router.post("/connections/sync", response_model=list[ConnectionOut])
async def sync_connections(
    profile_username: str,
    db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("social:write")),
):
    """Pulls the current connected-platform list for a profile straight
    from Upload Post, upserting a SocialConnection row per platform."""
    if not upload_post_client.is_configured:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "UPLOAD_POST_API_KEY is not configured")
    try:
        profile = await upload_post_client.list_profiles()
    except UploadPostError as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, f"Upload Post error: {exc}")

    entries = profile.get("profiles", profile.get("data", []))
    matched = next((p for p in entries if p.get("username") == profile_username), None)
    if matched is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"No Upload Post profile named '{profile_username}' yet")

    social_accounts = matched.get("social_accounts", matched.get("connected_accounts", {})) or {}
    touched: list[SocialConnection] = []
    for platform, info in social_accounts.items():
        row = (
            await db.execute(
                select(SocialConnection).where(
                    SocialConnection.profile_username == profile_username, SocialConnection.platform == platform
                )
            )
        ).scalar_one_or_none()
        if row is None:
            row = SocialConnection(profile_username=profile_username, platform=platform)
            db.add(row)
        row.status = ConnectionStatus.CONNECTED
        row.handle = (info or {}).get("username") or (info or {}).get("handle")
        row.display_name = (info or {}).get("display_name")
        row.followers = (info or {}).get("followers")
        row.last_synced_at = datetime.now(timezone.utc)
        touched.append(row)

    await db.commit()
    for row in touched:
        await db.refresh(row)
    return touched


@router.delete("/connections/{connection_id}")
async def disconnect(
    connection_id: str, db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("social:write")),
):
    row = (await db.execute(select(SocialConnection).where(SocialConnection.id == connection_id))).scalar_one_or_none()
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Connection not found")
    row.status = ConnectionStatus.DISCONNECTED
    await db.commit()
    return {"ok": True}


@router.get("/posts", response_model=list[PostOut])
async def list_posts(
    db: AsyncSession = Depends(get_db), user: CurrentUser = Depends(require_permission("social:read")),
):
    rows = (await db.execute(select(Post).order_by(Post.created_at.desc()))).scalars().all()
    return rows


@router.post("/posts", response_model=PostOut)
async def create_post(
    body: PostCreate, db: AsyncSession = Depends(get_db), user: CurrentUser = Depends(require_permission("social:write")),
):
    try:
        kind = PostKind(body.kind)
    except ValueError:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "kind must be text, photos or video")

    if body.media_type and (kind == PostKind.TEXT or body.platforms != ["instagram"]):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Story posts need photos or video and must target Instagram only")

    if body.save_as_draft:
        # Never touches Upload Post — just an idea parked on the content
        # calendar until someone opens it and actually publishes/schedules it.
        post = Post(
            profile_username=body.profile_username, kind=kind, platforms=body.platforms,
            caption=body.caption, media_urls=body.media_urls, media_type=body.media_type, status=PostStatus.DRAFT,
            scheduled_at=body.scheduled_at, created_by_id=user.id, created_by_name=user.email,
            campaign_id=body.campaign_id,
        )
        db.add(post)
        await db.commit()
        await db.refresh(post)
        return post

    if not upload_post_client.is_configured:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "UPLOAD_POST_API_KEY is not configured")

    scheduled_date = body.scheduled_at.isoformat() if body.scheduled_at else None
    post = Post(
        profile_username=body.profile_username, kind=kind, platforms=body.platforms,
        caption=body.caption, media_urls=body.media_urls, media_type=body.media_type, status=PostStatus.PUBLISHING,
        scheduled_at=body.scheduled_at, created_by_id=user.id, created_by_name=user.email,
        campaign_id=body.campaign_id,
    )
    db.add(post)
    await db.flush()

    try:
        if kind == PostKind.TEXT:
            result = await upload_post_client.upload_text(body.profile_username, body.platforms, body.caption or "", scheduled_date)
        elif kind == PostKind.PHOTOS:
            result = await upload_post_client.upload_photos(
                body.profile_username, body.platforms, body.media_urls, body.caption or "",
                scheduled_date=scheduled_date, media_type=body.media_type,
            )
        else:
            result = await upload_post_client.upload_video(
                body.profile_username, body.platforms, body.media_urls[0] if body.media_urls else "", body.caption or "",
                scheduled_date=scheduled_date, media_type=body.media_type,
            )

        post.provider_request_id = result.get("request_id")
        post.provider_job_id = result.get("job_id")
        post.per_platform_result = result.get("results", result)
        post.status = PostStatus.SCHEDULED if body.scheduled_at else PostStatus.PUBLISHED
        post.published_at = None if body.scheduled_at else datetime.now(timezone.utc)
    except UploadPostError as exc:
        post.status = PostStatus.FAILED
        post.error = str(exc)

    await db.commit()
    await db.refresh(post)
    return post


@router.post("/posts/{post_id}/refresh", response_model=PostOut)
async def refresh_post(
    post_id: str, db: AsyncSession = Depends(get_db), user: CurrentUser = Depends(require_permission("social:write")),
):
    post = (await db.execute(select(Post).where(Post.id == post_id))).scalar_one_or_none()
    if post is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Post not found")
    try:
        result = await upload_post_client.status(request_id=post.provider_request_id, job_id=post.provider_job_id)
        post.per_platform_result = result.get("results", result)
        if result.get("status") == "completed":
            post.status = PostStatus.PUBLISHED
            post.published_at = datetime.now(timezone.utc)
    except UploadPostError as exc:
        post.error = str(exc)
    await db.commit()
    await db.refresh(post)
    return post


@router.get("/analytics", response_model=AnalyticsOut)
async def analytics(
    profile_username: str, user: CurrentUser = Depends(require_permission("social:read")),
):
    if not upload_post_client.is_configured:
        return AnalyticsOut(profile_username=profile_username, configured=False, raw={})
    try:
        data = await upload_post_client.analytics(profile_username)
    except UploadPostError as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, f"Upload Post error: {exc}")
    return AnalyticsOut(profile_username=profile_username, configured=True, raw=data)


@router.post("/inbox/sync", response_model=InboxSyncResult)
async def trigger_inbox_sync(user: CurrentUser = Depends(require_permission("social:write"))):
    result = await inbox_sync.sync_all()
    return InboxSyncResult(**result)


@router.get("/inbox", response_model=list[SeenMessageOut])
async def list_inbox(
    limit: int = 30, db: AsyncSession = Depends(get_db), user: CurrentUser = Depends(require_permission("social:read")),
):
    rows = (
        await db.execute(select(SeenMessage).order_by(SeenMessage.created_at.desc()).limit(min(limit, 100)))
    ).scalars().all()
    return rows


@router.post("/inbox/{message_id}/reply", response_model=SeenMessageOut)
async def reply_to_inbox_message(
    message_id: str, body: InboxReplyIn, db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("social:write")),
):
    row = await db.get(SeenMessage, message_id)
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Message not found")
    if not upload_post_client.is_configured:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Upload Post is not configured")
    if not row.profile_username:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "This message has no connected profile to reply from")
    try:
        if row.kind == "dm":
            if not row.recipient_id:
                raise HTTPException(status.HTTP_400_BAD_REQUEST, "This conversation has no recipient id to reply to")
            await upload_post_client.dm_send(row.profile_username, row.recipient_id, body.message, platform=row.platform)
        else:
            await upload_post_client.create_comment(
                row.platform, row.profile_username, body.message, post_id=row.post_id, comment_id=row.external_id,
            )
    except UploadPostError as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, f"Upload Post error: {exc}")
    row.replied = True
    row.replied_message = body.message
    await db.commit()
    await db.refresh(row)
    return row


@router.get("/campaigns", response_model=list[CampaignOut])
async def list_campaigns(
    db: AsyncSession = Depends(get_db), user: CurrentUser = Depends(require_permission("social:read")),
):
    rows = (await db.execute(select(Campaign).order_by(Campaign.created_at.desc()))).scalars().all()
    counts = dict(
        (await db.execute(select(Post.campaign_id, func.count(Post.id)).group_by(Post.campaign_id))).all()
    )
    out = []
    for row in rows:
        out.append(CampaignOut(
            id=row.id, name=row.name, objective=row.objective, channels=row.channels,
            target_areas=row.target_areas, brief=row.brief, budget=row.budget, goal_metric=row.goal_metric,
            target=row.target, status=row.status, posts_count=counts.get(row.id, 0),
            created_by_name=row.created_by_name, created_at=row.created_at,
        ))
    return out


@router.post("/campaigns", response_model=CampaignOut)
async def create_campaign(
    body: CampaignCreate, db: AsyncSession = Depends(get_db), user: CurrentUser = Depends(require_permission("social:write")),
):
    row = Campaign(
        name=body.name, objective=body.objective, channels=body.channels, target_areas=body.target_areas,
        brief=body.brief, budget=body.budget, goal_metric=body.goal_metric, target=body.target,
        created_by_id=user.id, created_by_name=user.email,
    )
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return CampaignOut(
        id=row.id, name=row.name, objective=row.objective, channels=row.channels, target_areas=row.target_areas,
        brief=row.brief, budget=row.budget, goal_metric=row.goal_metric, target=row.target, status=row.status,
        posts_count=0, created_by_name=row.created_by_name, created_at=row.created_at,
    )


@router.patch("/campaigns/{campaign_id}", response_model=CampaignOut)
async def update_campaign(
    campaign_id: str, body: CampaignUpdate, db: AsyncSession = Depends(get_db),
    user: CurrentUser = Depends(require_permission("social:write")),
):
    row = await db.get(Campaign, campaign_id)
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Campaign not found")
    if body.status:
        if body.status not in ("active", "paused", "completed"):
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "status must be active, paused or completed")
        row.status = body.status
    await db.commit()
    await db.refresh(row)
    posts_count = (
        await db.execute(select(func.count(Post.id)).where(Post.campaign_id == campaign_id))
    ).scalar_one()
    return CampaignOut(
        id=row.id, name=row.name, objective=row.objective, channels=row.channels, target_areas=row.target_areas,
        brief=row.brief, budget=row.budget, goal_metric=row.goal_metric, target=row.target, status=row.status,
        posts_count=posts_count, created_by_name=row.created_by_name, created_at=row.created_at,
    )
