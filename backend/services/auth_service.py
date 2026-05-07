from sqlalchemy.orm import Session
from passlib.hash import bcrypt
from jose import jwt
from datetime import datetime, timedelta

from backend.models.usuario import Usuario
from backend.core.config import settings


class AuthService:
    @staticmethod
    def authenticate(db: Session, username: str, password: str) -> Usuario | None:
        user = db.query(Usuario).filter(Usuario.username == username).first()
        if not user or not bcrypt.verify(password, user.password_hash):
            return None
        return user

    @staticmethod
    def register(db: Session, username: str, password: str) -> Usuario:
        hashed = bcrypt.hash(password)
        user = Usuario(username=username, password_hash=hashed)
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    @staticmethod
    def create_access_token(data: dict) -> str:
        to_encode = data.copy()
        expire = datetime.utcnow() + timedelta(minutes=settings.access_token_expire_minutes)
        to_encode.update({"exp": expire})
        return jwt.encode(to_encode, settings.secret_key, algorithm=settings.algorithm)
