import { randomBytes, randomUUID } from 'crypto';

/**
 * The link the room sends to a friend who is far away.
 *
 * What it holds can only watch: a random token of its own, never a sign-in. It
 * is not a JWT, so every guarded route refuses it without knowing it exists.
 */
export interface LiveSessionViewerLink {
  id: string;
  sessionId: string;
  token: string;
  enabled: boolean;
  createdAt: Date;
}

const VIEWER_TOKEN = /^view_[A-Za-z0-9_-]{32}$/;

/** How many copies of the TV one room may have open at once. */
export const VIEWER_LIMIT_PER_ROOM = 3;

export function isViewerToken(token: string): boolean {
  return VIEWER_TOKEN.test(token);
}

export function createViewerLink(
  sessionId: string,
  now: Date,
): LiveSessionViewerLink {
  return {
    id: randomUUID(),
    sessionId,
    token: `view_${randomBytes(24).toString('base64url')}`,
    enabled: true,
    createdAt: now,
  };
}

export const LIVE_SESSION_VIEWER_LINK_REPOSITORY = Symbol(
  'LIVE_SESSION_VIEWER_LINK_REPOSITORY',
);

export interface LiveSessionViewerLinkRepository {
  findEnabled(sessionId: string): Promise<LiveSessionViewerLink | null>;
  findEnabledByToken(token: string): Promise<LiveSessionViewerLink | null>;
  isEnabled(linkId: string): Promise<boolean>;
  /** Keeps `link`, or answers the one the session already has. */
  createOrFind(link: LiveSessionViewerLink): Promise<LiveSessionViewerLink>;
  disable(sessionId: string): Promise<void>;
}
