export type QuestQuestion = {
  prompt: string;
  options: string[];
  answerIndex: number;
};

export type Quest = {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: number;
  required_level: number;
  questions: QuestQuestion[];
  rewards: {
    xp: number;
    gold: number;
    statBoosts: Record<string, number>;
  };
  locked?: boolean;
  completed?: boolean;
  recommended?: boolean;
};

export type Character = {
  id: string;
  user_id: string;
  name: string;
  level: number;
  experience_points: number;
  gold: number;
  monthly_income: number;
  net_worth: number;
  debt: number;
  credit_score: number;
  emergency_fund: number;
  investments: number;
  financial_literacy: number;
  saving_rate: number;
  spending_discipline: number;
  investment_knowledge: number;
};

export type Achievement = {
  id: string;
  title: string;
  description: string;
  category: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  unlock_rule: Record<string, number>;
  unlocked?: boolean;
  unlockedAt?: string | null;
};

export type LeaderboardEntry = {
  id: string;
  name: string;
  level: number;
  gold: number;
  net_worth?: number;
  saving_rate?: number;
};

export type FriendProfile = {
  user_id: string;
  display_name: string;
  level: number;
  net_worth: number;
  saving_rate: number;
};

export type SessionUser = {
  id: string;
  email: string;
  displayName: string;
  isAdmin: boolean;
};

export type AuthPayload = {
  token: string;
  user: SessionUser;
  character: Character;
};

export type AdminOverview = {
  totals: {
    users: number;
    characters: number;
    quests: number;
    achievements: number;
    completions: number;
    averageScore: number;
    acceptedFriendships: number;
    eventCount: number;
    learningProfiles: number;
    usersLast7Days: number;
    completionsLast7Days: number;
    activeLearnersLast7Days: number;
  };
  completionByCategory: Array<{ category: string; completions: number; avgScore: number }>;
  activityTrend: Array<{ day: string; completions: number; avgScore: number }>;
  recentSignups: Array<{
    userId: string;
    email: string;
    displayName: string;
    createdAt: string;
    level: number;
    netWorth: number;
    savingRate: number;
    completedQuests: number;
  }>;
  topPlayers: Array<{
    userId: string;
    displayName: string;
    level: number;
    netWorth: number;
    savingRate: number;
    completedQuests: number;
  }>;
  recentEvents: Array<{
    eventType: string;
    requestPath: string | null;
    traceId: string | null;
    actor: string | null;
    createdAt: string;
    payload: Record<string, unknown>;
  }>;
};

export type LearningInsights = {
  streakDays: number;
  bestStreak: number;
  dailyGoal: number;
  completedToday: number;
  adaptiveDifficulty: number;
  focusCategory: string | null;
  weakCategories: string[];
  recommendedQuestIds: string[];
  coachMessage: string;
};

export type LearningAnalytics = {
  completionByCategory: Array<{ category: string; completed: number; avgScore: number }>;
  scoreTrend: Array<{ day: string; avgScore: number; attempts: number }>;
  accuracyByDifficulty: Array<{ difficulty: number; avgScore: number; attempts: number }>;
  recentDropoffQuests: Array<{ questId: string; title: string; avgScore: number; attempts: number }>;
};

export type LearningNudge = {
  type: 'streak-risk' | 'goal-reminder' | 'challenge-up' | 'focus-reinforcement';
  priority: 'low' | 'medium' | 'high';
  title: string;
  message: string;
  actionLabel: string;
  actionQuestIds: string[];
};
