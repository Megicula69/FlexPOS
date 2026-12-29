import logging
from typing import Literal

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.core.errors import ErrorResponse, error_response

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/health", tags=["Health"])


class LiveResponse(BaseModel):
    status: Literal["ok"] = "ok"


class ReadyResponse(LiveResponse):
    database: Literal["ok"] = "ok"


@router.get("/live")
def live() -> LiveResponse:
    """Confirm that the API process can serve requests."""
    return LiveResponse()


@router.get(
    "/ready",
    response_model=ReadyResponse,
    responses={503: {"model": ErrorResponse, "description": "Database unavailable"}},
)
def ready(request: Request) -> ReadyResponse | JSONResponse:
    """Check PostgreSQL using the API's restricted runtime credentials."""
    try:
        with request.app.state.sessions() as session:
            session.execute(text("SELECT 1")).scalar_one()
    except SQLAlchemyError as exc:
        logger.warning("Readiness database check failed (%s)", type(exc).__name__)
        return error_response(503, "database_unavailable", "PostgreSQL is unavailable.")
    return ReadyResponse()
