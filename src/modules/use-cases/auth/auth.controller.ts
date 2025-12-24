import 'reflect-metadata';
import {
  Body,
  Controller,
  CookieParam,
  Get,
  Post,
  Req,
  Res,
  UnauthorizedError,
  UseBefore,
} from 'routing-controllers';
import { Response } from 'express';
import { Service } from 'typedi';
import { AuthService } from './auth.service';
import {
  AuthMiddleware,
  AuthRequest,
} from '../../../common/middlewares/auth.middleware';
import { SignBodyDto } from './dtos/signin.dto';
import { ONE_WEEK_IN_MS } from '../../../common/consts';

@Controller('')
@Service()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('/signup')
  async signup(@Body() body: SignBodyDto, @Res() res: Response) {
    const { id, password } = body;
    const tokens = await this.authService.signup(id, password);

    res.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: ONE_WEEK_IN_MS,
    });

    return res.send({ accessToken: tokens.accessToken });
  }

  @Post('/signin')
  async signin(
    @Body() body: SignBodyDto,
    @CookieParam('refreshToken') existingRefreshToken: string | undefined,
    @Res() res: Response,
  ) {
    const { id, password } = body;
    const tokens = await this.authService.signin(
      id,
      password,
      existingRefreshToken,
    );

    res.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: ONE_WEEK_IN_MS,
    });

    return res.send({ accessToken: tokens.accessToken });
  }

  @Post('/signin/new_token')
  async refresh(
    @CookieParam('refreshToken') refreshToken: string,
    @Res() res: Response,
  ) {
    if (!refreshToken) {
      throw new UnauthorizedError('Refresh token is required');
    }

    const tokens = await this.authService.refreshToken(refreshToken);

    res.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: ONE_WEEK_IN_MS,
    });

    return res.send({ accessToken: tokens.accessToken });
  }

  @Get('/info')
  @UseBefore(AuthMiddleware)
  async info(@Req() req: AuthRequest, @Res() res: Response) {
    const userId = req.user?.id;
    const userInfo = await this.authService.getUserInfo(userId);
    return res.send(userInfo);
  }

  @Get('/logout')
  @UseBefore(AuthMiddleware)
  async logout(
    @Res() res: Response,
    @CookieParam('refreshToken') existingRefreshToken: string | undefined,
  ) {
    if (!existingRefreshToken) {
      throw new UnauthorizedError('Refresh token is required');
    }

    await this.authService.logout(existingRefreshToken);
    res.clearCookie('refreshToken');

    return res.send({ success: true });
  }
}
