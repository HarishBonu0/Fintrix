import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { config } from './config.js';
import { authRouter } from './routes/auth.js';
import { characterRouter } from './routes/character.js';
import { achievementsRouter } from './routes/achievements.js';
import { leaderboardRouter } from './routes/leaderboard.js';
import { questRouter } from './routes/quests.js';
import { socialRouter } from './routes/social.js';
import { learningRouter } from './routes/learning.js';
import { adminRouter } from './routes/admin.js';
import { errorHandler, notFound } from './middleware/error.js';

export const app = express();

app.use(helmet());
app.use(
  cors({
    origin: config.clientOrigin,
    credentials: true
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' });
});

app.use('/api', authRouter);
app.use('/api/character', characterRouter);
app.use('/api/quests', questRouter);
app.use('/api/achievements', achievementsRouter);
app.use('/api/leaderboard', leaderboardRouter);
app.use('/api/social', socialRouter);
app.use('/api/learning', learningRouter);
app.use('/api/admin', adminRouter);

app.use(notFound);
app.use(errorHandler);
