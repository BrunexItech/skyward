from fastapi import APIRouter

from app.api.campaigns import router as campaigns_router
from app.api.settings import router as settings_router
from app.api.whatsapp import router as whatsapp_router

router = APIRouter()
router.include_router(campaigns_router)
router.include_router(settings_router)
router.include_router(whatsapp_router)
