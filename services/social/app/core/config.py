import os

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    APP_NAME: str = "Skyward Social Service"
    APP_ENV: str = "development"
    DEBUG: bool = True

    DATABASE_URL: str = "postgresql+asyncpg://skyward:skyward@postgres:5432/social_db"

    JWT_PUBLIC_KEY: str = ""
    JWT_PUBLIC_KEY_FILE: str = ""
    JWT_ALGORITHM: str = "RS256"

    UPLOAD_POST_API_KEY: str = ""
    UPLOAD_POST_BASE_URL: str = "https://api.upload-post.com/api"

    # Optional: when set, comment/DM lead classification calls OpenAI instead
    # of the keyword heuristic, catching buying signals that don't use the
    # exact keyword list (e.g. "any seats left next week?"). Falls back to
    # the heuristic automatically if unset or the call fails.
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o-mini"

    # Used by this service to call the CRM's service-to-service lead intake
    # (POST /crm/leads/ingest) whenever a poll turns up a buying-signal
    # comment or DM.
    CRM_BASE_URL: str = "http://crm:8000"
    LEAD_INGEST_TOKEN: str = "change-me"

    PUBLIC_BASE_URL: str = "http://localhost:8080"

    # How often the background inbox poller sweeps connected profiles for
    # new comments/DMs. 0 disables the background loop (manual sync only).
    SOCIAL_POLL_INTERVAL_SECONDS: int = 300

    ALLOWED_ORIGINS: list[str] = ["*"]

    @property
    def is_production(self) -> bool:
        return self.APP_ENV == "production"

    def model_post_init(self, __context) -> None:
        if not self.JWT_PUBLIC_KEY and self.JWT_PUBLIC_KEY_FILE and os.path.exists(self.JWT_PUBLIC_KEY_FILE):
            self.JWT_PUBLIC_KEY = open(self.JWT_PUBLIC_KEY_FILE).read()


settings = Settings()
