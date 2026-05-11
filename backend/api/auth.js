import { Router } from 'express';
import { AuthService } from '../services/auth_service.js';

const router = Router();

router.post('/login', (req, res) => {
  const { username, password } = req.body;
  const user = AuthService.authenticate(username, password);
  if (!user) {
    return res.status(401).json({ detail: 'Credenciais inválidas' });
  }
  const token = AuthService.createAccessToken({ sub: user.username });
  res.json({ access_token: token, token_type: 'bearer' });
});

router.post('/register', (req, res) => {
  const { username, password } = req.body;
  const user = AuthService.register(username, password);
  res.json({ message: 'Usuário criado', username: user.username });
});

export default router;
