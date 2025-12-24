import { Request, Response, NextFunction } from 'express';
import { authenticateToken } from '../utils/auth.utils';

export async function authMiddlewareForRoute(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader =
    req.headers['authorization'] || req.headers['Authorization'];

  const authResult = await authenticateToken(authHeader);

  if (!authResult.success) {
    res
      .status(401)
      .json({ error: authResult.error || 'Authentication failed' });
    return;
  }

  (req as any).user = authResult.user;
  (req as any).authSession = authResult.authSession;

  next();
}
