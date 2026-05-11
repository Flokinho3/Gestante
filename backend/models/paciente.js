export const PACIENTE_SCHEMA = `
  CREATE TABLE IF NOT EXISTS pacientes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    idade INTEGER,
    telefone TEXT,
    ig_semanas INTEGER,
    ig_dias INTEGER,
    risco TEXT DEFAULT 'baixo',
    trimestre INTEGER,
    ativa INTEGER DEFAULT 1,
    data_cadastro TEXT,
    observacoes TEXT,
    questionario_json TEXT
  )
`;

export function createPaciente(row) {
  if (!row) return null;
  return {
    id: row.id,
    nome: row.nome,
    idade: row.idade,
    telefone: row.telefone,
    ig_semanas: row.ig_semanas,
    ig_dias: row.ig_dias,
    risco: row.risco,
    trimestre: row.trimestre,
    ativa: Boolean(row.ativa),
    data_cadastro: row.data_cadastro,
    observacoes: row.observacoes,
    questionario_json: row.questionario_json,
  };
}
