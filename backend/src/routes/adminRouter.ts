import { Router, Response } from 'express';
import { AuthRequest, requireAdmin, requireAuth } from '../middleware/auth';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireAdmin);

adminRouter.get('/ping', (req: AuthRequest, res: Response) => {
  res.json({ ok: true, admin: req.user?.email });
});