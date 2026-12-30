import {
  CallHandler,
  ExecutionContext,
  HttpException,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Request } from 'express';
import { Observable, tap } from 'rxjs';
import { GameplayObserverRegistry } from '../application/gameplay-observer.registry';

/**
 * Tells the layers above a session that one of its HTTP commands was refused.
 * Reads are left out: they are polled, and nobody pressed anything. The error
 * itself goes on untouched.
 */
@Injectable()
export class RefusedCommandInterceptor implements NestInterceptor {
  constructor(private readonly observers: GameplayObserverRegistry) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();
    const sessionId = request.params?.sessionId;
    if (request.method === 'GET' || !sessionId) return next.handle();
    return next.handle().pipe(
      tap({
        error: (error: unknown) =>
          this.observers.notifyCommandRefused({
            sessionId,
            code: refusalCode(error),
          }),
      }),
    );
  }
}

function refusalCode(error: unknown): string {
  const own = (error as { code?: unknown } | null)?.code;
  if (typeof own === 'string') return own;
  if (error instanceof HttpException) {
    const body = error.getResponse() as { code?: unknown };
    if (typeof body?.code === 'string') return body.code;
  }
  return 'UNKNOWN_ERROR';
}
