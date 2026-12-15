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
 * Four Scopes that cannot fill one of the World's board positions for this
 * account. The body carries the Scope to swap, so the setup screen can say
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
