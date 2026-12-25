import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { AuthenticatedUser } from '../../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { UserRole } from '../../users/schemas/user.schema';
import { MediaFetchServiceService } from '../application/media-fetch-service.service';
import {
  MEDIA_FETCH_ACTOR,
  MEDIA_FETCH_TOKEN_PREFIX,
} from '../domain/media-fetch-actor';

/**
 * Who may use the fetch service's routes: the linked service by its own
 * token, or a signed-in Admin. The token is known nowhere else, so on every
 * other route it is an invalid sign-in.
 */
@Injectable()
export class MediaFetchGuard implements CanActivate {
  private readonly jwt = new JwtAuthGuard();

  constructor(private readonly link: MediaFetchServiceService) {}

  /** The ordinary sign-in; it puts the user on the request or throws. */
  async signedIn(context: ExecutionContext): Promise<void> {
    await this.jwt.canActivate(context);
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{
      method: string;
      headers: { authorization?: string };
      user?: AuthenticatedUser;
    }>();
    const token =
      /^Bearer\s+(\S+)$/i.exec(request.headers.authorization ?? '')?.[1] ?? '';
    if (token.startsWith(MEDIA_FETCH_TOKEN_PREFIX)) {
      if (!(await this.link.accepts(token))) {
        await this.link.refused();
        throw new UnauthorizedException();
      }
      request.user = MEDIA_FETCH_ACTOR;
      await this.link.seen();
      return true;
    }
    try {
      await this.signedIn(context);
    } catch (error) {
      // The tool as it was before it had its own token: a sign-in that ran out.
      if (token) await this.link.refused();
      throw error;
    }
    if (request.user?.role !== UserRole.ADMIN) throw new ForbiddenException();
    // An Admin sends files here too; only the tool asks what is waiting.
    if (request.method === 'GET') await this.link.seen();
    return true;
  }
}
