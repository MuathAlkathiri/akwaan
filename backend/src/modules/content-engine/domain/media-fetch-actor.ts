import type { AuthenticatedUser } from '../../auth/auth.types';
import { SubscriptionStatus, UserRole } from '../../users/schemas/user.schema';

/** What the owner's fetch service signs in with, so a guard can tell it. */
export const MEDIA_FETCH_TOKEN_PREFIX = 'akf_';

/**
 * The owner's fetch service as the media routes see it. Not an Admin and not
 * an account: only `MediaFetchGuard` ever puts it on a request.
 */
export const MEDIA_FETCH_ACTOR: AuthenticatedUser = Object.freeze({
  id: 'service:media-fetch',
  fullName: 'خدمة المقاطع',
  email: 'media-fetch-service',
  role: UserRole.USER,
  subscriptionStatus: SubscriptionStatus.NONE,
  freeGamesUsed: 0,
});

export const isMediaFetchService = (actor: { id: string }): boolean =>
  actor.id === MEDIA_FETCH_ACTOR.id;
