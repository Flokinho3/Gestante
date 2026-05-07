from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text

from backend.api import auth, sync, pacientes
from backend.core.config import settings
from backend.core.database import engine, Base

Base.metadata.create_all(bind=engine)
FRONTEND_DIR = Path(__file__).resolve().parents[1] / "frontend"


def _ensure_schema_updates():
    # Minimal runtime migration for existing SQLite databases.
    with engine.begin() as conn:
        result = conn.execute(text("PRAGMA table_info(pacientes)"))
        columns = {row[1] for row in result.fetchall()}
        if "questionario_json" not in columns:
            conn.execute(text("ALTER TABLE pacientes ADD COLUMN questionario_json TEXT"))


_ensure_schema_updates()

app = FastAPI(title="GestanteSaúde API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(sync.router, prefix="/api/sync", tags=["sync"])
app.include_router(pacientes.router, prefix="/api/pacientes", tags=["pacientes"])


@app.get("/api/health")
def health():
    return {"status": "ok"}


if FRONTEND_DIR.exists():
    # Serves the app shell and static assets from FastAPI, keeping
    # frontend and backend under a single origin.
    app.mount("/", StaticFiles(directory=str(FRONTEND_DIR), html=True), name="frontend")
