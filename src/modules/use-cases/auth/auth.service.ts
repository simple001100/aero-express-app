import 'reflect-metadata';
import { Service } from 'typedi';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {
  BadRequestError,
  NotFoundError,
  UnauthorizedError,
} from 'routing-controllers';
import { AuthSession, User } from '../../database/models';
import type { StringValue } from 'ms';
import { TokenPair } from './interfaces/auth.interface';

@Service()
export class AuthService {
  private readonly accessSecret = process.env.JWT_SECRET || 'supersecret';
  private readonly refreshSecret =
    process.env.JWT_REFRESH_SECRET || 'superrefreshsecret';
  private readonly accessExpiresIn = process.env.JWT_EXPIRES_IN || '10m';
  private readonly refreshExpiresIn =
    process.env.JWT_REFRESH_EXPIRES_IN || '7d';

  private generateTokens(userId: number, tokenVersion: number): TokenPair {
    const payload = { userId, tokenVersion };

    const accessToken = jwt.sign(payload, this.accessSecret, {
      expiresIn: this.accessExpiresIn as StringValue,
    });

    const refreshToken = jwt.sign(payload, this.refreshSecret, {
      expiresIn: this.refreshExpiresIn as StringValue,
    });

    return { accessToken, refreshToken };
  }

  private async hashRefreshToken(refreshToken: string): Promise<string> {
    return await bcrypt.hash(refreshToken, 10);
  }

  private async compareRefreshToken(
    refreshToken: string,
    hashedToken: string,
  ): Promise<boolean> {
    return await bcrypt.compare(refreshToken, hashedToken);
  }

  async signup(id: string, password: string): Promise<TokenPair> {
    const existing = await User.findOne({ where: { login: id } });
    if (existing) {
      throw new BadRequestError('User already exists');
    }

    const hashed = await bcrypt.hash(password, 10);

    const user = await User.create({
      login: id,
      password: hashed,
    });

    const tokens = this.generateTokens(user.id, 0);

    const hashedRefreshToken = await this.hashRefreshToken(tokens.refreshToken);

    await AuthSession.create({
      userId: user.id,
      refreshToken: hashedRefreshToken,
    });

    return tokens;
  }

  async signin(
    id: string,
    password: string,
    existingRefreshToken?: string,
  ): Promise<TokenPair> {
    const user = await User.findOne({ where: { login: id } });
    if (!user) {
      throw new UnauthorizedError('Invalid credentials');
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      throw new UnauthorizedError('Invalid credentials');
    }

    if (existingRefreshToken) {
      const allSessions = await AuthSession.findAll({
        where: { userId: user.id, isRevoked: false },
      });

      for (const session of allSessions) {
        const isMatch = await this.compareRefreshToken(
          existingRefreshToken,
          session.refreshToken,
        );
        if (isMatch) {
          session.isRevoked = true;
          await session.save();
          break;
        }
      }
    }

    const tokens = this.generateTokens(user.id, 0);

    const hashedRefreshToken = await this.hashRefreshToken(tokens.refreshToken);

    await AuthSession.create({
      userId: user.id,
      refreshToken: hashedRefreshToken,
    });

    return tokens;
  }

  async refreshToken(refreshToken: string): Promise<TokenPair> {
    try {
      const session = await this.getSession(refreshToken);

      const tokens = this.generateTokens(
        session.userId,
        session.tokenVersion + 1,
      );

      const hashedRefreshToken = await this.hashRefreshToken(
        tokens.refreshToken,
      );

      session.refreshToken = hashedRefreshToken;
      session.tokenVersion = session.tokenVersion + 1;
      await session.save();

      return tokens;
    } catch (e) {
      if (e instanceof UnauthorizedError) {
        throw e;
      }
      throw new UnauthorizedError('Expired or invalid refresh token');
    }
  }

  async logout(refreshToken: string): Promise<void> {
    const session = await this.getSession(refreshToken);

    if (!session) {
      throw new UnauthorizedError('Invalid refresh token');
    }

    await AuthSession.update(
      { isRevoked: true },
      { where: { refreshToken: session.refreshToken } },
    );
  }

  async getUserInfo(userId: number): Promise<{ id: number; login: string }> {
    const user = await User.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    return { id: userId, login: user.login };
  }

  async getSession(refreshToken: string): Promise<AuthSession> {
    const payload = jwt.verify(refreshToken, this.refreshSecret) as {
      userId: number;
      deviceId?: string | null;
    };

    const sessions = await AuthSession.findAll({
      where: { userId: payload.userId, isRevoked: false },
    });

    let session: AuthSession | null = null;
    for (const s of sessions) {
      const isMatch = await this.compareRefreshToken(
        refreshToken,
        s.refreshToken,
      );
      if (isMatch) {
        session = s;
        break;
      }
    }

    if (!session) {
      throw new UnauthorizedError('Invalid refresh token');
    }

    return session;
  }
}
