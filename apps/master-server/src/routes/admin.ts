import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { Roles, ServerStatuses, type Role } from '../types/domain.js';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { HttpError } from '../lib/errors.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireAdmin);

const userUpdateSchema = z.object({
  username: z.string().trim().min(3).max(32).regex(/^[a-zA-Z0-9_\-]+$/).optional(),
  password: z.string().min(8).max(128).optional(),
  role: z.enum(Roles).optional()
});

const serverSchema = z.object({
  server_name: z.string().min(1).max(80),
  ip_address: z.string().min(3).max(128),
  port: z.coerce.number().int().min(1).max(65535),
  status: z.enum(ServerStatuses).default('Offline'),
  current_players: z.coerce.number().int().min(0).default(0),
  max_players: z.coerce.number().int().min(1).max(4096),
  description: z.string().max(500).default(''),
  assets_url: z.string().url()
});

const serverUpdateSchema = serverSchema.partial();

router.get('/users', async (req, res, next) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const users = await prisma.user.findMany({
      where: search ? { username: { contains: search } } : undefined,
      select: { id: true, username: true, role: true, created_at: true },
      orderBy: { created_at: 'desc' }
    });
    return res.json({ users });
  } catch (error) {
    return next(error);
  }
});

router.put('/users/:id', async (req, res, next) => {
  try {
    const input = userUpdateSchema.parse(req.body);
    const data: { username?: string; role?: Role; password_hash?: string } = {};
    if (input.username) data.username = input.username;
    if (input.role) data.role = input.role;
    if (input.password) data.password_hash = await bcrypt.hash(input.password, 12);

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data,
      select: { id: true, username: true, role: true, created_at: true }
    });
    return res.json({ user });
  } catch (error) {
    return next(error);
  }
});

router.delete('/users/:id', async (req, res, next) => {
  try {
    if (req.user?.id === req.params.id) {
      throw new HttpError(400, 'Admins cannot delete their own active account');
    }
    await prisma.user.delete({ where: { id: req.params.id } });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

router.get('/servers', async (_req, res, next) => {
  try {
    const servers = await prisma.server.findMany({ orderBy: { updated_at: 'desc' } });
    return res.json({ servers });
  } catch (error) {
    return next(error);
  }
});

router.post('/servers', async (req, res, next) => {
  try {
    const input = serverSchema.parse(req.body);
    const server = await prisma.server.create({ data: input });
    return res.status(201).json({ server });
  } catch (error) {
    return next(error);
  }
});

router.put('/servers/:id', async (req, res, next) => {
  try {
    const input = serverUpdateSchema.parse(req.body);
    const server = await prisma.server.update({ where: { id: req.params.id }, data: input });
    return res.json({ server });
  } catch (error) {
    return next(error);
  }
});

router.delete('/servers/:id', async (req, res, next) => {
  try {
    await prisma.server.delete({ where: { id: req.params.id } });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

export const adminRouter = router;
