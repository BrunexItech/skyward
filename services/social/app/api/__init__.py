from fastapi import APIRouter

from app.api.social import router as social_router

router = APIRouter()
router.include_router(social_router)
