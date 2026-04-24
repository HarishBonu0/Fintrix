import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import type { AuthUser } from '../types.js';

export const hashPassword = async (password: string): Promise<string> => bcrypt.hash(password, 12);

export const verifyPassword = async (password: string, passwordHash: string): Promise<boolean> => bcrypt.compare(password, passwordHash);

export const signToken = (user: AuthUser): string => jwt.sign(user, config.jwtSecret, { expiresIn: '7d' });
