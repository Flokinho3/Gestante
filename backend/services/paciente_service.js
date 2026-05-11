import { PacienteRepository } from '../repositories/paciente_repository.js';

export class PacienteService {
  constructor() {
    this.repo = new PacienteRepository();
  }

  listarAtivas(unidade = null) {
    return this.repo.listarAtivas(unidade);
  }

  buscarPorId(pacienteId) {
    return this.repo.buscarPorId(pacienteId);
  }

  criar(data) {
    const questionario = data.questionario;
    delete data.questionario;
    if (questionario !== undefined && questionario !== null) {
      data.questionario_json = JSON.stringify(questionario);
    }
    return this.repo.salvar(data);
  }

  atualizar(pacienteId, data) {
    return this.repo.atualizar(pacienteId, data);
  }
}
