import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import type { Role } from '../types/domain.js';
import { prisma } from '../lib/prisma.js';
import { HttpError } from '../lib/errors.js';
import { signAuthToken } from '../services/tokenService.js';

const router = Router();
const credentialsSchema = z.object({
  username: z.string().trim().min(3).max(32).regex(/^[a-zA-Z0-9_\-]+$/, 'Username may contain letters, numbers, underscores, and hyphens'),
  password: z.string().min(8).max(128)
});

function publicUser(user: { id: string; username: string; role: string; created_at: Date }) {
  return { id: user.id, username: user.username, role: user.role as Role, created_at: user.created_at };
}

router.post('/register', async (req, res, next) => {
  try {
    const input = credentialsSchema.parse(req.body);
    const existingUsers = await prisma.user.count();
    const password_hash = await bcrypt.hash(input.password, 12);
    const user = await prisma.user.create({
      data: {
        username: input.username,
        password_hash,
        role: existingUsers === 0 ? 'Admin' : 'User'
      }
    });

    return res.status(201).json({ user: publicUser(user), token: signAuthToken(user) });
  } catch (error) {
    return next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const input = credentialsSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { username: input.username } });

    if (!user || !(await bcrypt.compare(input.password, user.password_hash))) {
      throw new HttpError(401, 'Invalid username or password');
    }

    return res.json({ user: publicUser(user), token: signAuthToken(user) });
  } catch (error) {
    return next(error);
  }
});

export const authRouter = router;
