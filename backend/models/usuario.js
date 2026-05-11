export const USUARIO_SCHEMA = `
  CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    nome_completo TEXT,
    ativo INTEGER DEFAULT 1
  )
`;

export function createUsuario(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    password_hash: row.password_hash,
    nome_completo: row.nome_completo,
    ativo: Boolean(row.ativo),
  };
}
