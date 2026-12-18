import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';

@Injectable()
export class BusinessGuard implements CanActivate {
  canActivate(
    ctx: ExecutionContext,
  ): boolean {
    const req = ctx.switchToHttp().getRequest();
    if (!req.ctx?.businessId) {
      throw new ForbiddenException('No business is associated with this user.');
    }
    return true;
  }
}
