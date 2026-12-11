from sqlalchemy import Column, Float, Integer, JSON, String, Text

from app.db.base import BaseModel


class Campaign(BaseModel):
    """Groups posts under a shared goal (awareness, engagement, conversions,
    traffic) so results can be tracked in one place instead of per-post."""

    __tablename__ = "social_campaigns"

    name = Column(String(255), nullable=False)
    objective = Column(String(30), nullable=False, default="awareness")  # awareness|engagement|conversions|traffic
    channels = Column(JSON, default=list, nullable=False)
    target_areas = Column(JSON, default=list, nullable=False)
    brief = Column(Text, nullable=True)
    budget = Column(Float, nullable=True)
    goal_metric = Column(String(20), nullable=False, default="reach")  # reach|engagement|posts|followers
    target = Column(Integer, nullable=True)
    status = Column(String(20), nullable=False, default="active")  # active|paused|completed

    created_by_id = Column(String(36), nullable=True, index=True)
    created_by_name = Column(String(255), nullable=True)
