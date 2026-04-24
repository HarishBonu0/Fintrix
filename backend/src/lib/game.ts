import type { AchievementRecord, CharacterRecord, QuestQuestion, QuestRecord } from '../types.js';

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

const levelUpGain = {
  financial_literacy: 1,
  spending_discipline: 1,
  credit_score: 2,
  saving_rate: 1,
  investments: 100,
  emergency_fund: 50
};

export const levelProgressTarget = (level: number): number => level * 100;

export const applyStatBoosts = (character: CharacterRecord, boosts: Record<string, number>): CharacterRecord => {
  const next = { ...character };

  for (const [key, value] of Object.entries(boosts)) {
    if (typeof value !== 'number' || value === 0) {
      continue;
    }

    switch (key) {
      case 'monthly_income':
      case 'net_worth':
      case 'debt':
      case 'gold':
      case 'emergency_fund':
      case 'investments':
      case 'experience_points':
      case 'financial_literacy':
      case 'saving_rate':
      case 'spending_discipline':
      case 'investment_knowledge':
      case 'credit_score':
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (next as any)[key] = (next as any)[key] + value;
        break;
      default:
        break;
    }
  }

  next.monthly_income = Math.max(0, next.monthly_income);
  next.net_worth = Math.max(0, next.net_worth);
  next.debt = Math.max(0, next.debt);
  next.gold = Math.max(0, next.gold);
  next.emergency_fund = Math.max(0, next.emergency_fund);
  next.investments = Math.max(0, next.investments);
  next.financial_literacy = clamp(next.financial_literacy, 0, 100);
  next.saving_rate = clamp(next.saving_rate, 0, 100);
  next.spending_discipline = clamp(next.spending_discipline, 0, 100);
  next.investment_knowledge = clamp(next.investment_knowledge, 0, 100);
  next.credit_score = clamp(next.credit_score, 300, 850);

  return next;
};

export const applyQuestRewards = (character: CharacterRecord, quest: QuestRecord, score: number): { character: CharacterRecord; xpGain: number; goldGain: number } => {
  const rewardMultiplier = score >= 90 ? 1.25 : score >= 70 ? 1 : score >= 50 ? 0.75 : 0.5;
  const xpGain = Math.max(25, Math.round(quest.rewards.xp * rewardMultiplier));
  const goldGain = Math.max(10, Math.round(quest.rewards.gold * rewardMultiplier));

  const boosted = applyStatBoosts(character, {
    ...quest.rewards.statBoosts,
    experience_points: xpGain,
    gold: goldGain,
    monthly_income: score >= 90 ? 50 : 0
  });

  return { character: boosted, xpGain, goldGain };
};

export const processLevelUps = (character: CharacterRecord): { character: CharacterRecord; leveledUp: boolean; levelsGained: number } => {
  let next = { ...character };
  let leveledUp = false;
  let levelsGained = 0;

  while (next.level < 50 && next.experience_points >= levelProgressTarget(next.level)) {
    next.experience_points -= levelProgressTarget(next.level);
    next.level += 1;
    levelsGained += 1;
    leveledUp = true;
    next.financial_literacy = clamp(next.financial_literacy + levelUpGain.financial_literacy, 0, 100);
    next.spending_discipline = clamp(next.spending_discipline + levelUpGain.spending_discipline, 0, 100);
    next.saving_rate = clamp(next.saving_rate + levelUpGain.saving_rate, 0, 100);
    next.credit_score = clamp(next.credit_score + levelUpGain.credit_score, 300, 850);
    next.investments += levelUpGain.investments;
    next.emergency_fund += levelUpGain.emergency_fund;
    next.net_worth = Math.max(0, next.net_worth + 100);
  }

  return { character: next, leveledUp, levelsGained };
};

export const evaluateQuestAnswers = (questions: QuestQuestion[], answers: number[]): { score: number; correctCount: number; incorrectIndexes: number[] } => {
  const incorrectIndexes: number[] = [];
  let correctCount = 0;

  questions.forEach((question, index) => {
    if (answers[index] === question.answerIndex) {
      correctCount += 1;
    } else {
      incorrectIndexes.push(index);
    }
  });

  const score = Math.round((correctCount / questions.length) * 100);
  return { score, correctCount, incorrectIndexes };
};

export const buildFeedback = (score: number, questTitle: string, incorrectIndexes: number[], questions: QuestQuestion[]): string => {
  if (score === 100) {
    return `Perfect run. ${questTitle} was mastered without mistakes.`;
  }

  if (score >= 80) {
    return `Strong work on ${questTitle}. Review ${incorrectIndexes.length} missed answer(s) to lock in the lesson.`;
  }

  if (score >= 60) {
    return `Good effort on ${questTitle}. Revisit the questions about ${incorrectIndexes.map((index) => questions[index]?.prompt ?? 'the core concept').join(', ')}.`;
  }

  return `You made progress on ${questTitle}, but the lesson needs another pass. Focus on the missed concepts and try again.`;
};

export const shouldUnlockAchievement = (achievement: AchievementRecord, state: {
  completedQuests: number;
  financialLiteracy: number;
  savingRate: number;
  netWorth: number;
  debt: number;
  investmentKnowledge: number;
  creditScore: number;
  gold: number;
  level: number;
}): boolean => {
  const rule = achievement.unlock_rule;

  return Object.entries(rule).every(([key, value]) => {
    switch (key) {
      case 'completedQuests':
        return state.completedQuests >= value;
      case 'financialLiteracy':
        return state.financialLiteracy >= value;
      case 'savingRate':
        return state.savingRate >= value;
      case 'netWorth':
        return state.netWorth >= value;
      case 'debtBelow':
        return state.debt < value;
      case 'investmentKnowledge':
        return state.investmentKnowledge >= value;
      case 'creditScore':
        return state.creditScore >= value;
      case 'gold':
        return state.gold >= value;
      case 'level':
        return state.level >= value;
      default:
        return false;
    }
  });
};
