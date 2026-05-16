import { Router } from 'express';
import { query } from '../db.js';
import { requireAdmin, requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { trackEvent } from '../lib/events.js';
import type { AdminOverview } from '../types.js';

export const adminRouter = Router();

const toNumber = (value: string | number | null | undefined): number => Number(value ?? 0);

adminRouter.use(requireAuth, requireAdmin);

adminRouter.get('/overview', async (request: AuthenticatedRequest, response) => {
  const [totals, completionByCategory, activityTrend, recentSignups, topPlayers, recentEvents] = await Promise.all([
    query<{
      users: string;
      characters: string;
      quests: string;
      achievements: string;
      completions: string;
      average_score: string | null;
      accepted_friendships: string;
      event_count: string;
      learning_profiles: string;
      users_last_7d: string;
      completions_last_7d: string;
      active_learners_last_7d: string;
    }>(
      `SELECT
         (SELECT COUNT(*)::text FROM users) AS users,
         (SELECT COUNT(*)::text FROM characters) AS characters,
         (SELECT COUNT(*)::text FROM quests) AS quests,
         (SELECT COUNT(*)::text FROM achievements) AS achievements,
         (SELECT COUNT(*)::text FROM player_progress) AS completions,
         (SELECT COALESCE(ROUND(AVG(score), 0), 0)::text FROM player_progress) AS average_score,
         (SELECT COUNT(*)::text FROM friends WHERE status = 'accepted') AS accepted_friendships,
         (SELECT COUNT(*)::text FROM event_warehouse) AS event_count,
         (SELECT COUNT(*)::text FROM learning_profiles) AS learning_profiles,
         (SELECT COUNT(*)::text FROM users WHERE created_at >= NOW() - INTERVAL '7 days') AS users_last_7d,
         (SELECT COUNT(*)::text FROM player_progress WHERE completed_at >= NOW() - INTERVAL '7 days') AS completions_last_7d,
         (SELECT COUNT(DISTINCT user_id)::text FROM player_progress WHERE completed_at >= NOW() - INTERVAL '7 days') AS active_learners_last_7d`
    ),
    query<{ category: string; completions: string; avg_score: string | null }>(
      `SELECT q.category, COUNT(*)::text AS completions, ROUND(AVG(pp.score), 0)::text AS avg_score
       FROM player_progress pp
       JOIN quests q ON q.id = pp.quest_id
       GROUP BY q.category
       ORDER BY COUNT(*) DESC, AVG(pp.score) DESC
       LIMIT 8`
    ),
    query<{ day: string; completions: string; avg_score: string | null }>(
      `SELECT TO_CHAR(pp.completed_at::date, 'YYYY-MM-DD') AS day,
              COUNT(*)::text AS completions,
              ROUND(AVG(pp.score), 0)::text AS avg_score
       FROM player_progress pp
       WHERE pp.completed_at >= NOW() - INTERVAL '14 days'
       GROUP BY pp.completed_at::date
       ORDER BY pp.completed_at::date ASC`
    ),
    query<{
      user_id: string;
      email: string;
      display_name: string;
      created_at: string;
      level: number;
      net_worth: number;
      saving_rate: number;
      completed_quests: string;
    }>(
      `SELECT u.id AS user_id,
              u.email,
              u.display_name,
              u.created_at,
              c.level,
              c.net_worth,
              c.saving_rate,
              COALESCE(pq.completed_quests, 0)::text AS completed_quests
       FROM users u
       JOIN characters c ON c.user_id = u.id
       LEFT JOIN (
         SELECT user_id, COUNT(*)::text AS completed_quests
         FROM player_progress
         GROUP BY user_id
       ) pq ON pq.user_id = u.id
       ORDER BY u.created_at DESC
       LIMIT 10`
    ),
    query<{
      user_id: string;
      display_name: string;
      level: number;
      net_worth: number;
      saving_rate: number;
      completed_quests: string;
    }>(
      `SELECT u.id AS user_id,
              u.display_name,
              c.level,
              c.net_worth,
              c.saving_rate,
              COALESCE(pq.completed_quests, 0)::text AS completed_quests
       FROM users u
       JOIN characters c ON c.user_id = u.id
       LEFT JOIN (
         SELECT user_id, COUNT(*)::text AS completed_quests
         FROM player_progress
         GROUP BY user_id
       ) pq ON pq.user_id = u.id
       ORDER BY c.level DESC, c.net_worth DESC, c.saving_rate DESC
       LIMIT 10`
    ),
    query<{
      event_type: string;
      request_path: string | null;
      trace_id: string | null;
      actor: string | null;
      created_at: string;
      payload: Record<string, unknown>;
    }>(
      `SELECT ew.event_type,
              ew.request_path,
              ew.trace_id,
              u.display_name AS actor,
              ew.created_at,
              ew.payload
       FROM event_warehouse ew
       LEFT JOIN users u ON u.id = ew.user_id
       ORDER BY ew.created_at DESC
       LIMIT 12`
    )
  ]);

  const payload: AdminOverview = {
    totals: {
      users: toNumber(totals[0]?.users),
      characters: toNumber(totals[0]?.characters),
      quests: toNumber(totals[0]?.quests),
      achievements: toNumber(totals[0]?.achievements),
      completions: toNumber(totals[0]?.completions),
      averageScore: toNumber(totals[0]?.average_score),
      acceptedFriendships: toNumber(totals[0]?.accepted_friendships),
      eventCount: toNumber(totals[0]?.event_count),
      learningProfiles: toNumber(totals[0]?.learning_profiles),
      usersLast7Days: toNumber(totals[0]?.users_last_7d),
      completionsLast7Days: toNumber(totals[0]?.completions_last_7d),
      activeLearnersLast7Days: toNumber(totals[0]?.active_learners_last_7d)
    },
    completionByCategory: completionByCategory.map((row) => ({
      category: row.category,
      completions: toNumber(row.completions),
      avgScore: toNumber(row.avg_score)
    })),
    activityTrend: activityTrend.map((row) => ({
      day: row.day,
      completions: toNumber(row.completions),
      avgScore: toNumber(row.avg_score)
    })),
    recentSignups: recentSignups.map((row) => ({
      userId: row.user_id,
      email: row.email,
      displayName: row.display_name,
      createdAt: row.created_at,
      level: row.level,
      netWorth: row.net_worth,
      savingRate: row.saving_rate,
      completedQuests: toNumber(row.completed_quests)
    })),
    topPlayers: topPlayers.map((row) => ({
      userId: row.user_id,
      displayName: row.display_name,
      level: row.level,
      netWorth: row.net_worth,
      savingRate: row.saving_rate,
      completedQuests: toNumber(row.completed_quests)
    })),
    recentEvents: recentEvents.map((row) => ({
      eventType: row.event_type,
      requestPath: row.request_path,
      traceId: row.trace_id,
      actor: row.actor,
      createdAt: row.created_at,
      payload: row.payload ?? {}
    }))
  };

  response.json({ overview: payload });

  await trackEvent({
    userId: request.user!.userId,
    eventType: 'admin.overview.viewed',
    requestPath: request.path,
    payload: { users: payload.totals.users, completions: payload.totals.completions }
  });
});