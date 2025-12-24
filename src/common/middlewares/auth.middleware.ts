import 'reflect-metadata';
import {
  ExpressMiddlewareInterface,
  Middleware,
  UnauthorizedError,
} from 'routing-controllers';
import { Service } from 'typedi';
import { Request, Response } from 'express';
import { AuthSession } from '../../modules/database/models';
import { authenticateToken } from '../utils/auth.utils';

export interface AuthRequest extends Request {
  user?: {
    id: number;
    tokenVersion: number;
  };
  authSession?: AuthSession | null;
  res?: Response;
}

@Middleware({ type: 'before' })
@Service()
export class AuthMiddleware implements ExpressMiddlewareInterface {
  async use(req: any, res: any, next: (err?: any) => any): Promise<void> {
    const authHeader =
      req.headers['authorization'] || req.headers['Authorization'];

    const authResult = await authenticateToken(authHeader);

    if (!authResult.success) {
      throw new UnauthorizedError(authResult.error || 'Authentication failed');
    }

    (req as AuthRequest).user = authResult.user;
    (req as AuthRequest).authSession = authResult.authSession;

    next();
  }
}
