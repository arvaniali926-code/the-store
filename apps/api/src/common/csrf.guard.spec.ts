import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { AdminRole } from '@prisma/client';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { AdminCsrfGuard } from './csrf.guard';
import { ADMIN_CSRF_COOKIE } from './admin-session.guard';
import type { RequestWithAdmin } from './request-with-admin';

function createContext(request: Partial<RequestWithAdmin>): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as ExecutionContext;
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

const token = 'a'.repeat(64);

function validRequest(method = 'POST', csrfTokenHash = hashToken(token)): Partial<RequestWithAdmin> {
  return {
    method,
    cookies: { [ADMIN_CSRF_COOKIE]: token },
    get: ((name: string) => name.toLowerCase() === 'x-csrf-token' ? token : undefined) as RequestWithAdmin['get'],
    admin: {
      userId: '00000000-0000-4000-8000-000000000001',
      email: 'catalog@example.test',
      role: AdminRole.STORE_ADMIN,
      isDemo: true,
      csrfTokenHash,
      sessionId: '00000000-0000-4000-8000-000000000002',
    },
  };
}

describe('AdminCsrfGuard', () => {
  it('allows safe methods without a CSRF token', () => {
    expect(new AdminCsrfGuard().canActivate(createContext({ method: 'GET' }))).toBe(true);
  });

  it('requires the cookie/header token to match the authenticated session hash', () => {
    const guard = new AdminCsrfGuard();
    expect(guard.canActivate(createContext(validRequest()))).toBe(true);
    expect(() => guard.canActivate(createContext(validRequest('POST', hashToken('b'.repeat(64)))))).toThrow(ForbiddenException);
    expect(() => guard.canActivate(createContext({ ...validRequest(), get: ((_: string) => 'b'.repeat(64)) as unknown as RequestWithAdmin['get'] }))).toThrow(ForbiddenException);
    expect(() => guard.canActivate(createContext({ ...validRequest(), cookies: {} }))).toThrow(ForbiddenException);
  });
});
