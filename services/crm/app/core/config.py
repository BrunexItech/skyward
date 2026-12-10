import os

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    APP_NAME: str = "Skyward CRM Service"
    APP_ENV: str = "development"
    DEBUG: bool = True

    DATABASE_URL: str = "postgresql+asyncpg://skyward:skyward@postgres:5432/crm_db"

    JWT_PUBLIC_KEY: str = ""
    JWT_PUBLIC_KEY_FILE: str = ""
    JWT_ALGORITHM: str = "RS256"

    # Shared secret the (future) social-service / lead ingestion scripts use
    # to call POST /crm/leads/ingest without needing a staff JWT — this is a
    # service-to-service credential, never shown in the UI.
    LEAD_INGEST_TOKEN: str = "change-me"

    ALLOWED_ORIGINS: list[str] = ["*"]

    @property
    def is_production(self) -> bool:
        return self.APP_ENV == "production"

    def model_post_init(self, __context) -> None:
        if not self.JWT_PUBLIC_KEY and self.JWT_PUBLIC_KEY_FILE and os.path.exists(self.JWT_PUBLIC_KEY_FILE):
            self.JWT_PUBLIC_KEY = open(self.JWT_PUBLIC_KEY_FILE).read()


settings = Settings()
