import os

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from app.core.config import Settings
from app.database.session import create_database
from app.main import create_app

pytestmark = [
    pytest.mark.postgres,
    pytest.mark.skipif(
        os.getenv("RUN_POSTGRES_TESTS") != "1",
        reason="Set RUN_POSTGRES_TESTS=1 with a separate *_test database",
    ),
]


@pytest.fixture
def settings() -> Settings:
    config = Settings()
    assert config.db_name.endswith("_test"), "Integration tests require a separate *_test database"
    return config


def test_api_can_reach_postgres_with_runtime_credentials(settings: Settings) -> None:
    with TestClient(create_app(settings)) as client:
        response = client.get("/api/v1/health/ready")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "ok"}


def test_runtime_role_is_restricted_and_baseline_exists(settings: Settings) -> None:
    engine, sessions = create_database(settings)
    try:
        with sessions() as session:
            role = session.execute(text("""
                SELECT current_user AS username, rolsuper, rolbypassrls, rolcreaterole, rolcreatedb,
                       pg_get_userbyid(datdba) AS database_owner,
                       has_schema_privilege('public', 'CREATE') AS can_create_tables,
                       has_table_privilege('public.alembic_version', 'SELECT') AS can_read_versions
                FROM pg_roles
                JOIN pg_database ON datname = current_database()
                WHERE rolname = current_user
            """)).one()
    finally:
        engine.dispose()

    assert role.username == settings.db_app_user
    assert role.username != role.database_owner
    assert not any((role.rolsuper, role.rolbypassrls, role.rolcreaterole, role.rolcreatedb,
                    role.can_create_tables, role.can_read_versions))
