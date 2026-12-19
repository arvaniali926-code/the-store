import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Response } from 'express';
import { ADMIN_CSRF_COOKIE, ADMIN_SESSION_COOKIE, AdminSessionGuard } from '../common/admin-session.guard';
import { AdminCsrfGuard } from '../common/csrf.guard';
import { RequestWithAdmin } from '../common/request-with-admin';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';

@ApiTags('administrator authentication')
@Controller('admin/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Create an administrator session' })
  @ApiBody({ type: LoginDto })
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) response: Response) {
    const result = await this.authService.login(dto);
    const sessionCookie = this.authService.cookieOptions();
    const csrfCookie = this.authService.csrfCookieOptions();
    response.cookie(ADMIN_SESSION_COOKIE, result.sessionToken, sessionCookie);
    response.cookie(ADMIN_CSRF_COOKIE, result.csrfToken, csrfCookie);
    return {
      user: result.user,
      csrfToken: result.csrfToken,
      expiresAt: result.expiresAt,
      notice: result.user.isDemo ? 'این حساب مدیر محلی و آزمایشی است.' : undefined,
    };
  }

  @Get('me')
  @UseGuards(AdminSessionGuard)
  @ApiOperation({ summary: 'Return the signed-in administrator and role permissions' })
  async me(@Req() request: RequestWithAdmin) {
    return { user: await this.authService.currentUser(request.admin!.userId) };
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(AdminSessionGuard, AdminCsrfGuard)
  @ApiOperation({ summary: 'Revoke the current administrator session' })
  async logout(@Req() request: RequestWithAdmin, @Res({ passthrough: true }) response: Response): Promise<void> {
    await this.authService.revoke(request.admin!.sessionId);
    response.clearCookie(ADMIN_SESSION_COOKIE, { ...this.authService.cookieOptions(), maxAge: undefined });
    response.clearCookie(ADMIN_CSRF_COOKIE, { ...this.authService.csrfCookieOptions(), maxAge: undefined });
  }
}
