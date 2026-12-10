import os

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    APP_NAME: str = "Skyward Messaging Service"
    APP_ENV: str = "development"
    DEBUG: bool = True

    DATABASE_URL: str = "postgresql+asyncpg://skyward:skyward@postgres:5432/messaging_db"

    JWT_PUBLIC_KEY: str = ""
    JWT_PUBLIC_KEY_FILE: str = ""
    JWT_ALGORITHM: str = "RS256"

    # Pulls passenger recipients by route/loyalty tier/stage when a campaign
    # targets a CRM segment instead of an uploaded list — same seam the
    # email service uses.
    CRM_BASE_URL: str = "http://crm:8000"

    # The self-hosted WhatsApp worker (Baileys) — internal-only, never
    # exposed through nginx.
    WHATSAPP_WORKER_URL: str = "http://whatsapp-worker:4001"
    INTERNAL_SHARED_SECRET: str = "change-me"
    WHATSAPP_WORKSPACE_ID: str = "skyward"

    # Official WhatsApp Cloud API — zero ban risk, preferred when configured.
    # Falls back to the self-hosted session above when these are unset.
    WHATSAPP_CLOUD_TOKEN: str = ""
    WHATSAPP_CLOUD_PHONE_NUMBER_ID: str = ""

    # Bulk SMS — Mobile Sasa (Kenyan aggregator) first, Twilio as a fallback,
    # a clearly-labelled simulated send as the last resort so the composer
    # is usable before real credentials exist.
    MOBILESASA_TOKEN: str = ""
    MOBILESASA_SENDER_ID: str = ""
    MOBILESASA_BASE_URL: str = "https://api.mobilesasa.com"
    TWILIO_ACCOUNT_SID: str = ""
    TWILIO_AUTH_TOKEN: str = ""
    TWILIO_SMS_FROM: str = ""
    DEFAULT_COUNTRY_CODE: str = "+254"

    MAX_RECIPIENTS_PER_SEND: int = 2000

    ALLOWED_ORIGINS: list[str] = ["*"]

    @property
    def is_production(self) -> bool:
        return self.APP_ENV == "production"

    def model_post_init(self, __context) -> None:
        if not self.JWT_PUBLIC_KEY and self.JWT_PUBLIC_KEY_FILE and os.path.exists(self.JWT_PUBLIC_KEY_FILE):
            self.JWT_PUBLIC_KEY = open(self.JWT_PUBLIC_KEY_FILE).read()


settings = Settings()
