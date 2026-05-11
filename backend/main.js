import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { existsSync } from 'fs';

import express from 'express';
import cors from 'cors';

import { settings } from './core/config.js';
import db from './core/database.js';
import { PACIENTE_SCHEMA } from './models/paciente.js';
import { USUARIO_SCHEMA } from './models/usuario.js';

import authRouter from './api/auth.js';
import syncRouter from './api/sync.js';
import pacientesRouter from './api/pacientes.js';

db.exec(PACIENTE_SCHEMA);
db.exec(USUARIO_SCHEMA);

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const FRONTEND_DIR = resolve(__dirname, '..', 'frontend');

const app = express();
const PORT = process.env.PORT || 8000;

app.use(cors({ origin: '*', credentials: true }));
app.use(express.json());

app.use('/api/auth', authRouter);
app.use('/api/sync', syncRouter);
app.use('/api/pacientes', pacientesRouter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

if (existsSync(FRONTEND_DIR)) {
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
