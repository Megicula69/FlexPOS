import pytest
from pydantic import ValidationError

from app.core.config import MigrationSettings, Settings


def test_runtime_and_migrations_use_separate_credentials() -> None:
    runtime = Settings(_env_file=None, db_app_user="runtime", db_app_password="p:@/word")
    migrate = MigrationSettings(
        _env_file=None, db_migration_user="migrator", db_migration_password="migration-password"
    )

    assert runtime.database_url.username == "runtime"
    assert runtime.database_url.password == "p:@/word"
    assert migrate.database_url.username == "migrator"
    assert "p:@/word" not in repr(runtime)
    assert "p:@/word" not in str(runtime.database_url)


@pytest.mark.parametrize("origin", ["*", "http://*.example.org", "https://example.org/api", "http://example.org:bad"])
def test_rejects_implicit_or_invalid_cors_origins(origin: str) -> None:
    with pytest.raises(ValidationError):
        Settings(_env_file=None, db_app_password="test-password", cors_allowed_origins=[origin])


def test_empty_application_password_is_invalid() -> None:
    with pytest.raises(ValidationError):
        Settings(_env_file=None, db_app_password="")
