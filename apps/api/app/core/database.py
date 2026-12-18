from tortoise import connections

from app.core.settings import Settings


def database_config(settings: Settings) -> dict:
    return {
        "connections": {
            "default": {
                "engine": "tortoise.backends.asyncpg",
                "credentials": {
                    "host": settings.postgres_host,
                    "port": settings.postgres_port,
                    "user": settings.postgres_user,
                    "password": settings.postgres_password.get_secret_value(),
                    "database": settings.postgres_db,
                },
            }
        },
        "apps": {
            "models": {
                "models": ["app.probes.models"],
                "default_connection": "default",
                "migrations": "app.migrations",
            }
        },
        "use_tz": True,
    }


async def check_database() -> None:
    await connections.get("default").execute_query("SELECT 1")
