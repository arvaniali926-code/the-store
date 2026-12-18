import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AdminRole } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import { ADMIN_PERMISSIONS } from '../common/catalog-helpers';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';

const INVALID_LOGIN_HASH = '$2b$12$hZxr93Wa/Q59b1vPN7d9l.n6h4WOMG5FV4HhJelgl8hOcW9FezpZW';
const SESSION_MAX_AGE_MS = 8 * 60 * 60 * 1000;

function hash(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService, private readonly config: ConfigService) {}

  async login(dto: LoginDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const user = await this.prisma.adminUser.findUnique({ where: { email: normalizedEmail } });
    const passwordHash = user?.passwordHash ?? INVALID_LOGIN_HASH;
    const passwordMatches = await bcrypt.compare(dto.password, passwordHash).catch(() => false);
    if (!user || !user.isActive || !passwordMatches) throw new UnauthorizedException('Email or password is incorrect.');

    const rawSessionToken = randomBytes(32).toString('hex');
    const rawCsrfToken = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_MS);
    await this.prisma.adminSession.create({
      data: {
        userId: user.id,
        tokenHash: hash(rawSessionToken),
        csrfTokenHash: hash(rawCsrfToken),
        expiresAt,
      },
    });
    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        isDemo: user.isDemo,
        permissions: ADMIN_PERMISSIONS[user.role],
      },
      sessionToken: rawSessionToken,
      csrfToken: rawCsrfToken,
      expiresAt: expiresAt.toISOString(),
      secureCookies: this.config.get<string>('NODE_ENV') === 'production',
    };
  }

  async currentUser(userId: string) {
    const user = await this.prisma.adminUser.findUnique({ where: { id: userId } });
    if (!user || !user.isActive) throw new UnauthorizedException('Administrator account is inactive.');
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      isDemo: user.isDemo,
      permissions: ADMIN_PERMISSIONS[user.role],
    };
  }

  async revoke(sessionId: string): Promise<void> {
    await this.prisma.adminSession.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  cookieOptions() {
    return {
      httpOnly: true,
      secure: this.config.get<string>('NODE_ENV') === 'production',
      sameSite: 'strict' as const,
      path: '/api/v1/admin',
      maxAge: SESSION_MAX_AGE_MS,
    };
  }

  csrfCookieOptions() {
    return {
      httpOnly: false,
      secure: this.config.get<string>('NODE_ENV') === 'production',
      sameSite: 'strict' as const,
      path: '/',
      maxAge: SESSION_MAX_AGE_MS,
    };
  }

  async ensureRole(userId: string, role: AdminRole): Promise<boolean> {
    const user = await this.prisma.adminUser.findUnique({ where: { id: userId }, select: { role: true, isActive: true } });
    return Boolean(user?.isActive && user.role === role);
  }
}
