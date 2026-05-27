import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';

const router = Router();

const heartbeatSchema = z.object({
  server_name: z.string().min(1).max(80),
  ip_address: z.string().min(3).max(128),
  port: z.coerce.number().int().min(1).max(65535),
  current_players: z.coerce.number().int().min(0),
  max_players: z.coerce.number().int().min(1).max(4096),
  description: z.string().max(500).default(''),
  assets_url: z.string().url()
});

router.get('/', async (_req, res, next) => {
  try {
    const servers = await prisma.server.findMany({
      where: { status: 'Online' },
      orderBy: [{ current_players: 'desc' }, { server_name: 'asc' }]
    });
    return res.json({ servers });
  } catch (error) {
    return next(error);
  }
});

router.post('/heartbeat', async (req, res, next) => {
  try {
    const input = heartbeatSchema.parse(req.body);
    const server = await prisma.server.upsert({
      where: { ip_address_port: { ip_address: input.ip_address, port: input.port } },
      update: {
        ...input,
        status: 'Online',
        last_heartbeat: new Date()
      },
      create: {
        ...input,
        status: 'Online',
        last_heartbeat: new Date()
      }
    });

    return res.json({ server });
  } catch (error) {
    return next(error);
  }
});

export const serversRouter = router;
