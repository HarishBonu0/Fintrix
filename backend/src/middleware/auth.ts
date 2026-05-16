import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';

export type AuthenticatedRequest = Request & {
  user?: {
    userId: string;
    email: string;
    displayName: string;
  };
};

export const isAdminEmail = (email: string): boolean => config.adminEmails.includes(email.toLowerCase());

export const requireAuth = (request: AuthenticatedRequest, response: Response, next: NextFunction): void => {
  const authorization = request.headers.authorization;

  if (!authorization?.startsWith('Bearer ')) {
    response.status(401).json({ message: 'Missing authentication token.' });
    return;
  }

  const token = authorization.slice(7);

  try {
    const decoded = jwt.verify(token, config.jwtSecret) as {
      userId?: string;
      id?: string;
      email?: string;
      displayName?: string;
    };

    const userId = decoded.userId ?? decoded.id;
    if (!userId || !decoded.email || !decoded.displayName) {
      response.status(401).json({ message: 'Invalid or expired token.' });
      return;
    }

    request.user = {
      userId,
      email: decoded.email,
      displayName: decoded.displayName
    };
    next();
  } catch {
    response.status(401).json({ message: 'Invalid or expired token.' });
  }
};

export const requireAdmin = (request: AuthenticatedRequest, response: Response, next: NextFunction): void => {
  if (!request.user) {
    response.status(401).json({ message: 'Missing authentication token.' });
    return;
  }

  if (!isAdminEmail(request.user.email)) {
    response.status(403).json({ message: 'Admin access required.' });
    return;
  }

  next();
};
