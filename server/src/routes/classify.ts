import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { classify } from '../classify/classifier.js';

export const classifyRouter = Router();

classifyRouter.use(requireAuth);

const schema = z.object({ text: z.string().min(1).max(10000) });

classifyRouter.post('/', (req, res, next) => {
  try {
    const { text } = schema.parse(req.body);
    res.json(classify(text));
  } catch (err) {
    next(err);
  }
});
