from http import HTTPStatus

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from starlette.exceptions import HTTPException

from app.core.logging import log


class Error(BaseModel):
    code: str
    message: str


class ErrorResponse(BaseModel):
    error: Error


def error_response(
    status: int, code: str, message: str, headers: dict[str, str] | None = None
) -> JSONResponse:
    body = ErrorResponse(error=Error(code=code, message=message))
    return JSONResponse(status_code=status, content=body.model_dump(), headers=headers)


def register_errors(app: FastAPI) -> None:
    @app.exception_handler(HTTPException)
    async def http_error(request: Request, exc: HTTPException) -> JSONResponse:
        status = HTTPStatus(exc.status_code)
        return error_response(status, status.name.lower(), status.phrase, exc.headers)

    @app.exception_handler(RequestValidationError)
    async def invalid_request(request: Request, exc: RequestValidationError) -> JSONResponse:
        return error_response(422, "validation_error", "Check the request fields.")

    @app.exception_handler(Exception)
    async def unexpected_error(request: Request, exc: Exception) -> JSONResponse:
        log.error("request_failed", extra={"context": {"exception": type(exc).__name__}})
        return error_response(500, "internal_error", "Internal server error.")
