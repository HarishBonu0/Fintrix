import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { applyQuestRewards, buildFeedback, evaluateQuestAnswers, processLevelUps, shouldUnlockAchievement } from '../lib/game.js';
import { getAllAchievements, getAllQuests, getCharacterByUserId, getQuestById } from '../lib/queries.js';
import { buildLearningInsights, recordLearningFromQuest } from '../lib/learning.js';
import { trackEvent } from '../lib/events.js';
import type { AchievementRecord, CharacterRecord } from '../types.js';

const completeSchema = z.object({
  questId: z.string().min(1),
  answers: z.array(z.number().int().min(0)).min(1)
});

const mapCharacter = (character: CharacterRecord): Record<string, unknown> => character;

const getCompletedQuestCount = async (userId: string): Promise<number> => {
  const [result] = await query<{ count: string }>('SELECT COUNT(*)::text AS count FROM player_progress WHERE user_id = $1', [userId]);
  return Number(result?.count ?? 0);
};

const unlockAchievements = async (userId: string, character: CharacterRecord): Promise<AchievementRecord[]> => {
  const achievements = await getAllAchievements();
  const completedQuests = await getCompletedQuestCount(userId);

  const alreadyUnlocked = await query<{ achievement_id: string }>('SELECT achievement_id FROM player_achievements WHERE user_id = $1', [userId]);
  const unlockedSet = new Set(alreadyUnlocked.map((item) => item.achievement_id));
  const newlyUnlocked: AchievementRecord[] = [];

  for (const achievement of achievements) {
    if (unlockedSet.has(achievement.id)) {
      continue;
    }

    if (
      shouldUnlockAchievement(achievement, {
        completedQuests,
        financialLiteracy: character.financial_literacy,
        savingRate: character.saving_rate,
        netWorth: character.net_worth,
        debt: character.debt,
        investmentKnowledge: character.investment_knowledge,
        creditScore: character.credit_score,
        gold: character.gold,
        level: character.level
      })
    ) {
      newlyUnlocked.push(achievement);
      await query('INSERT INTO player_achievements (user_id, achievement_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [userId, achievement.id]);
    }
  }

  return newlyUnlocked;
};

export const questRouter = Router();

questRouter.use(requireAuth);

questRouter.get('/', async (request: AuthenticatedRequest, response) => {
  const [character, quests] = await Promise.all([getCharacterByUserId(request.user!.userId), getAllQuests()]);

  if (!character) {
    response.status(404).json({ message: 'Character not found.' });
    return;
  }

  const completed = await query<{ quest_id: string }>('SELECT quest_id FROM player_progress WHERE user_id = $1', [request.user!.userId]);
  const completedSet = new Set(completed.map((item) => item.quest_id));
  const insights = await buildLearningInsights({
    userId: request.user!.userId,
    availableQuests: quests.filter((quest) => quest.required_level <= character.level)
  });
  const recommendedSet = new Set(insights.recommendedQuestIds);

  response.json({
    quests: quests.map((quest) => ({
      ...quest,
      locked: character.level < quest.required_level,
      completed: completedSet.has(quest.id),
      recommended: recommendedSet.has(quest.id)
    })),
    insights
  });

  await trackEvent({
    userId: request.user!.userId,
    eventType: 'quests.list.viewed',
    requestPath: request.path,
    payload: { totalQuests: quests.length, recommendedCount: insights.recommendedQuestIds.length }
  });
});

questRouter.post('/complete', async (request: AuthenticatedRequest, response) => {
  const parsed = completeSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ message: 'Invalid quest completion payload.', issues: parsed.error.flatten() });
    return;
  }

  const quest = await getQuestById(parsed.data.questId);
  const character = await getCharacterByUserId(request.user!.userId);

  if (!quest || !character) {
    response.status(404).json({ message: 'Quest or character not found.' });
    return;
  }

  if (character.level < quest.required_level) {
    response.status(403).json({ message: 'This quest is locked until a higher level is reached.' });
    return;
  }

  const alreadyCompleted = await query<{ id: string }>('SELECT id FROM player_progress WHERE user_id = $1 AND quest_id = $2', [request.user!.userId, quest.id]);
  if (alreadyCompleted.length > 0) {
    response.status(409).json({ message: 'Quest already completed.' });
    return;
  }

  const { score, correctCount, incorrectIndexes } = evaluateQuestAnswers(quest.questions, parsed.data.answers);
  const rewardOutcome = applyQuestRewards(character, quest, score);
  const leveled = processLevelUps(rewardOutcome.character);

  const [savedCharacter] = await query<CharacterRecord>(
    `UPDATE characters SET
      level = $2,
      experience_points = $3,
      gold = $4,
      monthly_income = $5,
      net_worth = $6,
      debt = $7,
      credit_score = $8,
      emergency_fund = $9,
      investments = $10,
      financial_literacy = $11,
      saving_rate = $12,
      spending_discipline = $13,
      investment_knowledge = $14,
      updated_at = NOW()
     WHERE user_id = $1 RETURNING *`,
    [
      request.user!.userId,
      leveled.character.level,
      leveled.character.experience_points,
      leveled.character.gold,
      leveled.character.monthly_income,
      leveled.character.net_worth,
      leveled.character.debt,
      leveled.character.credit_score,
      leveled.character.emergency_fund,
      leveled.character.investments,
      leveled.character.financial_literacy,
      leveled.character.saving_rate,
      leveled.character.spending_discipline,
      leveled.character.investment_knowledge
    ]
  );

  const [progress] = await query(
    'INSERT INTO player_progress (user_id, quest_id, score, xp_earned, gold_earned) VALUES ($1, $2, $3, $4, $5) RETURNING *',
    [request.user!.userId, quest.id, score, rewardOutcome.xpGain, rewardOutcome.goldGain]
  );

  const newlyUnlocked = await unlockAchievements(request.user!.userId, savedCharacter);
  await recordLearningFromQuest({
    userId: request.user!.userId,
    category: quest.category,
    score
  });
  const allQuests = await getAllQuests();
  const learningInsights = await buildLearningInsights({
    userId: request.user!.userId,
    availableQuests: allQuests.filter((candidate) => candidate.required_level <= savedCharacter.level)
  });
  const feedback = buildFeedback(score, quest.title, incorrectIndexes, quest.questions);

  response.json({
    questId: quest.id,
    score,
    correctAnswers: correctCount,
    totalQuestions: quest.questions.length,
    xpAwarded: rewardOutcome.xpGain,
    goldAwarded: rewardOutcome.goldGain,
    leveledUp: leveled.leveledUp,
    levelsGained: leveled.levelsGained,
    feedback,
    character: mapCharacter(savedCharacter),
    unlockedAchievements: newlyUnlocked,
    learningInsights
  });

  await trackEvent({
    userId: request.user!.userId,
    eventType: 'quests.complete.success',
    requestPath: request.path,
    payload: {
      questId: quest.id,
      score,
      leveledUp: leveled.leveledUp,
      unlockedAchievements: newlyUnlocked.length
    }
  });
});
