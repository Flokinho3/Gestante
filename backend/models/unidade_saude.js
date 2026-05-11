export const UNIDADE_SAUDE_SCHEMA = `
  CREATE TABLE IF NOT EXISTS unidades_saude (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    tipo TEXT,
    endereco TEXT,
    telefone TEXT,
    email TEXT,
    responsavel TEXT,
    data_cadastro TEXT
  )
`;

export function createUnidadeSaude(row) {
  if (!row) return null;
  return {
    id: row.id,
    nome: row.nome,
    tipo: row.tipo,
    endereco: row.endereco,
    telefone: row.telefone,
    email: row.email,
    responsavel: row.responsavel,
    data_cadastro: row.data_cadastro,
  };
}
