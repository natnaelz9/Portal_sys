import {
  CallHandler,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { Observable } from 'rxjs';
import { AuthUser } from '../auth/roles';

@Injectable()
export class AuditorWriteBlockInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<{ method: string; user?: AuthUser }>();
    if (
      req.user?.role === Role.AUDITOR &&
      !['GET', 'HEAD', 'OPTIONS'].includes(req.method)
    ) {
      throw new ForbiddenException('Auditor accounts are read-only');
    }
    return next.handle();
  }
}
