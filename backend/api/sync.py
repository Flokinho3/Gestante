from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.core.database import get_db
from backend.sync.engine import SyncEngine

router = APIRouter()


@router.post("/pull")
def sync_pull(db: Session = Depends(get_db)):
    engine = SyncEngine(db)
    return engine.pull()


@router.post("/push")
def sync_push(data: dict, db: Session = Depends(get_db)):
    engine = SyncEngine(db)
    return engine.push(data)


@router.get("/status")
def sync_status(db: Session = Depends(get_db)):
    engine = SyncEngine(db)
    return engine.status()
