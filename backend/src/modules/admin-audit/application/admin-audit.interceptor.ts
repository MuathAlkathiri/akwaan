import {
  CallHandler,
  ExecutionContext,
  HttpException,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { catchError, from, mergeMap, Observable, of, throwError } from 'rxjs';
import { ROLES_KEY } from '../../../common/decorators/roles.decorator';
import type { AuthenticatedUser } from '../../auth/auth.types';
import { UserRole } from '../../users/schemas/user.schema';
import { auditAction } from '../domain/audit-actions';
import { AdminAuditEntry } from '../schemas/admin-audit-entry.schema';

const WRITES = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Writes one `admin_audit_log` row for every admin-only write, after it
 * answers, whether it went through or not.
 *
 * "Admin-only" is read from the handler's `@Roles(ADMIN)`, not from the URL,
 * so the token and subscription routes outside `/admin` are covered and a
 * player's own writes never are. The row is written before the response goes
 * out; if writing it fails the admin's request still succeeds and the failure
 * is logged.
 */
@Injectable()
export class AdminAuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AdminAuditInterceptor.name);

  constructor(
    private readonly reflector: Reflector,
    @InjectModel(AdminAuditEntry.name)
    private readonly entries: Model<AdminAuditEntry>,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();
    const request = context.switchToHttp().getRequest();
    if (!WRITES.has(request.method)) return next.handle();
    const roles = this.reflector.getAllAndOverride<UserRole[] | undefined>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!roles?.includes(UserRole.ADMIN)) return next.handle();
    const user = request.user as AuthenticatedUser | undefined;
    if (!user) return next.handle();

    const key = `${context.getClass().name}.${context.getHandler().name}`;
    const info = auditAction(key);
    if (info?.skip) return next.handle();

    const record = (outcome: 'ok' | 'failed', status: number | null) =>
      this.entries
        .create({
          at: new Date(),
          actor: {
            id: String(user.id),
            email: user.email,
            name: user.fullName ?? '',
          },
          action: key,
          area: info?.area ?? null,
          method: request.method,
          route: String(request.route?.path ?? request.path ?? ''),
          params: stringParams(request.params),
          outcome,
          status,
        })
        .then(
          () => undefined,
          (error: unknown) =>
            this.logger.error(
              `Could not record admin action ${key}: ${String(error)}`,
            ),
        );

    return next.handle().pipe(
      mergeMap((result) =>
        from(record('ok', null)).pipe(mergeMap(() => of(result))),
      ),
      catchError((error: unknown) =>
        from(
          record(
            'failed',
            error instanceof HttpException ? error.getStatus() : 500,
          ),
        ).pipe(mergeMap(() => throwError(() => error))),
      ),
    );
  }
}

function stringParams(params: unknown): Record<string, string> {
  if (!params || typeof params !== 'object') return {};
  return Object.fromEntries(
    Object.entries(params as Record<string, unknown>)
      .filter(([, value]) => typeof value === 'string')
      .map(([name, value]) => [name, (value as string).slice(0, 200)]),
  );
}
