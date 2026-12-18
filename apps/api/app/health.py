import asyncio
from typing import Literal

from fastapi import APIRouter
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from app.core.database import check_database
from app.core.errors import ErrorResponse, error_response
from app.core.logging import log

router = APIRouter(tags=["Status"])


class Health(BaseModel):
    status: Literal["ok"] = "ok"


class Readiness(BaseModel):
    status: Literal["ready"] = "ready"


@router.get("/health")
async def health() -> Health:
    """Check that the server can answer without using PostgreSQL."""
    return Health()


@router.get("/ready", response_model=Readiness, responses={503: {"model": ErrorResponse}})
async def ready() -> Readiness | JSONResponse:
    """Check that PostgreSQL can answer a query within three seconds."""
    try:
        async with asyncio.timeout(3):
            await check_database()
    except Exception as exc:
        # Driver, pool and connection failures must all fail this probe.
        log.warning(
            "database_unavailable", extra={"context": {"exception": type(exc).__name__}}
        )
        return error_response(503, "database_unavailable", "Database is unavailable.")
    return Readiness()
