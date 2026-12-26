import { Router, Response } from 'express';
import { AuthRequest, requireAuth } from '../middleware/auth';
import { analyzeQuery, AnalyzerError } from '../services/queryAnalyzer';

export const analyzeRouter = Router();

analyzeRouter.use(requireAuth);

analyzeRouter.post('/', async (req: AuthRequest, res: Response) => {
  const { connectionId, sql } = req.body as { connectionId?: string; sql?: string };

  if (!connectionId || !sql) {
    res.status(400).json({ error: 'connectionId and sql are required' });
    return;
  }

  try {
    const result = await analyzeQuery(req.user!.userId, connectionId, sql);
    res.json(result);
  } catch (err) {
    if (err instanceof AnalyzerError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    res.status(500).json({ error: 'Unexpected error analyzing query' });
  }
});
