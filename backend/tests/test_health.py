from collections.abc import Iterator
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.exc import OperationalError

from app.core.config import Settings
from app.main import create_app


@pytest.fixture
def client() -> Iterator[TestClient]:
    settings = Settings(
        _env_file=None,
        db_app_password="test-password",
        cors_allowed_origins=["http://localhost:5173"],
    )
    with TestClient(create_app(settings)) as client:
        yield client


def test_liveness_does_not_open_a_session(client: TestClient) -> None:
    client.app.state.sessions = MagicMock()
    response = client.get("/api/v1/health/live")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
    client.app.state.sessions.assert_not_called()


def test_readiness_checks_database_with_a_session(client: TestClient) -> None:
    sessions = MagicMock()
    context = sessions.return_value
    client.app.state.sessions = sessions
    response = client.get("/api/v1/health/ready")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "ok"}
    statement, = context.__enter__.return_value.execute.call_args.args
    assert str(statement) == "SELECT 1"
    context.__exit__.assert_called_once()


def test_readiness_does_not_expose_connection_errors(client: TestClient) -> None:
    sessions = MagicMock()
    sessions.return_value.__enter__.return_value.execute.side_effect = OperationalError(
        "SELECT 1", {}, RuntimeError("private connection details")
    )
    client.app.state.sessions = sessions
    response = client.get("/api/v1/health/ready")

    assert response.status_code == 503
    assert response.json() == {
        "error": {"code": "database_unavailable", "message": "PostgreSQL is unavailable."},
    }
    assert client.get("/api/v1/health/live").status_code == 200


def test_cors_is_limited_to_configured_origins(client: TestClient) -> None:
    for origin, expected in [("http://localhost:5173", True), ("http://other.example", False)]:
        response = client.get("/api/v1/health/live", headers={"Origin": origin})
        assert (response.headers.get("access-control-allow-origin") == origin) is expected


def test_unknown_endpoint_uses_error_envelope(client: TestClient) -> None:
    response = client.get("/missing")
    assert response.status_code == 404
    assert response.json() == {"error": {"code": "http_404", "message": "Resource not found."}}


def test_api_documents_readiness_and_unavailability(client: TestClient) -> None:
    schema = client.get("/openapi.json").json()
    responses = schema["paths"]["/api/v1/health/ready"]["get"]["responses"]
    assert set(responses) == {"200", "503"}
