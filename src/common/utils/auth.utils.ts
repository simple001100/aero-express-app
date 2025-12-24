import jwt from 'jsonwebtoken';
import { AuthSession } from '../../modules/database/models';

export interface AuthResult {
  success: boolean;
  user?: {
    id: number;
    tokenVersion: number;
  };
  authSession?: AuthSession | null;
  error?: string;
}

export async function authenticateToken(
  authHeader: string | string[] | undefined,
): Promise<AuthResult> {
  if (!authHeader || typeof authHeader !== 'string') {
    return {
      success: false,
      error: 'Authorization header is missing',
    };
  }

  const [scheme, token] = authHeader.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return {
      success: false,
      error: 'Invalid authorization header format',
    };
  }

  try {
    const secret = process.env.JWT_SECRET || 'supersecret';
    const payload = jwt.verify(token, secret) as {
      userId: number;
      tokenVersion: number;
      [key: string]: any;
    };

    const session = await AuthSession.findOne({
      where: { userId: payload.userId, isRevoked: false },
    });

    if (!session || session.tokenVersion !== payload.tokenVersion) {
      return {
        success: false,
        error: 'Token is revoked or session not found',
      };
    }

    return {
      success: true,
      user: {
        id: payload.userId,
        tokenVersion: payload.tokenVersion,
      },
      authSession: session,
    };
  } catch (error) {
    return {
      success: false,
      error: 'Invalid or expired token',
    };
  }
}
