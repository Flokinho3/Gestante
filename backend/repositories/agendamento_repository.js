import db from '../core/database.js';
import { createAgendamento } from '../models/agendamento.js';

export class AgendamentoRepository {
  listarTodos() {
    const rows = db.prepare(`
      SELECT a.*, p.nome as paciente_nome, p.idade as paciente_idade,
             p.telefone as paciente_telefone, p.risco as paciente_risco,
             p.ig_semanas, p.ig_dias, p.trimestre
      FROM agendamentos a
      JOIN pacientes p ON a.paciente_id = p.id
      ORDER BY a.data_hora ASC
    `).all();
    return rows.map(r => ({
      ...createAgendamento(r),
      paciente: {
        nome: r.paciente_nome,
        idade: r.paciente_idade,
        telefone: r.paciente_telefone,
        risco: r.paciente_risco,
        ig_semanas: r.ig_semanas,
        ig_dias: r.ig_dias,
        trimestre: r.trimestre,
      }
    }));
  }

  listarPorMes(ano, mes) {
    const inicio = `${ano}-${String(mes).padStart(2, '0')}-01`;
    const fim = mes === 12 ? `${ano + 1}-01-01` : `${ano}-${String(mes + 1).padStart(2, '0')}-01`;
    const rows = db.prepare(`
      SELECT a.*, p.nome as paciente_nome, p.idade as paciente_idade,
             p.telefone as paciente_telefone, p.risco as paciente_risco,
             p.ig_semanas, p.ig_dias, p.trimestre
      FROM agendamentos a
      JOIN pacientes p ON a.paciente_id = p.id
      WHERE a.data_hora >= ? AND a.data_hora < ?
      ORDER BY a.data_hora ASC
    `).all(inicio, fim);
    return rows.map(r => ({
      ...createAgendamento(r),
      paciente: {
        nome: r.paciente_nome,
        idade: r.paciente_idade,
        telefone: r.paciente_telefone,
        risco: r.paciente_risco,
        ig_semanas: r.ig_semanas,
        ig_dias: r.ig_dias,
        trimestre: r.trimestre,
      }
    }));
  }

  buscarPorId(id) {
    const row = db.prepare(`
      SELECT a.*, p.nome as paciente_nome, p.idade as paciente_idade,
             p.telefone as paciente_telefone, p.risco as paciente_risco,
             p.ig_semanas, p.ig_dias, p.trimestre
      FROM agendamentos a
      JOIN pacientes p ON a.paciente_id = p.id
      WHERE a.id = ?
    `).get(id);
    if (!row) return null;
    return {
      ...createAgendamento(row),
      paciente: {
        nome: row.paciente_nome,
        idade: row.paciente_idade,
        telefone: row.paciente_telefone,
        risco: row.paciente_risco,
        ig_semanas: row.ig_semanas,
        ig_dias: row.ig_dias,
        trimestre: row.trimestre,
      }
    };
  }

  buscarPorData(data) {
    const rows = db.prepare(`
      SELECT a.*, p.nome as paciente_nome, p.idade as paciente_idade,
             p.telefone as paciente_telefone, p.risco as paciente_risco,
             p.ig_semanas, p.ig_dias, p.trimestre
      FROM agendamentos a
      JOIN pacientes p ON a.paciente_id = p.id
      WHERE date(a.data_hora) = date(?)
      ORDER BY a.data_hora ASC
    `).all(data);
    return rows.map(r => ({
      ...createAgendamento(r),
      paciente: {
        nome: r.paciente_nome,
        idade: r.paciente_idade,
        telefone: r.paciente_telefone,
        risco: r.paciente_risco,
        ig_semanas: r.ig_semanas,
        ig_dias: r.ig_dias,
        trimestre: r.trimestre,
      }
    }));
  }

  criar(agendamento) {
    const data = {
      paciente_id: agendamento.paciente_id,
      data_hora: agendamento.data_hora,
      descricao: agendamento.descricao ?? null,
      status: agendamento.status ?? 'pendente',
    };
    const stmt = db.prepare(`
      INSERT INTO agendamentos (paciente_id, data_hora, descricao, status)
      VALUES (@paciente_id, @data_hora, @descricao, @status)
    `);
    const info = stmt.run(data);
    return this.buscarPorId(info.lastInsertRowid);
  }

  atualizar(id, data) {
    const agendamento = this.buscarPorId(id);
    if (!agendamento) return null;

    const fields = Object.keys(data).filter(k => k !== 'id');
    if (fields.length === 0) return agendamento;

    const setClause = fields.map(f => `${f} = @${f}`).join(', ');
    const updateData = {};
    fields.forEach(f => updateData[f] = data[f]);
    updateData.id = id;

    db.prepare(`UPDATE agendamentos SET ${setClause} WHERE id = @id`).run(updateData);
    return this.buscarPorId(id);
  }

  deletar(id) {
    const result = db.prepare('DELETE FROM agendamentos WHERE id = ?').run(id);
    return result.changes > 0;
  }

  listarAgendamentosDoQuestionario(ano, mes) {
    const inicio = `${ano}-${String(mes).padStart(2, '0')}-01`;
    const fim = mes === 12 ? `${ano + 1}-01-01` : `${ano}-${String(mes + 1).padStart(2, '0')}-01`;

    const rows = db.prepare(`
      SELECT id, nome, idade, telefone, risco, ig_semanas, ig_dias, trimestre, questionario_json
      FROM pacientes
      WHERE ativa = 1 AND questionario_json IS NOT NULL
    `).all();

    const agendamentos = [];
    let virtualId = -1;

    for (const row of rows) {
      try {
        const questionario = JSON.parse(row.questionario_json || '{}');
        if (questionario.agendar_avaliacao === true || questionario.agendar_avaliacao === 'true') {
          const dataAvaliacao = questionario.proxima_avaliacao;
          const horaAvaliacao = questionario.proxima_avaliacao_hora || '08:00';

          if (dataAvaliacao) {
            const dataHora = `${dataAvaliacao}T${horaAvaliacao}:00`;
            if (dataHora >= inicio && dataHora < fim) {
              agendamentos.push({
                id: virtualId--,
                paciente_id: row.id,
                data_hora: dataHora,
                descricao: 'Proxima Avaliacao (cadastrada no questionario)',
                status: 'pendente',
                paciente: {
                  nome: row.nome,
                  idade: row.idade,
                  telefone: row.telefone,
                  risco: row.risco,
                  ig_semanas: row.ig_semanas,
                  ig_dias: row.ig_dias,
                  trimestre: row.trimestre,
                }
              });
            }
          }
        }
      } catch (e) {
        // Ignora JSON inválido
      }
    }

    return agendamentos;
  }

  buscarAgendamentosDoQuestionarioPorData(data) {
    const rows = db.prepare(`
      SELECT id, nome, idade, telefone, risco, ig_semanas, ig_dias, trimestre, questionario_json
      FROM pacientes
      WHERE ativa = 1 AND questionario_json IS NOT NULL
    `).all();

    const agendamentos = [];
    let virtualId = -1;

    for (const row of rows) {
      try {
        const questionario = JSON.parse(row.questionario_json || '{}');
        if (questionario.agendar_avaliacao === true || questionario.agendar_avaliacao === 'true') {
          const dataAvaliacao = questionario.proxima_avaliacao;
          const horaAvaliacao = questionario.proxima_avaliacao_hora || '08:00';

          if (dataAvaliacao === data) {
            agendamentos.push({
              id: virtualId--,
              paciente_id: row.id,
              data_hora: `${dataAvaliacao}T${horaAvaliacao}:00`,
              descricao: 'Proxima Avaliacao (cadastrada no questionario)',
              status: 'pendente',
              paciente: {
                nome: row.nome,
                idade: row.idade,
                telefone: row.telefone,
                risco: row.risco,
                ig_semanas: row.ig_semanas,
                ig_dias: row.ig_dias,
                trimestre: row.trimestre,
              }
            });
          }
        }
      } catch (e) {
        // Ignora JSON inválido
      }
    }

    return agendamentos;
  }
}
