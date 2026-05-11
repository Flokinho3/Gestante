import { UnidadeSaudeRepository } from '../repositories/unidade_saude_repository.js';

export class UnidadeSaudeService {
  constructor() {
    this.repository = new UnidadeSaudeRepository();
  }

  listar() {
    return this.repository.listar();
  }

  buscarPorId(id) {
    return this.repository.buscarPorId(id);
  }

  criar(data) {
    if (!data.nome) {
      throw new Error('O nome da unidade de saúde é obrigatório');
    }
    return this.repository.criar(data);
  }
}
