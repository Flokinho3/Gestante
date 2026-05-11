import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../core/database.js';
import { settings } from '../core/config.js';
import { createUsuario } from '../models/usuario.js';

export class AuthService {
  static authenticate(username, password) {
    const row = db.prepare('SELECT * FROM usuarios WHERE username = ?').get(username);
    if (!row) return null;
    const user = createUsuario(row);
    if (!bcrypt.compareSync(password, user.password_hash)) return null;
    return user;
  }

  static register(username, password) {
    const hashed = bcrypt.hashSync(password, 10);
    const info = db.prepare('INSERT INTO usuarios (username, password_hash) VALUES (?, ?)').run(username, hashed);
    const row = db.prepare('SELECT * FROM usuarios WHERE id = ?').get(info.lastInsertRowid);
    return createUsuario(row);
  }

  static createAccessToken(data) {
    const toEncode = { ...data };
    toEncode.exp = Math.floor(Date.now() / 1000) + settings.accessTokenExpireMinutes * 60;
    return jwt.sign(toEncode, settings.secretKey, { algorithm: settings.algorithm });
  }
}
