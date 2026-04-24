import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { trackEvent } from '../lib/events.js';
import type { CharacterRecord } from '../types.js';

export const socialRouter = Router();

socialRouter.use(requireAuth);

socialRouter.get('/friends', async (request: AuthenticatedRequest, response) => {
  const friends = await query<{
    user_id: string;
    display_name: string;
    level: number;
    net_worth: number;
    saving_rate: number;
  }>(
    `SELECT u.id AS user_id, u.display_name, c.level, c.net_worth, c.saving_rate
     FROM friends f
     JOIN users u ON u.id = CASE WHEN f.requester_user_id = $1 THEN f.addressee_user_id ELSE f.requester_user_id END
     JOIN characters c ON c.user_id = u.id
     WHERE (f.requester_user_id = $1 OR f.addressee_user_id = $1)
       AND f.status = 'accepted'`,
    [request.user!.userId]
  );

  response.json({ friends });
});

socialRouter.post('/friends', async (request: AuthenticatedRequest, response) => {
  const schema = z.object({ friendEmail: z.string().email() });
  const parsed = schema.safeParse(request.body);

  if (!parsed.success) {
    response.status(400).json({ message: 'Invalid friend payload.' });
    return;
  }

  const [friend] = await query<{ id: string }>('SELECT id FROM users WHERE email = $1', [parsed.data.friendEmail]);
  if (!friend) {
    response.status(404).json({ message: 'Friend not found.' });
    return;
  }

  await query(
    `INSERT INTO friends (requester_user_id, addressee_user_id, status)
     VALUES ($1, $2, 'accepted')
     ON CONFLICT (requester_user_id, addressee_user_id)
     DO UPDATE SET status = 'accepted'`,
    [request.user!.userId, friend.id]
  );

  await query(
    `INSERT INTO friends (requester_user_id, addressee_user_id, status)
     VALUES ($1, $2, 'accepted')
     ON CONFLICT (requester_user_id, addressee_user_id)
     DO UPDATE SET status = 'accepted'`,
    [friend.id, request.user!.userId]
  );

  response.status(201).json({ message: 'Friend added.' });

  await trackEvent({
    userId: request.user!.userId,
    eventType: 'social.friend.added',
    requestPath: request.path,
    payload: { friendUserId: friend.id }
  });
});

socialRouter.get('/profiles/:userId', async (request: AuthenticatedRequest, response) => {
  const [user] = await query<{ id: string; display_name: string }>('SELECT id, display_name FROM users WHERE id = $1', [request.params.userId]);
  const [character] = await query(`SELECT * FROM characters WHERE user_id = $1`, [request.params.userId]);
  const [completedRow] = await query<{ count: string }>('SELECT COUNT(*)::text AS count FROM player_progress WHERE user_id = $1', [request.params.userId]);

  if (!user || !character) {
    response.status(404).json({ message: 'Profile not found.' });
    return;
  }

  response.json({
    profile: {
      userId: user.id,
      displayName: user.display_name,
      character,
      completedQuests: Number(completedRow?.count ?? 0)
    }
  });

  await trackEvent({
    userId: request.user!.userId,
    eventType: 'social.compare.viewed',
    requestPath: request.path,
    payload: { comparedUserId: request.params.userId }
  });
});

socialRouter.get('/compare/:userId', async (request: AuthenticatedRequest, response) => {
  const [selfCharacter] = await query<CharacterRecord>(`SELECT * FROM characters WHERE user_id = $1`, [request.user!.userId]);
  const [otherCharacter] = await query<CharacterRecord>(`SELECT * FROM characters WHERE user_id = $1`, [request.params.userId]);

  if (!selfCharacter || !otherCharacter) {
    response.status(404).json({ message: 'Comparison profile not found.' });
    return;
  }

  response.json({
    comparison: {
      level: { self: selfCharacter.level, other: otherCharacter.level, diff: selfCharacter.level - otherCharacter.level },
      netWorth: { self: selfCharacter.net_worth, other: otherCharacter.net_worth, diff: selfCharacter.net_worth - otherCharacter.net_worth },
      savingRate: { self: selfCharacter.saving_rate, other: otherCharacter.saving_rate, diff: selfCharacter.saving_rate - otherCharacter.saving_rate }
    }
  });
});
