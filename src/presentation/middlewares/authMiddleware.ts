import { Request, Response, NextFunction } from 'express';

export const authMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    res.status(401).json({
      success: false,
      error: 'Authorization header missing',
    });
    return;
  }

  const parts = authHeader.split(' ');

  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    res.status(401).json({
      success: false,
      error: 'Invalid authorization format. Use: Bearer <token>',
    });
    return;
  }

  const token = parts[1];
  const expectedToken = process.env.BEARER_TOKEN || 'your-secret-bearer-token-change-this-in-production';

  if (token !== expectedToken) {
    res.status(403).json({
      success: false,
      error: 'Invalid token',
    });
    return;
  }

  next();
};
