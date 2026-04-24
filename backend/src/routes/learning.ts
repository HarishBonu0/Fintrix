import { Router } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { getAllQuests } from '../lib/queries.js';
import { buildLearningAnalytics, buildLearningInsights, buildLearningNudges, ensureLearningProfile } from '../lib/learning.js';
import { trackEvent } from '../lib/events.js';

export const learningRouter = Router();

learningRouter.use(requireAuth);

learningRouter.get('/insights', async (request: AuthenticatedRequest, response) => {
  await ensureLearningProfile(request.user!.userId);
  const quests = await getAllQuests();
  const insights = await buildLearningInsights({ userId: request.user!.userId, availableQuests: quests });

  response.json({ insights });

  await trackEvent({
    userId: request.user!.userId,
    eventType: 'learning.insights.viewed',
    requestPath: request.path,
    payload: { focusCategory: insights.focusCategory }
  });
});

learningRouter.get('/analytics', async (request: AuthenticatedRequest, response) => {
  await ensureLearningProfile(request.user!.userId);
  const quests = await getAllQuests();
  const analytics = await buildLearningAnalytics({ userId: request.user!.userId, availableQuests: quests });

  response.json({ analytics });

  await trackEvent({
    userId: request.user!.userId,
    eventType: 'learning.analytics.viewed',
    requestPath: request.path,
    payload: {
      categoryRows: analytics.completionByCategory.length,
      trendPoints: analytics.scoreTrend.length
    }
  });
});

learningRouter.get('/nudges', async (request: AuthenticatedRequest, response) => {
  await ensureLearningProfile(request.user!.userId);
  const quests = await getAllQuests();
  const nudges = await buildLearningNudges({ userId: request.user!.userId, availableQuests: quests });

  response.json({ nudges });

  await trackEvent({
    userId: request.user!.userId,
    eventType: 'learning.nudges.viewed',
    requestPath: request.path,
    payload: { count: nudges.length }
  });
});
