from pathlib import Path
from pydantic_settings import BaseSettings

ROOT_DIR = Path(__file__).resolve().parents[2]
DEFAULT_DB_PATH = ROOT_DIR / "backend/bd/gestante.db"


class Settings(BaseSettings):
    app_name: str = "GestanteSaúde"
    database_url: str = f"sqlite:///{DEFAULT_DB_PATH}"
    secret_key: str = "super-secret-key-change-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 480

    class Config:
        env_file = ".env"


settings = Settings()
