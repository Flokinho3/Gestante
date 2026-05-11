import db from '../core/database.js';
import { createUnidadeSaude } from '../models/unidade_saude.js';

export class UnidadeSaudeRepository {
  listar() {
    const rows = db.prepare('SELECT * FROM unidades_saude ORDER BY nome ASC').all();
    return rows.map(createUnidadeSaude);
  }

  buscarPorId(id) {
    const row = db.prepare('SELECT * FROM unidades_saude WHERE id = ?').get(id);
    return createUnidadeSaude(row);
  }

  criar(data) {
    const { nome, tipo, endereco, telefone, email, responsavel } = data;
    const data_cadastro = new Date().toISOString();
    
    const info = db.prepare(`
      INSERT INTO unidades_saude (nome, tipo, endereco, telefone, email, responsavel, data_cadastro)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(nome, tipo, endereco, telefone, email, responsavel, data_cadastro);
    
    return { id: info.lastInsertRowid, ...data, data_cadastro };
  }
}
