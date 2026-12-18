import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AdminRole } from '@prisma/client';
import { REQUIRED_ROLES_KEY } from './roles.decorator';
import { RequestWithAdmin } from './request-with-admin';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<AdminRole[]>(REQUIRED_ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles?.length) throw new ForbiddenException('An explicit catalog permission is required.');
    const request = context.switchToHttp().getRequest<RequestWithAdmin>();
    if (!request.admin || !roles.includes(request.admin.role)) {
      throw new ForbiddenException('Your role cannot perform this catalog action.');
    }
    return true;
  }
}
