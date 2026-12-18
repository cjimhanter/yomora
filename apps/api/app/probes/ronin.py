"""Development-only HTTP adapter. No product code depends on Ronin."""

from fastapi import APIRouter
from fastapi_ronin.decorators import schema, viewset
from fastapi_ronin.viewsets import ModelViewSet
from pydantic import ConfigDict, Field
from tortoise.contrib.pydantic import PydanticModel

from app.probes.models import Probe


class ProbeRouter(APIRouter):
    def add_api_route(self, path, endpoint, *, methods=None, **kwargs):
        # FastAPI assigns one OpenAPI operation ID per route. Ronin groups PUT and PATCH.
        for method in methods or ["GET"]:
            super().add_api_route(path, endpoint, methods=[method], **kwargs)


router = ProbeRouter(prefix="/dev/probes", tags=["Development"])


@schema(model=Probe)
class ProbeWrite(PydanticModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    label: str = Field(min_length=1, max_length=80)


@schema(model=Probe)
class ProbeRead(PydanticModel):
    id: int
    label: str


@viewset(router)
class ProbeViewSet(ModelViewSet[Probe]):
    trailing_slash = "append"
    model = Probe
    create_schema = ProbeWrite
    update_schema = ProbeWrite
    read_schema = ProbeRead
