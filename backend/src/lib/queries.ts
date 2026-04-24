import { query } from '../db.js';
import type { AchievementRecord, CharacterRecord, QuestRecord } from '../types.js';

export const getQuestById = async (questId: string): Promise<QuestRecord | undefined> => {
  const [quest] = await query<QuestRecord>('SELECT * FROM quests WHERE id = $1', [questId]);
  return quest;
};

export const getAllQuests = async (): Promise<QuestRecord[]> => query<QuestRecord>('SELECT * FROM quests ORDER BY required_level ASC, difficulty ASC, id ASC');

export const getAllAchievements = async (): Promise<AchievementRecord[]> => query<AchievementRecord>('SELECT * FROM achievements ORDER BY rarity ASC, id ASC');

export const getCharacterByUserId = async (userId: string): Promise<CharacterRecord | undefined> => {
  const [character] = await query<CharacterRecord>('SELECT * FROM characters WHERE user_id = $1', [userId]);
  return character;
};
