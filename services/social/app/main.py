import asyncio
import logging
from contextlib import asynccontextmanager

from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api import router as api_router
from app.core.config import settings
from app.db import init_db
from app.services import inbox_sync

logger = logging.getLogger("social.main")


async def _poll_loop():
    while True:
        await asyncio.sleep(settings.SOCIAL_POLL_INTERVAL_SECONDS)
        try:
            result = await inbox_sync.sync_all()
            if result["new_messages"]:
                logger.info("inbox sweep: %s", result)
        except Exception:  # noqa: BLE001 — a transient failure must not kill the loop
            logger.exception("inbox sweep failed")


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    task = None
    if settings.SOCIAL_POLL_INTERVAL_SECONDS > 0:
        task = asyncio.create_task(_poll_loop())
    yield
    if task:
        task.cancel()


app = FastAPI(
    title=settings.APP_NAME,
    description="Skyward Airlines social service: Upload Post posting, metrics and lead polling",
    docs_url="/docs" if settings.DEBUG else None,
    redoc_url="/redoc" if settings.DEBUG else None,
    openapi_url="/openapi.json" if settings.DEBUG else None,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)

_media_dir = Path(__file__).resolve().parent.parent / "media" / "uploads"
_media_dir.mkdir(parents=True, exist_ok=True)
app.mount("/media/uploads", StaticFiles(directory=str(_media_dir)), name="media")


@app.get("/health", tags=["health"])
async def health():
    return {"status": "healthy", "service": "social"}
