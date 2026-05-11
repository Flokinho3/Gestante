import { Router } from 'express';
import { AgendamentoService } from '../services/agendamento_service.js';

const router = Router();

router.get('/', (req, res) => {
  const service = new AgendamentoService();
  const { ano, mes, data } = req.query;

  try {
    let agendamentos;
    if (ano && mes) {
      agendamentos = service.listarPorMes(parseInt(ano), parseInt(mes));
    } else if (data) {
      agendamentos = service.buscarPorData(data);
    } else {
      agendamentos = service.listarTodos();
    }
    res.json(agendamentos);
  } catch (e) {
    res.status(400).json({ detail: e.message });
  }
});

router.get('/:id', (req, res) => {
  const service = new AgendamentoService();
  const agendamento = service.buscarPorId(Number(req.params.id));
  if (!agendamento) {
    return res.status(404).json({ detail: 'Agendamento não encontrado' });
  }
  res.json(agendamento);
});

router.post('/', (req, res) => {
  const service = new AgendamentoService();
  const data = req.body;
  try {
    const novo = service.criar(data);
    res.status(201).json(novo);
  } catch (e) {
    res.status(400).json({ detail: e.message });
  }
});

router.patch('/:id', (req, res) => {
  const service = new AgendamentoService();
  const id = Number(req.params.id);
  const data = req.body;
  try {
    const atualizado = service.atualizar(id, data);
    res.json(atualizado);
  } catch (e) {
    res.status(400).json({ detail: e.message });
  }
});

router.delete('/:id', (req, res) => {
  const service = new AgendamentoService();
  const id = Number(req.params.id);
  try {
    const deletado = service.deletar(id);
    if (deletado) {
      res.json({ message: 'Agendamento deletado com sucesso' });
    } else {
      res.status(404).json({ detail: 'Agendamento não encontrado' });
    }
  } catch (e) {
    res.status(400).json({ detail: e.message });
  }
});

export default router;
