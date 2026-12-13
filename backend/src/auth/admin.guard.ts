import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Role } from '../generated/prisma/client.js';

/** Allows only ADMIN users. Use after JwtAuthGuard, which puts the token payload on `request.user`. */
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const { user } = context.switchToHttp().getRequest<{ user?: { role?: Role } }>();
    if (user?.role !== Role.ADMIN) throw new ForbiddenException('Admins only');
    return true;
  }
}
