import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../lib/errors.js';
import { verifyAuthToken } from '../services/tokenService.js';

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.header('authorization');
  const token = header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : undefined;

  if (!token) {
    return next(new HttpError(401, 'Missing bearer token'));
  }

  try {
    const payload = verifyAuthToken(token);
    req.user = { id: payload.sub, username: payload.username, role: payload.role };
    return next();
  } catch {
    return next(new HttpError(401, 'Invalid or expired token'));
  }
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (req.user?.role !== 'Admin') {
    return next(new HttpError(403, 'Admin role required'));
  }
  return next();
}
