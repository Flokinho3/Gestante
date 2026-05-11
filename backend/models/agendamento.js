export const AGENDAMENTO_SCHEMA = `
  CREATE TABLE IF NOT EXISTS agendamentos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    paciente_id INTEGER NOT NULL,
    data_hora TEXT NOT NULL,
    descricao TEXT,
    status TEXT DEFAULT 'pendente',
    FOREIGN KEY (paciente_id) REFERENCES pacientes (id)
  )
`;

export function createAgendamento(row) {
  if (!row) return null;
  return {
    id: row.id,
    paciente_id: row.paciente_id,
    data_hora: row.data_hora,
    descricao: row.descricao,
    status: row.status,
  };
}
