from fastapi import APIRouter

from app.api.passengers import router as passengers_router
from app.api.social_leads import router as social_leads_router

router = APIRouter()
router.include_router(passengers_router)
router.include_router(social_leads_router)
