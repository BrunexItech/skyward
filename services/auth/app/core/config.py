import os

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    APP_NAME: str = "Skyward Auth Service"
    APP_ENV: str = "development"
    DEBUG: bool = True

    DATABASE_URL: str = "postgresql+asyncpg://skyward:skyward@postgres:5432/auth_db"

    # Either set directly, or point *_FILE at the PEM on disk (how
    # docker-compose wires this up — see scripts/gen_jwt_keys.sh).
    JWT_PRIVATE_KEY: str = ""
    JWT_PRIVATE_KEY_FILE: str = ""
    JWT_PUBLIC_KEY: str = ""
    JWT_PUBLIC_KEY_FILE: str = ""
    JWT_ALGORITHM: str = "RS256"
    ACCESS_TOKEN_MINUTES: int = 120
    REFRESH_TOKEN_DAYS: int = 7

    ALLOWED_ORIGINS: list[str] = ["*"]

    @property
    def is_production(self) -> bool:
        return self.APP_ENV == "production"

    def model_post_init(self, __context) -> None:
        if not self.JWT_PRIVATE_KEY and self.JWT_PRIVATE_KEY_FILE and os.path.exists(self.JWT_PRIVATE_KEY_FILE):
            self.JWT_PRIVATE_KEY = open(self.JWT_PRIVATE_KEY_FILE).read()
        if not self.JWT_PUBLIC_KEY and self.JWT_PUBLIC_KEY_FILE and os.path.exists(self.JWT_PUBLIC_KEY_FILE):
            self.JWT_PUBLIC_KEY = open(self.JWT_PUBLIC_KEY_FILE).read()


settings = Settings()
