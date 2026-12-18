import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { RequestWithAdmin } from './request-with-admin';

export const ADMIN_SESSION_COOKIE = 'store_admin_session';
export const ADMIN_CSRF_COOKIE = 'store_admin_csrf';

@Injectable()
export class AdminSessionGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithAdmin>();
    const token = request.cookies?.[ADMIN_SESSION_COOKIE];
    if (typeof token !== 'string' || token.length < 32 || token.length > 256) {
      throw new UnauthorizedException('Administrator sign-in is required.');
    }
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const session = await this.prisma.adminSession.findUnique({
      where: { tokenHash },
      include: { user: true },
    });
    const now = new Date();
    if (
      !session ||
      session.revokedAt ||
      session.expiresAt <= now ||
      !session.user.isActive
    ) {
      throw new UnauthorizedException('Administrator session is expired or revoked.');
    }
    request.admin = {
      userId: session.user.id,
      email: session.user.email,
      role: session.user.role,
      isDemo: session.user.isDemo,
      csrfTokenHash: session.csrfTokenHash,
      sessionId: session.id,
    };
    return true;
  }
}
