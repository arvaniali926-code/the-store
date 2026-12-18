import { Request } from 'express';
import { AdminRole } from '@prisma/client';

export interface AuthenticatedAdmin {
  userId: string;
  email: string;
  role: AdminRole;
  isDemo: boolean;
  csrfTokenHash: string;
  sessionId: string;
}

export type RequestWithAdmin = Request & { admin?: AuthenticatedAdmin };
