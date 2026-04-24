import { Router } from 'express';
import { query } from '../db.js';
import { trackEvent } from '../lib/events.js';

export const leaderboardRouter = Router();

type LeaderboardPayload = {
  byLevel: Array<{ id: string; name: string; level: number; gold: number; net_worth: number }>;
  byNetWorth: Array<{ id: string; name: string; level: number; gold: number; net_worth: number }>;
  bySavingRate: Array<{ id: string; name: string; level: number; gold: number; saving_rate: number }>;
};

const CACHE_TTL_MS = 30_000;
let cachedAt = 0;
let cachedPayload: LeaderboardPayload | null = null;

leaderboardRouter.get('/', async (_request, response) => {
  if (cachedPayload && Date.now() - cachedAt < CACHE_TTL_MS) {
    response.json(cachedPayload);
    return;
  }

  const [byLevel, byNetWorth, bySavingRate] = await Promise.all([
    query<{ id: string; name: string; level: number; gold: number; net_worth: number }>(
      `SELECT c.id, c.name, c.level, c.gold, c.net_worth
       FROM characters c
       ORDER BY c.level DESC, c.experience_points DESC
       LIMIT 10`
    ),
    query<{ id: string; name: string; level: number; gold: number; net_worth: number }>(
      `SELECT c.id, c.name, c.level, c.gold, c.net_worth
       FROM characters c
       ORDER BY c.net_worth DESC, c.gold DESC
       LIMIT 10`
    ),
    query<{ id: string; name: string; level: number; gold: number; saving_rate: number }>(
      `SELECT c.id, c.name, c.level, c.gold, c.saving_rate
       FROM characters c
       ORDER BY c.saving_rate DESC, c.level DESC
       LIMIT 10`
    )
  ]);

  const payload: LeaderboardPayload = {
    byLevel,
    byNetWorth,
    bySavingRate
  };

  cachedPayload = payload;
  cachedAt = Date.now();

  response.json(payload);

  await trackEvent({
    eventType: 'leaderboard.viewed',
    requestPath: '/leaderboard',
    payload: { cacheHit: false }
  });
});
