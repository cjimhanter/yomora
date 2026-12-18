from uuid import uuid4

import pytest
from fastapi.testclient import TestClient


def test_status_and_documentation(client: TestClient):
    assert client.get("/health").json() == {"status": "ok"}
    assert client.get("/ready").json() == {"status": "ready"}
    assert client.get("/docs").status_code == 200
    paths = client.get("/openapi.json").json()["paths"]
    assert "503" in paths["/ready"]["get"]["responses"]
    assert "post" in paths["/dev/probes/"]
    ids = [operation["operationId"] for path in paths.values() for operation in path.values()]
    assert len(set(ids)) == len(ids)


def test_ronin_crud(client: TestClient):
    path = "/dev/probes/"
    label = uuid4().hex
    created = client.post(path, json={"label": label})
    assert created.status_code == 201, created.text
    item = created.json()
    assert item == {"id": item["id"], "label": label}
    detail = f"{path}{item['id']}/"
    assert client.get(detail).json() == item
    assert item in client.get(path).json()
    invalid = client.patch(detail, json={"id": item["id"], "label": "override"})
    assert invalid.status_code == 422
    assert client.get(detail).json() == item
    for method in ("PUT", "PATCH"):
        changed = client.request(method, detail, json={"label": method})
        assert changed.status_code == 200, changed.text
        assert changed.json() == {"id": item["id"], "label": method}
        assert client.get(detail).json() == changed.json()
    deleted = client.delete(detail)
    assert deleted.status_code == 204
    assert deleted.content == b""
    missing = client.get(detail)
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "not_found"


@pytest.mark.parametrize("body", [{}, {"label": ""}, {"label": "  "}, {"label": "x" * 81}])
def test_invalid_probe(client: TestClient, body: dict):
    response = client.post("/dev/probes/", json=body)
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_error"
