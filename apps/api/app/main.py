from contextlib import asynccontextmanager
from time import perf_counter

from fastapi import FastAPI, Request
from tortoise.contrib.fastapi import RegisterTortoise

from app.core.database import database_config
from app.core.errors import ErrorResponse, register_errors
from app.core.logging import log
from app.core.settings import Settings
from app.health import router as health_router


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        async with RegisterTortoise(app=app, config=database_config(settings)):
            log.info("api_started")
            yield
        log.info("api_stopped")

    app = FastAPI(
        title="Yomora API",
        version="0.1.0",
        lifespan=lifespan,
        responses={code: {"model": ErrorResponse} for code in (404, 422, 500)},
    )
    register_errors(app)

    @app.middleware("http")
    async def log_request(request: Request, call_next):
        started = perf_counter()
        response = await call_next(request)
        log.info(
            "request",
            extra={
                "context": {
                    "method": request.method,
                    "route": getattr(request.scope.get("route"), "path", None),
                    "status": response.status_code,
                    "duration_ms": round((perf_counter() - started) * 1000, 1),
                }
            },
        )
        return response

    app.include_router(health_router)
    if settings.enable_probes:
        from app.probes.ronin import router as probe_router

        app.include_router(probe_router)
    return app
