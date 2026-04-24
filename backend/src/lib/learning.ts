import { query } from '../db.js';
import type { LearningAnalytics, LearningInsights, LearningNudge, LearningProfileRecord, QuestRecord } from '../types.js';

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

const normalizeMasteryMap = (masteryMap: unknown): Record<string, number> => {
  if (!masteryMap || typeof masteryMap !== 'object') {
    return {};
  }

  const entries = Object.entries(masteryMap as Record<string, unknown>)
    .map(([key, value]) => [key, Number(value)] as const)
    .filter(([, value]) => Number.isFinite(value))
    .map(([key, value]) => [key, clamp(Math.round(value), 0, 100)] as const);

  return Object.fromEntries(entries);
};

export const ensureLearningProfile = async (userId: string): Promise<void> => {
  await query(
    `INSERT INTO learning_profiles (user_id, streak_days, best_streak, adaptive_difficulty, mastery_map, daily_goal)
     VALUES ($1, 0, 0, 3, '{}'::jsonb, 2)
     ON CONFLICT (user_id) DO NOTHING`,
    [userId]
  );
};

export const getLearningProfile = async (userId: string): Promise<LearningProfileRecord> => {
  await ensureLearningProfile(userId);

  const [profile] = await query<LearningProfileRecord>(
    `SELECT user_id, streak_days, best_streak, last_active_date::text, adaptive_difficulty, focus_category, mastery_map, daily_goal
     FROM learning_profiles
     WHERE user_id = $1`,
    [userId]
  );

  return {
    ...profile,
    mastery_map: normalizeMasteryMap(profile.mastery_map)
  };
};

const computeFocusCategory = (masteryMap: Record<string, number>): string | null => {
  const entries = Object.entries(masteryMap);
  if (entries.length === 0) {
    return null;
  }

  const [weakestCategory] = entries.sort((left, right) => left[1] - right[1])[0];
  return weakestCategory;
};

export const recordLearningFromQuest = async (params: {
  userId: string;
  category: string;
  score: number;
}): Promise<LearningProfileRecord> => {
  const profile = await getLearningProfile(params.userId);
  const today = new Date();
  const todayIso = today.toISOString().slice(0, 10);

  const lastDate = profile.last_active_date;
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const yesterdayIso = yesterday.toISOString().slice(0, 10);

  const nextStreak = lastDate === todayIso ? profile.streak_days : lastDate === yesterdayIso ? profile.streak_days + 1 : 1;
  const bestStreak = Math.max(profile.best_streak, nextStreak);

  const currentMastery = profile.mastery_map[params.category] ?? 35;
  const nextMastery = clamp(Math.round(currentMastery * 0.7 + params.score * 0.3), 0, 100);
  const masteryMap = { ...profile.mastery_map, [params.category]: nextMastery };

  const adaptiveDelta = params.score >= 85 ? 1 : params.score <= 55 ? -1 : 0;
  const adaptiveDifficulty = clamp(profile.adaptive_difficulty + adaptiveDelta, 1, 10);
  const focusCategory = computeFocusCategory(masteryMap);

  const [updated] = await query<LearningProfileRecord>(
    `UPDATE learning_profiles
     SET streak_days = $2,
         best_streak = $3,
         last_active_date = $4::date,
         adaptive_difficulty = $5,
         focus_category = $6,
         mastery_map = $7::jsonb,
         updated_at = NOW()
     WHERE user_id = $1
     RETURNING user_id, streak_days, best_streak, last_active_date::text, adaptive_difficulty, focus_category, mastery_map, daily_goal`,
    [params.userId, nextStreak, bestStreak, todayIso, adaptiveDifficulty, focusCategory, JSON.stringify(masteryMap)]
  );

  return {
    ...updated,
    mastery_map: normalizeMasteryMap(updated.mastery_map)
  };
};

const buildCoachMessage = (insights: Omit<LearningInsights, 'coachMessage'>): string => {
  if (insights.completedToday >= insights.dailyGoal) {
    return `Great momentum. You already cleared your daily goal of ${insights.dailyGoal} quests. Keep your streak alive with one challenge in ${insights.focusCategory ?? 'your weakest category'}.`;
  }

  if (insights.streakDays >= 7) {
    return `You are on a ${insights.streakDays}-day streak. Finish ${insights.dailyGoal - insights.completedToday} more quest(s) today to reinforce long-term retention.`;
  }

  return `Complete ${insights.dailyGoal - insights.completedToday} more quest(s) today. Prioritize ${insights.focusCategory ?? 'core budgeting'} to lift mastery faster.`;
};

export const buildLearningInsights = async (params: {
  userId: string;
  availableQuests: QuestRecord[];
}): Promise<LearningInsights> => {
  const profile = await getLearningProfile(params.userId);

  const [todayStats] = await query<{ count: string }>(
    `SELECT COUNT(*)::text AS count
     FROM player_progress
     WHERE user_id = $1
       AND completed_at::date = CURRENT_DATE`,
    [params.userId]
  );

  const [completedRows] = await Promise.all([
    query<{ quest_id: string }>('SELECT quest_id FROM player_progress WHERE user_id = $1', [params.userId])
  ]);
  const completedSet = new Set(completedRows.map((row) => row.quest_id));

  const weakCategories = Object.entries(profile.mastery_map)
    .sort((left, right) => left[1] - right[1])
    .slice(0, 3)
    .map(([category]) => category);

  const recommended = params.availableQuests
    .filter((quest) => !completedSet.has(quest.id))
    .filter((quest) => Math.abs(quest.difficulty - profile.adaptive_difficulty) <= 2)
    .sort((left, right) => {
      const leftFocus = profile.focus_category && left.category === profile.focus_category ? -1 : 0;
      const rightFocus = profile.focus_category && right.category === profile.focus_category ? -1 : 0;
      if (leftFocus !== rightFocus) {
        return leftFocus - rightFocus;
      }
      return left.required_level - right.required_level;
    })
    .slice(0, 5)
    .map((quest) => quest.id);

  const partialInsights = {
    streakDays: profile.streak_days,
    bestStreak: profile.best_streak,
    dailyGoal: profile.daily_goal,
    completedToday: Number(todayStats?.count ?? 0),
    adaptiveDifficulty: profile.adaptive_difficulty,
    focusCategory: profile.focus_category,
    weakCategories,
    recommendedQuestIds: recommended
  };

  return {
    ...partialInsights,
    coachMessage: buildCoachMessage(partialInsights)
  };
};

export const buildLearningAnalytics = async (params: {
  userId: string;
  availableQuests: QuestRecord[];
}): Promise<LearningAnalytics> => {
  const completionByCategory = await query<{ category: string; completed: string; avg_score: string }>(
    `SELECT q.category, COUNT(*)::text AS completed, ROUND(AVG(pp.score), 0)::text AS avg_score
     FROM player_progress pp
     JOIN quests q ON q.id = pp.quest_id
     WHERE pp.user_id = $1
     GROUP BY q.category
     ORDER BY completed DESC`,
    [params.userId]
  );

  const scoreTrend = await query<{ day: string; avg_score: string; attempts: string }>(
    `SELECT TO_CHAR(pp.completed_at::date, 'YYYY-MM-DD') AS day,
            ROUND(AVG(pp.score), 0)::text AS avg_score,
            COUNT(*)::text AS attempts
     FROM player_progress pp
     WHERE pp.user_id = $1
       AND pp.completed_at >= NOW() - INTERVAL '14 days'
     GROUP BY pp.completed_at::date
     ORDER BY pp.completed_at::date ASC`,
    [params.userId]
  );

  const accuracyByDifficulty = await query<{ difficulty: number; avg_score: string; attempts: string }>(
    `SELECT q.difficulty, ROUND(AVG(pp.score), 0)::text AS avg_score, COUNT(*)::text AS attempts
     FROM player_progress pp
     JOIN quests q ON q.id = pp.quest_id
     WHERE pp.user_id = $1
     GROUP BY q.difficulty
     ORDER BY q.difficulty ASC`,
    [params.userId]
  );

  const dropoff = await query<{ quest_id: string; avg_score: string; attempts: string }>(
    `SELECT pp.quest_id, ROUND(AVG(pp.score), 0)::text AS avg_score, COUNT(*)::text AS attempts
     FROM player_progress pp
     WHERE pp.user_id = $1
     GROUP BY pp.quest_id
     HAVING AVG(pp.score) < 70
     ORDER BY AVG(pp.score) ASC, COUNT(*) DESC
     LIMIT 5`,
    [params.userId]
  );

  const questById = new Map(params.availableQuests.map((quest) => [quest.id, quest]));

  return {
    completionByCategory: completionByCategory.map((row) => ({
      category: row.category,
      completed: Number(row.completed),
      avgScore: Number(row.avg_score)
    })),
    scoreTrend: scoreTrend.map((row) => ({
      day: row.day,
      avgScore: Number(row.avg_score),
      attempts: Number(row.attempts)
    })),
    accuracyByDifficulty: accuracyByDifficulty.map((row) => ({
      difficulty: row.difficulty,
      avgScore: Number(row.avg_score),
      attempts: Number(row.attempts)
    })),
    recentDropoffQuests: dropoff.map((row) => ({
      questId: row.quest_id,
      title: questById.get(row.quest_id)?.title ?? row.quest_id,
      avgScore: Number(row.avg_score),
      attempts: Number(row.attempts)
    }))
  };
};

export const buildLearningNudges = async (params: {
  userId: string;
  availableQuests: QuestRecord[];
}): Promise<LearningNudge[]> => {
  const insights = await buildLearningInsights(params);
  const nudges: LearningNudge[] = [];

  if (insights.completedToday < insights.dailyGoal) {
    nudges.push({
      type: 'goal-reminder',
      priority: 'high',
      title: 'Daily Goal Incomplete',
      message: `You are ${insights.dailyGoal - insights.completedToday} quest(s) away from today\'s learning goal.`,
      actionLabel: 'Play Recommended Quest',
      actionQuestIds: insights.recommendedQuestIds
    });
  }

  if (insights.streakDays > 0) {
    nudges.push({
      type: 'streak-risk',
      priority: insights.completedToday === 0 ? 'high' : 'medium',
      title: 'Protect Your Streak',
      message: `Your current streak is ${insights.streakDays} day(s). Complete one focused quest to keep momentum.`,
      actionLabel: 'Continue Streak',
      actionQuestIds: insights.recommendedQuestIds.slice(0, 3)
    });
  }

  if (insights.adaptiveDifficulty >= 6) {
    nudges.push({
      type: 'challenge-up',
      priority: 'low',
      title: 'Ready For Harder Challenges',
      message: 'Your recent scores indicate readiness for higher-difficulty quests to maximize growth.',
      actionLabel: 'Start Challenge',
      actionQuestIds: insights.recommendedQuestIds
    });
  }

  if (insights.focusCategory) {
    nudges.push({
      type: 'focus-reinforcement',
      priority: 'medium',
      title: `Focus Category: ${insights.focusCategory}`,
      message: `Reinforce ${insights.focusCategory} today to close your biggest mastery gap.`,
      actionLabel: 'Focus Quests',
      actionQuestIds: insights.recommendedQuestIds
    });
  }

  return nudges.slice(0, 4);
};
