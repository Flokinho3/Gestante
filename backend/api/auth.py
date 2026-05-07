from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel

from backend.core.database import get_db
from backend.models.usuario import Usuario
from backend.services.auth_service import AuthService

router = APIRouter()


class LoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


@router.post("/login", response_model=TokenResponse)
def login(req: LoginRequest, db: Session = Depends(get_db)):
    user = AuthService.authenticate(db, req.username, req.password)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Credenciais inválidas")
    token = AuthService.create_access_token(data={"sub": user.username})
    return TokenResponse(access_token=token)


@router.post("/register")
def register(req: LoginRequest, db: Session = Depends(get_db)):
    user = AuthService.register(db, req.username, req.password)
    return {"message": "Usuário criado", "username": user.username}
