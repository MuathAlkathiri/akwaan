import {
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  Param,
  Post,
  Req,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { LiveSessionViewerLinks } from '../application/live-session-viewer-link.service';
import { PublicJoinRateLimiter } from '../infrastructure/public-join-rate-limiter';
import { LiveSessionHttpExceptionFilter } from './live-session-http-exception.filter';

/** The host's side of the link for a friend who is far away. */
@ApiTags('live-game-sessions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@UseFilters(LiveSessionHttpExceptionFilter)
@Controller('live-game-sessions/:sessionId/viewer-link')
export class LiveSessionViewerLinkController {
  constructor(private readonly links: LiveSessionViewerLinks) {}

  @Get()
  async current(
    @Param('sessionId') sessionId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return { link: await this.links.current(sessionId, user.id) };
  }

  @Post()
  async open(
    @Param('sessionId') sessionId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return { link: await this.links.open(sessionId, user.id) };
  }

  @Delete()
  @HttpCode(204)
  turnOff(
    @Param('sessionId') sessionId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.links.turnOff(sessionId, user.id);
  }
}

/** Per public IP: a page asks once, then once a minute for the room's code. */
export const VIEWER_RESOLVE_LIMIT_PER_MINUTE = 60;

/**
 * What the link opens. The token comes in the header, never in the address, so
 * it is not kept in anybody's request log.
 */
@ApiTags('live-session-viewer')
@UseFilters(LiveSessionHttpExceptionFilter)
@Controller('live-session-viewer')
export class LiveSessionViewerController {
  constructor(
    private readonly links: LiveSessionViewerLinks,
    private readonly limiter: PublicJoinRateLimiter,
  ) {}

  @Get()
  resolve(
    @Headers('authorization') authorization: string | undefined,
    @Req() request: Request,
  ) {
    this.limiter.consume(
      `viewer:${request.ip}`,
      VIEWER_RESOLVE_LIMIT_PER_MINUTE,
    );
    return this.links.resolve((authorization ?? '').replace(/^Bearer /, ''));
  }
}
