type AuthResponse = {
  token: string;
  user: { id: string; email: string; displayName: string };
  character: { id: string; name: string; level: number };
};

type Quest = {
  id: string;
  title: string;
  locked?: boolean;
  completed?: boolean;
  questions: Array<{ answerIndex: number }>;
};

const baseUrl = process.env.SMOKE_API_BASE ?? 'http://localhost:4000/api';

const request = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
  const mergedHeaders = {
    'Content-Type': 'application/json',
    ...(init.headers ?? {})
  };

  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: mergedHeaders,
  });

  const payload = (await response.json().catch(() => ({}))) as T & { message?: string };
  if (!response.ok) {
    throw new Error(`Request failed ${response.status} ${path}: ${(payload as { message?: string }).message ?? 'unknown error'}`);
  }

  return payload as T;
};

const authHeader = (token: string): Record<string, string> => ({ Authorization: `Bearer ${token}` });

const randomEmail = (prefix: string): string => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10_000)}@example.com`;

const run = async (): Promise<void> => {
  console.log('Running E2E smoke tests against', baseUrl);

  const userAEmail = randomEmail('smoke-a');
  const userBEmail = randomEmail('smoke-b');
  const password = 'Hackathon123!';

  const userA = await request<AuthResponse>('/register', {
    method: 'POST',
    body: JSON.stringify({
      email: userAEmail,
      password,
      displayName: 'Smoke User A',
      characterName: 'Aegis'
    })
  });

  const userB = await request<AuthResponse>('/register', {
    method: 'POST',
    body: JSON.stringify({
      email: userBEmail,
      password,
      displayName: 'Smoke User B',
      characterName: 'Borealis'
    })
  });

  const login = await request<AuthResponse>('/login', {
    method: 'POST',
    body: JSON.stringify({ email: userAEmail, password })
  });

  if (!login.token || login.user.email !== userAEmail) {
    throw new Error('Auth smoke test failed: invalid login payload.');
  }
  console.log('Auth flow passed.');

  const questsPayload = await request<{ quests: Quest[] }>('/quests', {
    headers: authHeader(login.token)
  });

  const firstQuest = questsPayload.quests.find((quest) => !quest.locked && !quest.completed);
  if (!firstQuest) {
    throw new Error('Quest smoke test failed: no available quest to complete.');
  }

  const completion = await request<{ score: number; questId: string }>('/quests/complete', {
    method: 'POST',
    headers: authHeader(login.token),
    body: JSON.stringify({
      questId: firstQuest.id,
      answers: firstQuest.questions.map((question) => question.answerIndex)
    })
  });

  if (completion.questId !== firstQuest.id || completion.score < 50) {
    throw new Error('Quest smoke test failed: completion response invalid.');
  }
  console.log('Quest completion flow passed.');

  const leaderboard = await request<{ byLevel: unknown[]; byNetWorth: unknown[]; bySavingRate: unknown[] }>('/leaderboard');
  if (leaderboard.byLevel.length === 0 || leaderboard.byNetWorth.length === 0 || leaderboard.bySavingRate.length === 0) {
    throw new Error('Leaderboard smoke test failed: one or more boards are empty.');
  }
  console.log('Leaderboard flow passed.');

  await request<{ message: string }>('/social/friends', {
    method: 'POST',
    headers: authHeader(login.token),
    body: JSON.stringify({ friendEmail: userBEmail })
  });

  const friends = await request<{ friends: Array<{ display_name: string }> }>('/social/friends', {
    headers: authHeader(login.token)
  });

  if (!friends.friends.some((friend) => friend.display_name === 'Smoke User B')) {
    throw new Error('Social smoke test failed: friend not found in list.');
  }
  console.log('Social flow passed.');

  const analytics = await request<{ analytics: { completionByCategory: unknown[] } }>('/learning/analytics', {
    headers: authHeader(login.token)
  });
  if (!analytics.analytics.completionByCategory) {
    throw new Error('Learning analytics smoke test failed.');
  }
  console.log('Learning analytics flow passed.');

  console.log('All E2E smoke flows passed successfully.');
};

run().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
