import db from '../core/database.js';
import { createPaciente } from '../models/paciente.js';

export class PacienteRepository {
  listarAtivas(unidade = null) {
    if (unidade) {
      const rows = db.prepare('SELECT * FROM pacientes WHERE ativa = 1 AND observacoes = ?').all(unidade);
      return rows.map(createPaciente);
    }
    const rows = db.prepare('SELECT * FROM pacientes WHERE ativa = 1').all();
    return rows.map(createPaciente);
  }

  buscarPorId(pacienteId) {
    const row = db.prepare('SELECT * FROM pacientes WHERE id = ?').get(pacienteId);
    return createPaciente(row);
  }

  salvar(paciente) {
    const data = {
      nome: paciente.nome,
      idade: paciente.idade ?? null,
      telefone: paciente.telefone ?? null,
      ig_semanas: paciente.ig_semanas ?? null,
      ig_dias: paciente.ig_dias ?? null,
      risco: paciente.risco ?? 'baixo',
      trimestre: paciente.trimestre ?? null,
      ativa: paciente.ativa !== undefined ? (paciente.ativa ? 1 : 0) : 1,
      data_cadastro: paciente.data_cadastro ?? new Date().toISOString().split('T')[0],
      observacoes: paciente.observacoes ?? null,
      questionario_json: paciente.questionario_json ?? null,
    };
    const stmt = db.prepare(`
      INSERT INTO pacientes (nome, idade, telefone, ig_semanas, ig_dias, risco, trimestre, ativa, data_cadastro, observacoes, questionario_json)
      VALUES (@nome, @idade, @telefone, @ig_semanas, @ig_dias, @risco, @trimestre, @ativa, @data_cadastro, @observacoes, @questionario_json)
    `);
    const info = stmt.run(data);
    return this.buscarPorId(info.lastInsertRowid);
  }

  atualizar(pacienteId, data) {
    const paciente = this.buscarPorId(pacienteId);
    if (!paciente) return null;

    const fields = Object.keys(data).filter(k => k !== 'id');
    if (fields.length === 0) return paciente;

    const setClause = fields.map(f => `${f} = ?`).join(', ');
    const values = fields.map(f => data[f]);

    db.prepare(`UPDATE pacientes SET ${setClause} WHERE id = ?`).run(...values, pacienteId);
    return this.buscarPorId(pacienteId);
  }
}
