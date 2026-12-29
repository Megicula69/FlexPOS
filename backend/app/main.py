from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import Settings
from app.core.errors import install_error_handlers
from app.database.session import create_database
from app.modules.health.routes import router as health_router


def create_app(settings: Settings | None = None) -> FastAPI:
    config = settings or Settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        engine, app.state.sessions = create_database(config)
        try:
            yield
        finally:
            engine.dispose()

    api = FastAPI(title="FlexPOS API", version="0.1.0", lifespan=lifespan)
    api.add_middleware(
        CORSMiddleware,
        allow_origins=config.cors_allowed_origins,
        allow_methods=["GET"],
        allow_credentials=False,
    )
    install_error_handlers(api)
    api.include_router(health_router)
    return api
