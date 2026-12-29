from pathlib import Path
from typing import Literal
from urllib.parse import urlsplit

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy import URL

ROOT_ENV = Path(__file__).resolve().parents[3] / ".env"


class DatabaseSettings(BaseSettings):
    model_config = SettingsConfigDict(env_file=ROOT_ENV, env_file_encoding="utf-8", extra="ignore")

    db_host: str = "127.0.0.1"
    db_port: int = Field(default=5432, ge=1, le=65535)
    db_name: str = Field(default="flexpos", min_length=1)

    def make_url(self, username: str, password: SecretStr) -> URL:
        return URL.create(
            "postgresql+psycopg",
            username=username,
            password=password.get_secret_value(),
            host=self.db_host,
            port=self.db_port,
            database=self.db_name,
        )

    @field_validator("db_host")
    @classmethod
    def require_host(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Specify a PostgreSQL host")
        return value


class Settings(DatabaseSettings):
    app_env: Literal["development", "test", "production"] = "development"
    db_app_user: str = Field(default="flexpos_app", min_length=1)
    db_app_password: SecretStr = Field(min_length=1)
    cors_allowed_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    @field_validator("cors_allowed_origins")
    @classmethod
    def require_explicit_origins(cls, origins: list[str]) -> list[str]:
        for origin in origins:
            parsed = urlsplit(origin)
            if (
                parsed.scheme not in {"http", "https"}
                or not parsed.hostname
                or parsed.username is not None
                or "*" in origin
                or origin != f"{parsed.scheme}://{parsed.netloc}"
            ):
                raise ValueError("Use explicit HTTP(S) origins without paths or wildcards")
            # Accessing port also validates invalid numeric ports.
            if parsed.port == 0:
                raise ValueError("Use a valid HTTP(S) origin port")
        return origins

    @property
    def database_url(self) -> URL:
        return self.make_url(self.db_app_user, self.db_app_password)


class MigrationSettings(DatabaseSettings):
    db_migration_user: str = Field(default="flexpos_migrate", min_length=1)
    db_migration_password: SecretStr = Field(min_length=1)

    @property
    def database_url(self) -> URL:
        return self.make_url(self.db_migration_user, self.db_migration_password)
