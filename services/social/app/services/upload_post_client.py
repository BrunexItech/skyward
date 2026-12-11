"""Thin client for api.upload-post.com, ported from Tolkyn's
upload_post_client.py — same endpoint shapes, same auth header, trimmed to
what Skyward's composer and inbox-polling actually use."""
import httpx

from app.core.config import settings

PLATFORM_MAP = {
    "facebook": "facebook",
    "instagram": "instagram",
    "x": "x",
    "twitter": "x",
    "linkedin": "linkedin",
    "tiktok": "tiktok",
    "youtube": "youtube",
}


class UploadPostError(Exception):
    def __init__(self, message: str, status_code: int | None = None, payload: dict | None = None):
        super().__init__(message)
        self.status_code = status_code
        self.payload = payload or {}


def _normalize_platforms(platforms: list[str]) -> list[str]:
    out = []
    for p in platforms:
        mapped = PLATFORM_MAP.get(p.lower())
        if not mapped:
            raise UploadPostError(f"Unsupported platform: {p}")
        out.append(mapped)
    return out


class UploadPostClient:
    def __init__(self, api_key: str | None = None, base_url: str | None = None):
        self.api_key = api_key or settings.UPLOAD_POST_API_KEY
        self.base_url = (base_url or settings.UPLOAD_POST_BASE_URL).rstrip("/")

    @property
    def is_configured(self) -> bool:
        return bool(self.api_key)

    def _headers(self) -> dict:
        return {"Authorization": f"Apikey {self.api_key}"}

    async def _request(self, method: str, path: str, **kwargs) -> dict:
        if not self.is_configured:
            raise UploadPostError("UPLOAD_POST_API_KEY is not set")
        url = f"{self.base_url}{path}"
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.request(method, url, headers=self._headers(), **kwargs)
        try:
            data = resp.json()
        except ValueError:
            data = {"raw": resp.text}
        if resp.status_code >= 400 or data.get("success") is False:
            raise UploadPostError(data.get("message", "Upload Post request failed"), resp.status_code, data)
        return data

    # ---- profiles / connect ----
    async def list_profiles(self) -> dict:
        return await self._request("GET", "/uploadposts/users")

    async def create_profile(self, username: str) -> dict:
        return await self._request("POST", "/uploadposts/users", json={"username": username})

    async def delete_profile(self, username: str) -> dict:
        return await self._request("DELETE", "/uploadposts/users", json={"username": username})

    async def generate_connect_url(
        self, username: str, redirect_url: str, platforms: list[str] | None = None
    ) -> dict:
        body = {
            "username": username,
            "redirect_url": redirect_url,
            "connect_title": "Connect Skyward Airlines accounts",
        }
        if platforms:
            body["platforms"] = _normalize_platforms(platforms)
        return await self._request("POST", "/uploadposts/users/generate-jwt", json=body)

    # ---- publishing ----
    async def upload_text(self, user: str, platforms: list[str], text: str, scheduled_date: str | None = None) -> dict:
        data = {"user": user, "platform[]": _normalize_platforms(platforms), "text": text}
        if scheduled_date:
            data["scheduled_date"] = scheduled_date
        return await self._request("POST", "/upload_text", data=data)

    async def upload_photos(
        self, user: str, platforms: list[str], photo_urls: list[str], caption: str = "",
        scheduled_date: str | None = None, media_type: str | None = None,
    ) -> dict:
        data = {
            "user": user,
            "platform[]": _normalize_platforms(platforms),
            "caption": caption,
            "photo_urls[]": photo_urls,
        }
        if scheduled_date:
            data["scheduled_date"] = scheduled_date
        # Instagram-only, per Upload Post's docs: "REELS" (default, feed) or
        # "STORIES". Only meaningful when platforms == ["instagram"].
        if media_type:
            data["media_type"] = media_type
        return await self._request("POST", "/upload_photos", data=data)

    async def upload_video(
        self, user: str, platforms: list[str], video_url: str, caption: str = "",
        scheduled_date: str | None = None, media_type: str | None = None,
    ) -> dict:
        data = {
            "user": user,
            "platform[]": _normalize_platforms(platforms),
            "caption": caption,
            "video_url": video_url,
            "async_upload": True,
        }
        if scheduled_date:
            data["scheduled_date"] = scheduled_date
        if media_type:
            data["media_type"] = media_type
        return await self._request("POST", "/upload", data=data)

    # ---- status / history ----
    async def status(self, request_id: str | None = None, job_id: str | None = None) -> dict:
        params = {}
        if request_id:
            params["request_id"] = request_id
        if job_id:
            params["job_id"] = job_id
        return await self._request("GET", "/uploadposts/status", params=params)

    async def history(self, page: int = 1, limit: int = 20) -> dict:
        snapped = min((n for n in (10, 20, 50, 100) if n >= limit), default=100)
        return await self._request("GET", "/uploadposts/history", params={"page": page, "limit": snapped})

    async def unpublish(self, platform: str, user: str, post_id: str) -> dict:
        return await self._request(
            "POST", "/uploadposts/unpublish", json={"platform": PLATFORM_MAP.get(platform, platform), "user": user, "post_id": post_id}
        )

    # ---- analytics ----
    async def analytics(self, profile_username: str, platforms: list[str] | None = None) -> dict:
        params = {}
        if platforms:
            params["platforms"] = ",".join(_normalize_platforms(platforms))
        return await self._request("GET", f"/analytics/{profile_username}", params=params)

    # ---- engagement (comments / DMs — the lead-capture surface) ----
    async def comments(self, platform: str, user: str, post_id: str, limit: int = 25) -> dict:
        return await self._request(
            "GET", "/comments", params={"platform": PLATFORM_MAP.get(platform, platform), "user": user, "post_id": post_id, "limit": limit}
        )

    async def dm_conversations(self, user: str, platform: str = "instagram") -> dict:
        return await self._request("GET", "/dms/conversations", params={"user": user, "platform": PLATFORM_MAP.get(platform, platform)})

    async def create_comment(
        self, platform: str, user: str, message: str, *, post_id: str | None = None, comment_id: str | None = None,
    ) -> dict:
        body: dict = {"platform": PLATFORM_MAP.get(platform, platform), "user": user, "message": message}
        if comment_id:
            body["comment_id"] = comment_id
        if post_id:
            body["post_id"] = post_id
        return await self._request("POST", "/comments/create", json=body)

    async def dm_send(self, user: str, recipient_id: str, message: str, platform: str = "instagram") -> dict:
        return await self._request(
            "POST", "/dms/send", json={"platform": PLATFORM_MAP.get(platform, platform), "user": user, "recipient_id": recipient_id, "message": message},
        )


upload_post_client = UploadPostClient()
