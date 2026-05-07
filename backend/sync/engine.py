from sqlalchemy.orm import Session


class SyncEngine:
    def __init__(self, db: Session):
        self.db = db

    def pull(self) -> dict:
        return {"status": "ok", "data": [], "timestamp": None}

    def push(self, data: dict) -> dict:
        return {"status": "ok", "applied": len(data.get("changes", []))}

    def status(self) -> dict:
        return {"status": "idle", "last_sync": None, "pending": 0}
