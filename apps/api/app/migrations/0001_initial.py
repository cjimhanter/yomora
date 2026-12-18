from tortoise import fields
from tortoise.migrations import CreateModel
from tortoise.migrations.migration import Migration as BaseMigration


class Migration(BaseMigration):
    dependencies = []
    operations = [
        CreateModel(
            name="Probe",
            fields=[
                ("id", fields.IntField(primary_key=True)),
                ("label", fields.CharField(max_length=80)),
            ],
            options={},
        )
    ]
