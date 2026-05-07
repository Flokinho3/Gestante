from sqlalchemy.orm import Session

from backend.models.paciente import Paciente


class PacienteRepository:
    def __init__(self, db: Session):
        self.db = db

    def listar_ativas(self):
        return self.db.query(Paciente).filter(Paciente.ativa == True).all()

    def buscar_por_id(self, paciente_id: int):
        return self.db.query(Paciente).filter(Paciente.id == paciente_id).first()

    def salvar(self, paciente: Paciente) -> Paciente:
        self.db.add(paciente)
        self.db.commit()
        self.db.refresh(paciente)
        return paciente

    def atualizar(self, paciente_id: int, data: dict) -> Paciente | None:
        paciente = self.buscar_por_id(paciente_id)
        if not paciente:
            return None
        for key, value in data.items():
            setattr(paciente, key, value)
        self.db.commit()
        self.db.refresh(paciente)
        return paciente
