import json

from sqlalchemy.orm import Session

from backend.models.paciente import Paciente
from backend.repositories.paciente_repository import PacienteRepository


class PacienteService:
    def __init__(self, db: Session):
        self.repo = PacienteRepository(db)

    def listar_ativas(self):
        return self.repo.listar_ativas()

    def buscar_por_id(self, paciente_id: int):
        return self.repo.buscar_por_id(paciente_id)

    def criar(self, data: dict):
        questionario = data.pop("questionario", None)
        if questionario is not None:
            data["questionario_json"] = json.dumps(questionario, ensure_ascii=False)
        paciente = Paciente(**data)
        return self.repo.salvar(paciente)

    def atualizar(self, paciente_id: int, data: dict):
        return self.repo.atualizar(paciente_id, data)
