import jwt from 'jsonwebtoken';
import type { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env.js';
import type { Role } from '../types/domain.js';

export interface AuthTokenPayload {
  sub: string;
  username: string;
  role: Role;
}

export function signAuthToken(user: { id: string; username: string; role: string }) {
  const options: SignOptions = { subject: user.id, expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'] };
  return jwt.sign({ username: user.username, role: user.role }, env.JWT_SECRET, options);
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET);
  if (typeof decoded === 'string' || !decoded.sub || !decoded.username || !decoded.role) {
    throw new Error('Invalid token payload');
  }

  return {
    sub: decoded.sub,
    username: String(decoded.username),
    role: decoded.role as Role
  };
}
