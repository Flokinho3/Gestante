from sqlalchemy import Column, Integer, String, Boolean
from backend.core.database import Base


class Usuario(Base):
    __tablename__ = "usuarios"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(100), unique=True, nullable=False, index=True)
    password_hash = Column(String(200), nullable=False)
    nome_completo = Column(String(200))
    ativo = Column(Boolean, default=True)
