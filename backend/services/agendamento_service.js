import { AgendamentoRepository } from '../repositories/agendamento_repository.js';
import { PacienteRepository } from '../repositories/paciente_repository.js';

export class AgendamentoService {
  constructor() {
    this.repo = new AgendamentoRepository();
    this.pacienteRepo = new PacienteRepository();
  }

  listarTodos() {
    return this.repo.listarTodos();
  }

  listarPorMes(ano, mes) {
    const agendamentosTabela = this.repo.listarPorMes(ano, mes);
    const agendamentosQuestionario = this.repo.listarAgendamentosDoQuestionario(ano, mes);
    return [...agendamentosTabela, ...agendamentosQuestionario].sort((a, b) =>
      new Date(a.data_hora) - new Date(b.data_hora)
    );
  }

  buscarPorId(id) {
    return this.repo.buscarPorId(id);
  }

  buscarPorData(data) {
    const agendamentosTabela = this.repo.buscarPorData(data);
    const agendamentosQuestionario = this.repo.buscarAgendamentosDoQuestionarioPorData(data);
    return [...agendamentosTabela, ...agendamentosQuestionario].sort((a, b) =>
      new Date(a.data_hora) - new Date(b.data_hora)
    );
  }

  criar(data) {
    if (!data.paciente_id) {
      throw new Error('Paciente é obrigatório');
    }
    if (!data.data_hora) {
      throw new Error('Data e hora são obrigatórios');
    }

    const paciente = this.pacienteRepo.buscarPorId(data.paciente_id);
    if (!paciente) {
      throw new Error('Paciente não encontrado');
    }

    return this.repo.criar(data);
  }

  atualizar(id, data) {
    const agendamento = this.repo.buscarPorId(id);
    if (!agendamento) {
      throw new Error('Agendamento não encontrado');
    }
    return this.repo.atualizar(id, data);
  }

  deletar(id) {
    const agendamento = this.repo.buscarPorId(id);
    if (!agendamento) {
      throw new Error('Agendamento não encontrado');
    }
    return this.repo.deletar(id);
  }
}
