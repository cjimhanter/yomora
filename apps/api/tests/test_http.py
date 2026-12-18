"""HTTP contract checks that need no database or local .env."""

import json
import logging
from secrets import token_hex

import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr, ValidationError

from app.core.logging import JsonFormatter
from app.core.settings import Settings
from app.main import create_app


@pytest.fixture
def http(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.delenv("ENABLE_PROBES", raising=False)
    settings = Settings(_env_file=None, postgres_password=SecretStr(token_hex()))
    # Without a lifespan context, these requests cannot start a database pool.
    client = TestClient(create_app(settings), raise_server_exceptions=False)
    yield client
    client.close()


def test_probes_are_private_by_default(http: TestClient):
    assert "/dev/probes/" not in http.get("/openapi.json").json()["paths"]
    response = http.post("/dev/probes/", json={"label": "disabled"})
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


@pytest.mark.parametrize("failure", [ConnectionError, TimeoutError])
def test_outage_keeps_server_alive(http: TestClient, monkeypatch: pytest.MonkeyPatch, failure):
    async def unavailable():
        raise failure("private connection details")

    monkeypatch.setattr("app.health.check_database", unavailable)
    response = http.get("/ready")
    assert response.status_code == 503
    assert response.json() == {
        "error": {"code": "database_unavailable", "message": "Database is unavailable."}
    }
    assert http.get("/health").json() == {"status": "ok"}


def test_method_error_keeps_allow_header(http: TestClient):
    response = http.post("/health")
    assert response.status_code == 405
    assert "GET" in response.headers["allow"]
    assert response.json()["error"]["code"] == "method_not_allowed"


def test_unexpected_error_hides_details(http: TestClient):
    @http.app.get("/test-error")
    async def fail():
        raise RuntimeError("private details")

    response = http.get("/test-error")
    assert response.status_code == 500
    assert response.json() == {
        "error": {"code": "internal_error", "message": "Internal server error."}
    }


def test_empty_database_password_is_rejected():
    with pytest.raises(ValidationError, match="postgres_password"):
        Settings(_env_file=None, postgres_password=SecretStr(""))


def test_structured_log():
    record = logging.makeLogRecord(
        {"msg": "request", "levelname": "INFO", "context": {"status": 200, "route": "/health"}}
    )
    entry = json.loads(JsonFormatter().format(record))
    assert entry["time"].endswith("+00:00")
    assert entry["event"] == "request"
    assert entry["level"] == "INFO"
    assert entry["status"] == 200
    assert entry["route"] == "/health"
