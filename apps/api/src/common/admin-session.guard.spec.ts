import { UnauthorizedException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { AdminSessionGuard } from './admin-session.guard';
import { AdminRole } from '@prisma/client';
function ctx(request: any) { return { switchToHttp: () => ({ getRequest: () => request }) } as any; }
describe('AdminSessionGuard', () => {
  it('rejects missing credentials as unauthorized', async () => {
    const guard = new AdminSessionGuard({ adminSession: { findUnique: vi.fn() } } as any);
    await expect(guard.canActivate(ctx({ cookies: {} }))).rejects.toBeInstanceOf(UnauthorizedException);
  });
  it('hydrates role only from an active persisted session and account', async () => {
    const findUnique = vi.fn().mockResolvedValue({ id: 'session-1', revokedAt: null, expiresAt: new Date(Date.now()+60000), csrfTokenHash: 'csrf-hash', user: { id: 'admin-1', email: 'admin@example.test', role: AdminRole.ORDER_MANAGER, isActive: true, isDemo: false } });
    const request: any = { cookies: { store_admin_session: 'a'.repeat(64) } };
    const guard = new AdminSessionGuard({ adminSession: { findUnique } } as any);
    expect(await guard.canActivate(ctx(request))).toBe(true);
    expect(request.admin).toMatchObject({ userId: 'admin-1', role: AdminRole.ORDER_MANAGER, sessionId: 'session-1' });
  });
});
