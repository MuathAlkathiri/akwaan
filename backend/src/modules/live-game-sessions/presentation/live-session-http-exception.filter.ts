import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { LiveSessionDomainError } from '../domain/live-session.errors';

const statuses: Record<string, HttpStatus> = {
  SESSION_NOT_FOUND: HttpStatus.NOT_FOUND,
  VOICE_MIMIC_JUDGE_UNAVAILABLE: HttpStatus.SERVICE_UNAVAILABLE,
  SESSION_FORBIDDEN: HttpStatus.FORBIDDEN,
  VOICE_CLIP_EXPIRED: HttpStatus.GONE,
  VOICE_CLIP_NOT_REVEALED: HttpStatus.CONFLICT,
  VOICE_CLIP_STORAGE_UNAVAILABLE: HttpStatus.SERVICE_UNAVAILABLE,
  STALE_REVISION: HttpStatus.CONFLICT,
  CONCURRENT_UPDATE: HttpStatus.CONFLICT,
  SESSION_EXPIRED: HttpStatus.GONE,
  JOIN_ACCESS_UNAVAILABLE: HttpStatus.NOT_FOUND,
  JOIN_ACCESS_NOT_FOUND: HttpStatus.NOT_FOUND,
  JOIN_ACCESS_EXPIRED: HttpStatus.GONE,
  JOIN_ACCESS_REVOKED: HttpStatus.GONE,
  SESSION_NOT_JOINABLE: HttpStatus.CONFLICT,
  SESSION_FULL: HttpStatus.CONFLICT,
  TEAM_FULL: HttpStatus.CONFLICT,
  DISPLAY_NAME_TAKEN: HttpStatus.CONFLICT,
  NO_NEXT_SESSION: HttpStatus.NOT_FOUND,
  NEXT_SESSION_CLOSED: HttpStatus.GONE,
  INVALID_NEXT_SESSION: HttpStatus.CONFLICT,
  // A character taken while the phone was still choosing: the client refetches
  // and picks again, which it can only do if this is distinguishable from a
  // malformed request.
  AVATAR_TAKEN: HttpStatus.CONFLICT,
  JOIN_RATE_EXCEEDED: HttpStatus.TOO_MANY_REQUESTS,
};

@Catch(LiveSessionDomainError)
export class LiveSessionHttpExceptionFilter implements ExceptionFilter {
  catch(exception: LiveSessionDomainError, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const status = statuses[exception.code] ?? HttpStatus.BAD_REQUEST;
    response.status(status).json({
      statusCode: status,
      code: exception.code,
      message: exception.message,
      timestamp: new Date().toISOString(),
    });
  }
}
