from sqlalchemy import Column, Integer, String, Boolean, Date, Text
from backend.core.database import Base


class Paciente(Base):
    __tablename__ = "pacientes"

    id = Column(Integer, primary_key=True, index=True)
    nome = Column(String(200), nullable=False)
    idade = Column(Integer)
    telefone = Column(String(20))
    ig_semanas = Column(Integer)
    ig_dias = Column(Integer)
    risco = Column(String(20), default="baixo")
    trimestre = Column(Integer)
    ativa = Column(Boolean, default=True)
    data_cadastro = Column(Date)
    observacoes = Column(String(500))
    questionario_json = Column(Text)
