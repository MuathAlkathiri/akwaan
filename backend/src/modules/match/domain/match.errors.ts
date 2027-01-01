import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

export class MatchDomainError extends BadRequestException {
  constructor(code: string, message: string) {
    super({ code, message });
  }
}

export class MatchStaleRevisionError extends ConflictException {
  constructor(expected: number, actual: number) {
    super({
      code: 'MATCH_STALE_REVISION',
      message: `Expected match revision ${expected}, found ${actual}`,
    });
  }
}

/** A World's Scopes are settled once the room begins or a challenge is chosen. */
export class MatchScopesLockedError extends MatchDomainError {
  constructor() {
    super(
      'MATCH_SCOPES_LOCKED',
      "A World's Scopes can only be changed before the room begins",
    );
  }
}

/** A replay plays the questions it was played with, so its Scopes are fixed. */
export class MatchReplayScopesFixedError extends MatchDomainError {
  constructor() {
    super(
      'MATCH_REPLAY_SCOPES_FIXED',
      'A replayed match keeps the Scopes it was played with',
    );
  }
}

export class MatchNotFoundError extends NotFoundException {
  constructor(message = 'This live session has no match') {
    super({ code: 'MATCH_NOT_FOUND', message });
  }
}

export class MatchForbiddenError extends ForbiddenException {
  constructor() {
    super({
      code: 'MATCH_FORBIDDEN',
      message: 'Only the session controller can drive the match',
    });
  }
}

/** The board position four Scopes cannot fill, and the Scope to swap. */
export interface ScopeContentShortfall {
  slotKey: string;
  challengeTypeSlug: string;
  challengeName: string;
  /** The picked Scope with the fewest unseen questions for that challenge. */
  scopeId: string;
  scopeName: string;
  unseen: number;
  /** Arabic, for the host: «نطاق … ما فيه أسئلة كافية، اختر نطاق ثاني». */
  message: string;
}

/**
 * Four Scopes this account has seen too much of to fill one of the World's
 * board positions. The body carries the Scope to swap, so the setup screen can say
 * which one without parsing prose.
 */
export class MatchScopeContentShortError extends BadRequestException {
  constructor(
    readonly occurrenceIndex: number,
    readonly shortfall: ScopeContentShortfall,
  ) {
    super({
      code: 'MATCH_SCOPE_CONTENT_SHORT',
      message: `World occurrence ${occurrenceIndex}: ${shortfall.challengeTypeSlug} is short of unseen questions; swap Scope ${shortfall.scopeId}`,
      // Under `details`: the HTTP exception filter passes only allow-listed
      // fields through, and `details` is one of them.
      details: {
        occurrenceIndex,
        scopeId: shortfall.scopeId,
        scopeName: shortfall.scopeName,
        challengeTypeSlug: shortfall.challengeTypeSlug,
        userMessage: shortfall.message,
      },
    });
  }
}

/**
 * A draw the catalogue could not fill for anyone: too few ready questions,
 * whoever is asking. Never the account's own exhaustion, which is
 * `MatchContentExhaustedError`.
 */
export function isCatalogueShortage(error: unknown): boolean {
  if (!(error instanceof MatchDomainError)) return false;
  const response = error.getResponse() as { code?: string };
  return response.code === 'MATCH_INSUFFICIENT_PLAYABLE_CONTENT';
}

/** A mini game's command from another room, or from the wrong player. */
export class MiniMatchForbiddenError extends ForbiddenException {
  constructor() {
    super({
      code: 'MINI_MATCH_FORBIDDEN',
      message: 'This player cannot do that in this room',
    });
  }
}

/** A phone that is not the picker tried to choose or start the next challenge. */
export class MatchPickForbiddenError extends ForbiddenException {
  constructor() {
    super({
      code: 'MATCH_PICK_FORBIDDEN',
      message:
        'Only the player choosing for their team can pick or start this challenge',
    });
  }
}
