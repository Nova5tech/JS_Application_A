import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UserProfileDto } from '@quarrybooks/shared';

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): UserProfileDto | undefined => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  }
);
