import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { hashPassword, signToken, verifyPassword } from '../lib/auth.js';
import { getCharacterByUserId } from '../lib/queries.js';
import { ensureLearningProfile } from '../lib/learning.js';
import { trackEvent } from '../lib/events.js';
import { config } from '../config.js';
import type { AuthUser } from '../types.js';

const authSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  displayName: z.string().min(2).max(40).optional(),
  characterName: z.string().min(2).max(40).optional()
});

const buildAuthPayload = async (userId: string) => {
  const [user] = await query<{ id: string; email: string; display_name: string }>('SELECT id, email, display_name FROM users WHERE id = $1', [userId]);
  const character = await getCharacterByUserId(userId);

  if (!user || !character) {
    throw new Error('Failed to load user profile after authentication.');
  }

  const authUser: AuthUser = {
    id: user.id,
    email: user.email,
    displayName: user.display_name,
    isAdmin: config.adminEmails.includes(user.email.toLowerCase())
  };
  return { token: signToken(authUser), user: authUser, character };
};

export const authRouter = Router();

authRouter.post('/register', async (request, response) => {
  const parsed = authSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ message: 'Invalid registration payload.', issues: parsed.error.flatten() });
    return;
  }

  const { email, password, displayName, characterName } = parsed.data;
  const normalizedDisplayName = displayName ?? email.split('@')[0];
  const normalizedCharacterName = characterName ?? normalizedDisplayName;

  const existing = await query<{ id: string }>('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.length > 0) {
    response.status(409).json({ message: 'An account with that email already exists.' });
    return;
  }

  const passwordHash = await hashPassword(password);
  const [user] = await query<{ id: string }>(
    'INSERT INTO users (email, password_hash, display_name) VALUES ($1, $2, $3) RETURNING id',
    [email, passwordHash, normalizedDisplayName]
  );

  await query(
    `INSERT INTO characters (
      user_id, name, level, experience_points, gold, monthly_income, net_worth, debt,
      credit_score, emergency_fund, investments, financial_literacy, saving_rate,
      spending_discipline, investment_knowledge
    ) VALUES ($1, $2, 1, 0, 100, 2500, 0, 0, 650, 500, 0, 10, 10, 10, 5)`,
    [user.id, normalizedCharacterName]
  );

  await ensureLearningProfile(user.id);
  await trackEvent({
    userId: user.id,
    eventType: 'auth.register.success',
    requestPath: request.path,
    payload: { emailDomain: email.split('@')[1] ?? 'unknown' }
  });

  const payload = await buildAuthPayload(user.id);
  response.status(201).json(payload);
});

authRouter.post('/login', async (request, response) => {
  const parsed = authSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ message: 'Invalid login payload.', issues: parsed.error.flatten() });
    return;
  }

  const { email, password } = parsed.data;
  const [user] = await query<{ id: string; email: string; password_hash: string; display_name: string }>('SELECT id, email, password_hash, display_name FROM users WHERE email = $1', [email]);

  if (!user) {
    response.status(401).json({ message: 'Invalid credentials.' });
    return;
  }

  const validPassword = await verifyPassword(password, user.password_hash);
  if (!validPassword) {
    response.status(401).json({ message: 'Invalid credentials.' });
    return;
  }

  await ensureLearningProfile(user.id);
  await trackEvent({
    userId: user.id,
    eventType: 'auth.login.success',
    requestPath: request.path,
    payload: { displayName: user.display_name }
  });

  const payload = await buildAuthPayload(user.id);
  response.json(payload);
});
