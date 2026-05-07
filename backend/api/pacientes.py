from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import json
from typing import Optional, List, Dict, Any

from pydantic import BaseModel

from backend.core.database import get_db
from backend.services.paciente_service import PacienteService

router = APIRouter()

class PacienteCreate(BaseModel):
    nome: str
    idade: Optional[int] = None
    telefone: Optional[str] = None
    ig_semanas: Optional[int] = None
    ig_dias: Optional[int] = None
    risco: Optional[str] = None
    trimestre: Optional[int] = None
    observacoes: Optional[str] = None
    questionario: Optional[Dict[str, Any]] = None


def _serialize_paciente(p):
    questionario = {}
    if p.questionario_json:
        try:
            questionario = json.loads(p.questionario_json)
        except json.JSONDecodeError:
            questionario = {"raw": p.questionario_json}

    return {
        "id": p.id,
        "nome": p.nome,
        "idade": p.idade,
        "telefone": p.telefone,
        "ig_semanas": p.ig_semanas,
        "ig_dias": p.ig_dias,
        "risco": p.risco,
        "trimestre": p.trimestre,
        "data_cadastro": str(p.data_cadastro) if p.data_cadastro else None,
        "observacoes": p.observacoes,
        "questionario": questionario,
    }

@router.get("/", response_model=List[dict])
def listar_pacientes(db: Session = Depends(get_db)):
    service = PacienteService(db)
    pacientes = service.listar_ativas()
    return [_serialize_paciente(p) for p in pacientes]


@router.get("/{paciente_id}", response_model=dict)
def buscar_paciente(paciente_id: int, db: Session = Depends(get_db)):
    service = PacienteService(db)
    paciente = service.buscar_por_id(paciente_id)
    if not paciente:
        raise HTTPException(status_code=404, detail="Paciente não encontrada")
    return _serialize_paciente(paciente)

@router.post("/", response_model=dict)
def criar_paciente(paciente: PacienteCreate, db: Session = Depends(get_db)):
    service = PacienteService(db)
    # Convert Pydantic model to dict, filtering only known fields
    data = paciente.dict(exclude_unset=True)
    try:
        novo = service.criar(data)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
    return {"id": novo.id, "nome": novo.nome}

