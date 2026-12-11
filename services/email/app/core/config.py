import os

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    APP_NAME: str = "Skyward Email Service"
    APP_ENV: str = "development"
    DEBUG: bool = True

    DATABASE_URL: str = "postgresql+asyncpg://skyward:skyward@postgres:5432/email_db"

    JWT_PUBLIC_KEY: str = ""
    JWT_PUBLIC_KEY_FILE: str = ""
    JWT_ALGORITHM: str = "RS256"

    # Used to pull passenger recipients by route/loyalty tier/stage when a
    # campaign targets a CRM segment instead of an uploaded list.
    CRM_BASE_URL: str = "http://crm:8000"
    LEAD_INGEST_TOKEN: str = "change-me"

    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM_EMAIL: str = "noreply@skywardairlines.co.ke"
    SMTP_FROM_NAME: str = "Skyward Airlines"
    SMTP_USE_TLS: bool = True

    # Public origin this stack is served at — baked into flyer image/logo
    # URLs so they resolve from inside a recipient's email client, not just
    # from the Docker network.
    PUBLIC_BASE_URL: str = "http://localhost:8080"
    UPLOAD_DIR: str = "/app/uploads"

    # A safety ceiling against fat-fingering a segment filter, not a real
    # business limit — raise it (or pass MAX_RECIPIENTS_PER_SEND in .env) if
    # a single campaign's audience ever needs to be bigger than this. The
    # actual sending limit is whatever your SMTP provider allows per day.
    MAX_RECIPIENTS_PER_SEND: int = 20000

    ALLOWED_ORIGINS: list[str] = ["*"]

    @property
    def is_production(self) -> bool:
        return self.APP_ENV == "production"

    @property
    def smtp_configured(self) -> bool:
        return bool(self.SMTP_HOST and self.SMTP_USER and self.SMTP_PASSWORD)

    def model_post_init(self, __context) -> None:
        if not self.JWT_PUBLIC_KEY and self.JWT_PUBLIC_KEY_FILE and os.path.exists(self.JWT_PUBLIC_KEY_FILE):
            self.JWT_PUBLIC_KEY = open(self.JWT_PUBLIC_KEY_FILE).read()


settings = Settings()
