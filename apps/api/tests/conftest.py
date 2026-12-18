import os
import subprocess
from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.core.settings import Settings
from app.main import create_app


@pytest.fixture(scope="session")
def test_settings() -> Settings:
    # Only target the disposable Compose service, even if .env points elsewhere.
    return Settings(
        postgres_host="127.0.0.1",
        postgres_port=5433,
        postgres_user="yomora_test",
        postgres_db="yomora_test",
        enable_probes=True,
    )


@pytest.fixture(scope="session")
def client(test_settings: Settings) -> Iterator[TestClient]:
    env = {
        **os.environ,
        "POSTGRES_HOST": test_settings.postgres_host,
        "POSTGRES_PORT": str(test_settings.postgres_port),
        "POSTGRES_USER": test_settings.postgres_user,
        "POSTGRES_DB": test_settings.postgres_db,
        "POSTGRES_PASSWORD": test_settings.postgres_password.get_secret_value(),
    }
    for _ in range(2):  # The second run must leave an up-to-date database alone.
        subprocess.run(
            ["tortoise", "--config", "app.migration_config.TORTOISE_ORM", "migrate"],
            cwd=Path(__file__).resolve().parents[1],
            env=env,
            check=True,
            timeout=60,
        )
    with TestClient(create_app(test_settings)) as http:
        yield http
