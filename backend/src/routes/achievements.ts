import { Router } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { getAllAchievements, getCharacterByUserId } from '../lib/queries.js';
import { query } from '../db.js';

export const achievementsRouter = Router();

achievementsRouter.use(requireAuth);

achievementsRouter.get('/', async (request: AuthenticatedRequest, response) => {
  const [achievements, unlocked, character] = await Promise.all([
    getAllAchievements(),
    query<{ achievement_id: string; unlocked_at: string }>('SELECT achievement_id, unlocked_at FROM player_achievements WHERE user_id = $1', [request.user!.userId]),
    getCharacterByUserId(request.user!.userId)
  ]);

  response.json({
    achievements: achievements.map((achievement) => ({
      ...achievement,
      unlocked: unlocked.some((item) => item.achievement_id === achievement.id),
      unlockedAt: unlocked.find((item) => item.achievement_id === achievement.id)?.unlocked_at ?? null
    })),
    stats: character
      ? {
          level: character.level,
          financialLiteracy: character.financial_literacy,
          savingRate: character.saving_rate,
          netWorth: character.net_worth,
          debt: character.debt,
          creditScore: character.credit_score,
          investmentKnowledge: character.investment_knowledge,
          gold: character.gold
        }
      : null
  });
});
