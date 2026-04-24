import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { getCharacterByUserId } from '../lib/queries.js';

const updateSchema = z.object({
  name: z.string().min(2).max(40).optional(),
  monthlyIncome: z.number().int().min(0).optional(),
  netWorth: z.number().int().min(0).optional(),
  debt: z.number().int().min(0).optional(),
  creditScore: z.number().int().min(300).max(850).optional(),
  emergencyFund: z.number().int().min(0).optional(),
  investments: z.number().int().min(0).optional(),
  financialLiteracy: z.number().int().min(0).max(100).optional(),
  savingRate: z.number().int().min(0).max(100).optional(),
  spendingDiscipline: z.number().int().min(0).max(100).optional(),
  investmentKnowledge: z.number().int().min(0).max(100).optional()
});

export const characterRouter = Router();

characterRouter.use(requireAuth);

characterRouter.get('/', async (request: AuthenticatedRequest, response) => {
  const character = await getCharacterByUserId(request.user!.userId);
  if (!character) {
    response.status(404).json({ message: 'Character not found.' });
    return;
  }

  response.json({ character });
});

characterRouter.post('/update', async (request: AuthenticatedRequest, response) => {
  const parsed = updateSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ message: 'Invalid character payload.', issues: parsed.error.flatten() });
    return;
  }

  const character = await getCharacterByUserId(request.user!.userId);
  if (!character) {
    response.status(404).json({ message: 'Character not found.' });
    return;
  }

  const updates: string[] = [];
  const values: unknown[] = [];

  for (const [key, value] of Object.entries(parsed.data)) {
    if (value === undefined) {
      continue;
    }

    const columnMap: Record<string, string> = {
      name: 'name',
      monthlyIncome: 'monthly_income',
      netWorth: 'net_worth',
      debt: 'debt',
      creditScore: 'credit_score',
      emergencyFund: 'emergency_fund',
      investments: 'investments',
      financialLiteracy: 'financial_literacy',
      savingRate: 'saving_rate',
      spendingDiscipline: 'spending_discipline',
      investmentKnowledge: 'investment_knowledge'
    };

    updates.push(`${columnMap[key]} = $${updates.length + 1}`);
    values.push(value);
  }

  if (updates.length === 0) {
    response.json({ character });
    return;
  }

  values.push(request.user!.userId);
  const [updated] = await query(
    `UPDATE characters SET ${updates.join(', ')}, updated_at = NOW() WHERE user_id = $${values.length} RETURNING *`,
    values
  );

  response.json({ character: updated });
});
