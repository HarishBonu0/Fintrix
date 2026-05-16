export type QuestQuestion = {
  prompt: string;
  options: string[];
  answerIndex: number;
};

export type QuestRecord = {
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
};

export type AchievementRecord = {
  id: string;
  title: string;
  description: string;
  category: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  unlock_rule: Record<string, number>;
};

export type CharacterRecord = {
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

export type PublicProfile = {
  userId: string;
  displayName: string;
  character: CharacterRecord;
  completedQuests: number;
};

export type AuthUser = {
  id: string;
  email: string;
  displayName: string;
  isAdmin: boolean;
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

export type LearningProfileRecord = {
  user_id: string;
  streak_days: number;
  best_streak: number;
  last_active_date: string | null;
  adaptive_difficulty: number;
  focus_category: string | null;
  mastery_map: Record<string, number>;
  daily_goal: number;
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
