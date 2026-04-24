import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { Achievement, Character, LeaderboardEntry, LearningAnalytics, LearningInsights, LearningNudge, Quest } from '../../types.js';
import { request } from '../../app/api.js';
import type { RootState } from '../../app/store.js';

type QuestResult = {
  questId: string;
  score: number;
  correctAnswers: number;
  totalQuestions: number;
  xpAwarded: number;
  goldAwarded: number;
  leveledUp: boolean;
  levelsGained: number;
  feedback: string;
  character: Character;
  unlockedAchievements: Achievement[];
  learningInsights: LearningInsights;
};

type GameState = {
  character: Character | null;
  quests: Quest[];
  achievements: Achievement[];
  leaderboard: {
    byLevel: LeaderboardEntry[];
    byNetWorth: LeaderboardEntry[];
    bySavingRate: LeaderboardEntry[];
  };
  learningInsights: LearningInsights | null;
  learningAnalytics: LearningAnalytics | null;
  nudges: LearningNudge[];
  lastResult: QuestResult | null;
  status: 'idle' | 'loading' | 'ready' | 'error';
  error: string | null;
};

const initialState: GameState = {
  character: null,
  quests: [],
  achievements: [],
  leaderboard: { byLevel: [], byNetWorth: [], bySavingRate: [] },
  learningInsights: null,
  learningAnalytics: null,
  nudges: [],
  lastResult: null,
  status: 'idle',
  error: null
};

export const bootstrapGame = createAsyncThunk(
  'game/bootstrap',
  async () => {
    const [character, quests, achievements, leaderboard, learning, analytics, nudges] = await Promise.all([
      request<{ character: Character }>('/character'),
      request<{ quests: Quest[]; insights?: LearningInsights }>('/quests'),
      request<{ achievements: Achievement[]; stats: Record<string, number> | null }>('/achievements'),
      request<{ byLevel: LeaderboardEntry[]; byNetWorth: LeaderboardEntry[]; bySavingRate: LeaderboardEntry[] }>('/leaderboard'),
      request<{ insights: LearningInsights }>('/learning/insights'),
      request<{ analytics: LearningAnalytics }>('/learning/analytics'),
      request<{ nudges: LearningNudge[] }>('/learning/nudges')
    ]);

    return {
      character: character.character,
      quests: quests.quests,
      achievements: achievements.achievements,
      leaderboard,
      learningInsights: quests.insights ?? learning.insights,
      learningAnalytics: analytics.analytics,
      nudges: nudges.nudges
    };
  }
);

export const completeQuest = createAsyncThunk<QuestResult, { questId: string; answers: number[] }>('game/completeQuest', async (payload) => {
  return request<QuestResult>('/quests/complete', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
});

export const refreshLeaderboard = createAsyncThunk('game/refreshLeaderboard', async () => {
  return request<{ byLevel: LeaderboardEntry[]; byNetWorth: LeaderboardEntry[]; bySavingRate: LeaderboardEntry[] }>('/leaderboard');
});

export const refreshAchievements = createAsyncThunk('game/refreshAchievements', async () => {
  return request<{ achievements: Achievement[] }>('/achievements');
});

export const refreshLearningData = createAsyncThunk('game/refreshLearningData', async () => {
  const [insights, analytics, nudges] = await Promise.all([
    request<{ insights: LearningInsights }>('/learning/insights'),
    request<{ analytics: LearningAnalytics }>('/learning/analytics'),
    request<{ nudges: LearningNudge[] }>('/learning/nudges')
  ]);

  return {
    insights: insights.insights,
    analytics: analytics.analytics,
    nudges: nudges.nudges
  };
});

const gameSlice = createSlice({
  name: 'game',
  initialState,
  reducers: {
    clearQuestResult(state) {
      state.lastResult = null;
    }
  },
  extraReducers(builder) {
    builder
      .addCase(bootstrapGame.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(bootstrapGame.fulfilled, (state, action) => {
        state.character = action.payload.character;
        state.quests = action.payload.quests;
        state.achievements = action.payload.achievements;
        state.leaderboard = action.payload.leaderboard;
        state.learningInsights = action.payload.learningInsights;
        state.learningAnalytics = action.payload.learningAnalytics;
        state.nudges = action.payload.nudges;
        state.status = 'ready';
      })
      .addCase(bootstrapGame.rejected, (state, action) => {
        state.status = 'error';
        state.error = action.error.message ?? 'Failed to load game data.';
      })
      .addCase(completeQuest.fulfilled, (state, action) => {
        state.character = action.payload.character;
        state.lastResult = action.payload;
        state.learningInsights = action.payload.learningInsights;
        state.quests = state.quests.map((quest) => (quest.id === action.payload.questId ? { ...quest, completed: true } : quest));
        if (action.payload.learningInsights) {
          const recommendedSet = new Set(action.payload.learningInsights.recommendedQuestIds);
          state.quests = state.quests.map((quest) => ({
            ...quest,
            recommended: recommendedSet.has(quest.id)
          }));
        }
        action.payload.unlockedAchievements.forEach((achievement) => {
          if (!state.achievements.some((item) => item.id === achievement.id)) {
            state.achievements.unshift({ ...achievement, unlocked: true });
          }
        });
      })
      .addCase(refreshLeaderboard.fulfilled, (state, action) => {
        state.leaderboard = action.payload;
      })
      .addCase(refreshAchievements.fulfilled, (state, action) => {
        state.achievements = action.payload.achievements;
      })
      .addCase(refreshLearningData.fulfilled, (state, action) => {
        state.learningInsights = action.payload.insights;
        state.learningAnalytics = action.payload.analytics;
        state.nudges = action.payload.nudges;
      });
  }
});

export const { clearQuestResult } = gameSlice.actions;
export const gameReducer = gameSlice.reducer;

export const selectCurrentLevelTarget = (state: RootState): number => state.game.character ? state.game.character.level * 100 : 100;
