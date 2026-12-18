import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { createHash, timingSafeEqual } from 'node:crypto';
import { ADMIN_CSRF_COOKIE } from './admin-session.guard';
import { RequestWithAdmin } from './request-with-admin';

function hashToken(token: string): Buffer {
  return Buffer.from(createHash('sha256').update(token).digest('hex'), 'hex');
}

@Injectable()
export class AdminCsrfGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithAdmin>();
    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method.toUpperCase())) return true;
    const cookieToken = request.cookies?.[ADMIN_CSRF_COOKIE];
    const headerToken = request.get('x-csrf-token');
    const session = request.admin;
    if (
      typeof cookieToken !== 'string' ||
      typeof headerToken !== 'string' ||
      cookieToken.length < 32 ||
      cookieToken.length > 256 ||
      headerToken.length !== cookieToken.length ||
      !session
    ) {
      throw new ForbiddenException('A valid CSRF token is required for this request.');
    }
    const cookieHash = hashToken(cookieToken);
    const headerHash = hashToken(headerToken);
    const expectedHash = Buffer.from(session.csrfTokenHash, 'hex');
    if (
      cookieHash.length !== expectedHash.length ||
      !timingSafeEqual(cookieHash, headerHash) ||
      !timingSafeEqual(cookieHash, expectedHash)
    ) {
      throw new ForbiddenException('The CSRF token is invalid or expired.');
    }
    return true;
  }
}
