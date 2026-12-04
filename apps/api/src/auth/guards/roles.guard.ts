import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { hasAtLeastRole, UserRole } from '@loto/shared';
import { Request } from 'express';
import { User } from '../../users/user.entity';
import { ROLES_KEY } from '../decorators/roles.decorator';

type RequestWithUser = Request & { user?: User };

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [context.getHandler(), context.getClass()]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const user = request.user;
    if (!user) {
      throw new ForbiddenException('Недостаточно прав');
    }

    const allowed = requiredRoles.some((role) => hasAtLeastRole(user.role, role));

    if (!allowed) {
      throw new ForbiddenException('Недостаточно прав');
    }

    return true;
  }
}
