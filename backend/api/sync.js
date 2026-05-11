import { Router } from 'express';
import { SyncEngine } from '../sync/engine.js';

const router = Router();

router.post('/pull', (req, res) => {
  const engine = new SyncEngine();
  res.json(engine.pull());
});

router.post('/push', (req, res) => {
  const engine = new SyncEngine();
  res.json(engine.push(req.body));
});

router.get('/status', (req, res) => {
  const engine = new SyncEngine();
  res.json(engine.status());
});

export default router;
