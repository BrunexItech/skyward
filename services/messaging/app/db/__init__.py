from app.db.session import engine, AsyncSessionLocal, get_db
from app.db.base import Base


async def init_db() -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)


__all__ = ["engine", "AsyncSessionLocal", "get_db", "Base", "init_db"]
