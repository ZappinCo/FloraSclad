import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { UserPublic } from '@flora/shared';

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): UserPublic => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);