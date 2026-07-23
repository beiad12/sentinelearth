import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/** Injects the authenticated user (attached to the request by JwtAuthGuard) into a controller method. */
export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext) => {
  const request = ctx.switchToHttp().getRequest();
  return request.user;
});
