import { Router } from 'express';
import { UnidadeSaudeService } from '../services/unidade_saude_service.js';

const router = Router();

router.get('/', (req, res) => {
  const service = new UnidadeSaudeService();
  const unidades = service.listar();
  res.json(unidades);
});

router.get('/:id', (req, res) => {
  const service = new UnidadeSaudeService();
  const unidade = service.buscarPorId(Number(req.params.id));
  if (!unidade) {
    return res.status(404).json({ detail: 'Unidade de saúde não encontrada' });
  }
  res.json(unidade);
});

router.post('/', (req, res) => {
  const service = new UnidadeSaudeService();
  const data = req.body;
  try {
    const novo = service.criar(data);
    res.status(201).json(novo);
  } catch (e) {
    res.status(400).json({ detail: e.message });
  }
});

export default router;
