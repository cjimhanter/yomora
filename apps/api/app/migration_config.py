from app.core.database import database_config
from app.core.settings import Settings

TORTOISE_ORM = database_config(Settings())
