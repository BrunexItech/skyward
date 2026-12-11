from fastapi import APIRouter

from app.api.analytics import router as analytics_router
from app.api.campaigns import router as campaigns_router
from app.api.settings import router as settings_router

router = APIRouter()
router.include_router(campaigns_router)
router.include_router(settings_router)
router.include_router(analytics_router)
