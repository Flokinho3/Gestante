import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { existsSync } from 'fs';

import express from 'express';
import cors from 'cors';

import { settings } from './core/config.js';
import db from './core/database.js';
import { PACIENTE_SCHEMA } from './models/paciente.js';
import { USUARIO_SCHEMA } from './models/usuario.js';
import { UNIDADE_SAUDE_SCHEMA } from './models/unidade_saude.js';
import { AGENDAMENTO_SCHEMA } from './models/agendamento.js';

import authRouter from './api/auth.js';
import syncRouter from './api/sync.js';
import pacientesRouter from './api/pacientes.js';
import unidadesSaudeRouter from './api/unidades_saude.js';
import agendamentosRouter from './api/agendamentos.js';

db.exec(PACIENTE_SCHEMA);
db.exec(USUARIO_SCHEMA);
db.exec(UNIDADE_SAUDE_SCHEMA);
db.exec(AGENDAMENTO_SCHEMA);

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const FRONTEND_DIR_CANDIDATES = [
  resolve(__dirname, '..', 'build', 'frontend'),
  resolve(__dirname, '..', 'frontend'),
];

const FRONTEND_DIR = FRONTEND_DIR_CANDIDATES.find((dir) => existsSync(dir));

const app = express();
const PORT = process.env.PORT || 8000;

app.use(cors({ origin: '*', credentials: true }));
app.use(express.json());

app.use('/api/auth', authRouter);
app.use('/api/sync', syncRouter);
app.use('/api/pacientes', pacientesRouter);
app.use('/api/unidades-saude', unidadesSaudeRouter);
app.use('/api/agendamentos', agendamentosRouter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

if (FRONTEND_DIR) {
  app.use(express.static(FRONTEND_DIR));

  const fallback = (req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
      return res.sendFile(resolve(FRONTEND_DIR, 'index.html'));
    }
    next();
  };
  app.use(fallback);
}

app.listen(PORT, () => {
  console.log(`GestanteSaúde API rodando em http://localhost:${PORT}`);
});
