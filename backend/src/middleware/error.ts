import type { NextFunction, Request, Response } from 'express';

export const notFound = (_request: Request, response: Response): void => {
  response.status(404).json({ message: 'Route not found.' });
};

export const errorHandler = (error: unknown, _request: Request, response: Response, _next: NextFunction): void => {
  const message = error instanceof Error ? error.message : 'Unknown server error.';
  response.status(500).json({ message });
};
