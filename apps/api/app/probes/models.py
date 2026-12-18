from tortoise import fields
from tortoise.models import Model


class Probe(Model):
    id = fields.IntField(primary_key=True)
    label = fields.CharField(max_length=80)
