import { Router } from 'express';
import { PacienteService } from '../services/paciente_service.js';

const router = Router();

function serializePaciente(p) {
  let questionario = {};
  if (p.questionario_json) {
    try {
      questionario = JSON.parse(p.questionario_json);
    } catch {
      questionario = { raw: p.questionario_json };
    }
  }

  return {
    id: p.id,
    nome: p.nome,
    idade: p.idade,
    telefone: p.telefone,
    ig_semanas: p.ig_semanas,
    ig_dias: p.ig_dias,
    risco: p.risco,
    trimestre: p.trimestre,
    data_cadastro: p.data_cadastro ? String(p.data_cadastro) : null,
    observacoes: p.observacoes,
    questionario: questionario,
  };
}

router.get('/', (req, res) => {
  const service = new PacienteService();
  const unidade = req.query.unidade;
  const pacientes = service.listarAtivas(unidade);
  res.json(pacientes.map(serializePaciente));
});

router.get('/:pacienteId', (req, res) => {
  const service = new PacienteService();
  const paciente = service.buscarPorId(Number(req.params.pacienteId));
  if (!paciente) {
    return res.status(404).json({ detail: 'Paciente não encontrada' });
  }
  res.json(serializePaciente(paciente));
});

router.post('/', (req, res) => {
  const service = new PacienteService();
  const data = req.body;
  try {
    const novo = service.criar(data);
    res.status(201).json({ id: novo.id, nome: novo.nome });
  } catch (e) {
    res.status(400).json({ detail: e.message });
  }
});

export default router;
