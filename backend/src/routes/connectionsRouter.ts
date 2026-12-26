import { Router , Response} from "express";
import { AuthRequest , requireAuth } from "../middleware/auth";
import { prisma } from "../lib/prisma";
import { encrypt , decrypt } from "../lib/crypto";
import  pg  from 'pg';

export const router = Router();

router.use(requireAuth);

const publicConnectionSelect = {
  id: true,
  name: true,
  host: true,
  port: true,
  database: true,
  username: true,
  ssl: true,
  createdAt: true,
  updatedAt: true,
};

router.get('/', async(req : AuthRequest, res : Response)=>{
    const conn = await  prisma.dbConnection.findMany({
        where : { userId : req.user!.userId},
        select: publicConnectionSelect,
        orderBy : { createdAt : 'desc'},
    });
    res.json({ connections: conn });
});

router.post('/', async (req: AuthRequest, res: Response) => {
  const { name, host, port, database, username, password, ssl } = req.body as {
    name?: string;
    host?: string;
    port?: number;
    database?: string;
    username?: string;
    password?: string;
    ssl?: boolean;
  };

  if (!name || !host || !database || !username || !password) {
    res.status(400).json({ error: 'name, host, database, username, and password are required' });
    return;
  }

  const connection = await prisma.dbConnection.create({
    data: {
      userId: req.user!.userId,
      name: name.trim(),
      host: host.trim(),
      port: Number(port) || 5432,
      database: database.trim(),
      username: username.trim(),
      encryptedPassword: encrypt(password),
      ssl: Boolean(ssl),
    },
    select: publicConnectionSelect,
  });
  res.status(201).json({ connection });
});

router.post('/:id/test', async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id);
  const conn = await prisma.dbConnection.findFirst({
    where: { id, userId: req.user!.userId },
  });

  if (!conn) {
    res.status(404).json({ error: 'Connection not found' });
    return;
  }

  const client = new pg.Client({
    host: conn.host,
    port: conn.port,
    database: conn.database,
    user: conn.username,
    password: decrypt(conn.encryptedPassword),
    ssl: conn.ssl ? { rejectUnauthorized: false } : false,
    connectionTimeoutMillis: 5000,
  });

  try {
    await client.connect();
    await client.query('SELECT 1');
    res.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Connection failed';
    res.status(502).json({ ok: false, error: message });
  } finally {
    await client.end().catch(() => {});
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id);
  const existing = await prisma.dbConnection.findFirst({
    where: { id, userId: req.user!.userId },
  });

  if (!existing) {
    res.status(404).json({ error: 'Connection not found' });
    return;
  }

  await prisma.dbConnection.delete({ where: { id } });
  res.json({ deleted: true });
});

export { router as connectionsRouter };