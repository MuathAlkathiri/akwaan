/**
 * The Match projection carried on an authoritative live-session snapshot.
 *
 * The snapshot contract belongs to live-game-sessions, so the *shape* is declared
 * here while the Match module produces the value. That keeps the dependency arrow
 * pointing match -> live-game-sessions and avoids a second client protocol.
 */

export interface LiveSessionMatchStageProjection {
  key: string;
  enteredAt: string;
  minimumDisplayDurationMs: number;
  audioCue: string | null;
  animationCue: string | null;
}

export interface LiveSessionMatchTeamScore {
  teamId: string;
  signedTotal: number;
  displayTotal: number;
}

export interface LiveSessionMatchScope {
  scopeId: string;
  name: string;
}

/** Why a board position cannot be played. */
export type LiveSessionUnifiedUnavailableReason =
  /** The configured mechanic has no launcher yet. */
  | 'launcher_not_implemented'
  /** The Match holds no configuration for this position. */
  | 'invalid_configuration'
  /** The catalogue has too few questions for this position, for anyone. */
  | 'content_short';

/** One of the twelve positions of a preconfigured Match board. */
export interface LiveSessionUnifiedBoardPosition {
  /** `occurrenceIndex + slotKey`. Never derived from worldId. */
  positionKey: string;
  occurrenceIndex: number;
  worldId: string;
  /** The World's name as this Match captured it at configuration time. */
  worldName?: string;
  slotKey: string;
  challengeTypeId: string;
  challengeKey: string;
  challengeName: string;
  description?: string;
  /**
   * Whether the mechanic needs private input from player phones. Declared by the
   * mechanic's launcher — never inferred from a slug.
   */
  requiresPhones: boolean;
  launchability: string;
  status: string;
  unavailableReason?: LiveSessionUnifiedUnavailableReason;
  /**
   * «خلّصتوها ✓»: still open, but the Match owner's account has already been
   * shown every question this position could draw. Not selectable, and the
   * Match can end without it. Never repeated to make it playable (§5.5).
   */
  contentSpent?: true;
  runtimeId?: string;
  completedAt?: string;
  /**
   * Set while this position's challenge waits on the board, put aside with
   * «العودة إلى اللوحة». Reopening it resumes it; no other position opens
   * until it is finished.
   */
  pausedAt?: string;
  scoreSummary?: LiveSessionMatchTeamScore[];
}

/** One configured World occurrence of a preconfigured Match. */
export interface LiveSessionConfiguredOccurrence {
  occurrenceIndex: number;
  worldId: string;
  /** As captured at configuration time; a later rename does not reach a Match. */
  worldName?: string;
  /** Exactly four; the only Scopes this occurrence's positions draw from. */
  selectedScopeIds: string[];
  /** Public names only; nothing about the content inside them. */
  selectedScopes: LiveSessionMatchScope[];
  completedAt?: string;
  subtotals: LiveSessionMatchTeamScore[];
}

/**
 * Everything a preconfigured Match exposes. Present for every Match, since the
 * sequential journey is gone.
 */
export interface LiveSessionUnifiedMatchProjection {
  occurrences: LiveSessionConfiguredOccurrence[];
  board: {
    positions: LiveSessionUnifiedBoardPosition[];
    /** Twelve. */
    totalPositionCount: number;
    completedPositionCount: number;
  };
  /** The team whose turn it is to choose any available position. */
  selectingTeamId?: string;
  /** Present only while a position is prepared and waiting on its phones. */
  preflight?: LiveSessionUnifiedPreflight;
  /**
   * The team choosing the next challenge, on `challenge_result` (the team the
   * continue hands selection to), `board` and `preflight`. Absent elsewhere.
   */
  pickingTeamId?: string;
  /**
   * The one player who may pick (and then start) it from their phone: the
   * picking team's connected captain, else its players in turn. Present on the
   * same stages as `pickingTeamId`; `null` when nobody on that team is
   * connected, which leaves the big screen's board as the only way.
   */
  picker?: {
    participantId: string;
    teamId: string;
    isCaptain: boolean;
  } | null;
}

/** One team's phones, measured against what the mechanic needs. */
export interface LiveSessionPreflightTeam {
  teamId: string;
  teamName: string;
  connectedCount: number;
  minimum: number;
  maximum?: number;
  ready: boolean;
  participants: Array<{
    participantId: string;
    displayName: string;
    connected: boolean;
  }>;
}

/** Why a prepared challenge cannot start yet. */
export interface LiveSessionPreflightBlocker {
  code: string;
  teamId?: string;
  teamName?: string;
  connectedCount?: number;
  required?: number;
}

/**
 * A board position that has been chosen and is waiting on its phones.
 *
 * Present exactly while the Match is in its `preflight` stage. No runtime exists,
 * no content has been drawn, and the position is still available — so a cancel
 * leaves no trace. Nothing private to a mechanic or a ContentItem appears here.
 */
export interface LiveSessionUnifiedPreflight {
  positionKey: string;
  occurrenceIndex: number;
  slotKey: string;
  worldId: string;
  worldName?: string;
  challengeTypeId: string;
  challengeKey: string;
  challengeName: string;
  description?: string;
  requiresPhones: boolean;
  /** The occurrence's four Scopes, by public name. */
  selectedScopes: LiveSessionMatchScope[];
  /** Absent for a mechanic that needs no phones. */
  join?: {
    joinCode: string;
    /** Relative; the client makes it absolute with its own origin for the QR. */
    joinPath: string;
    expiresAt?: string;
  };
  requirement?: {
    minParticipantsPerTeam: number;
    maxParticipantsPerTeam?: number;
    requiresBothTeams: boolean;
  };
  teams: LiveSessionPreflightTeam[];
  allTeamsReady: boolean;
  /** The single answer the Start button reads. */
  readyToLaunch: boolean;
  blockingReasons: LiveSessionPreflightBlocker[];
  selectingTeamId?: string;
  preparedAt: string;
  /** Present only on the assigned participant's private snapshot. */
  doubleControl?: {
    teamId: string;
    status: 'available' | 'armed';
    assignmentSequence: number;
  };
}

/**
 * One finished challenge, exactly as the server recorded it.
 *
 * Everything the result screen and Match history render comes from here. The
 * winner, the points, and — for Top 5 — the ownership reveal order are all
 * server decisions carried verbatim; a client that recomputed any of them would
 * be able to disagree with the ledger.
 */
export interface LiveSessionChallengeResult {
  id: string;
  positionKey: string;
  occurrenceIndex: number;
  slotKey: string;
  worldId: string;
  worldName?: string;
  challengeTypeId: string;
  challengeKey: string;
  challengeName?: string;
  selectedScopeIds: string[];
  winnerTeamId: string | null;
  /** True when the mechanic declared no winner, so no Match point exists. */
  tie: boolean;
  double: { consumedTeamIds: string[]; appliedTeamId: string | null };
  /**
   * The **Match** points this challenge moved: `+1` to the winner, `0` to the
   * loser, `0` to both on a tie. A Match point means "won a challenge", so this
   * is never a mechanic's internal margin — that is in `details`.
   */
  matchPoints: Array<{ teamId: string; points: number }>;
  /** Mechanic-shaped facts: Top 5 entries and reveal order, RYO item recap… */
  details: Record<string, unknown>;
  startedAt: string;
  completedAt: string;
}

/** A team as the board header shows it: name and current totals. */
export interface LiveSessionMatchTeamStanding {
  teamId: string;
  name: string;
  signedTotal: number;
  displayTotal: number;
}

/** Who holds an end-of-Match title: one player, or a team that had a captain. */
export type LiveSessionMatchTitleHolder =
  | {
      kind: 'player';
      participantId: string;
      name: string;
      avatarKey: string | null;
      teamId: string;
    }
  | { kind: 'team'; teamId: string; name: string };

/** One end-of-Match title (batch 7). Computed server side, display only. */
export interface LiveSessionMatchTitle {
  key: string;
  modeKey: string;
  titleAr: string;
  holder: LiveSessionMatchTitleHolder;
  statAr: string;
  value: number;
}

export interface LiveSessionMatchTitles {
  /** Shown one by one in this order; the MVP is not in this list. */
  awarded: LiveSessionMatchTitle[];
  mvp: {
    holder: LiveSessionMatchTitleHolder;
    correct: number;
    statAr: string;
  } | null;
}

export interface LiveSessionMatchProjection {
  id: string;
  revision: number;
  /**
   * Always `unified_preconfigured`; the only setup mode left. Kept so a client
   * never has to guess which contract the rest of this projection follows.
   */
  setupMode: string;
  status: string;
  stage: LiveSessionMatchStageProjection;
  coinToss: {
    status: 'pending' | 'resolved';
    winnerTeamId?: string;
    firstChooserTeamId?: string;
  };
  unified: LiveSessionUnifiedMatchProjection;
  currentChallenge?: {
    occurrenceIndex: number;
    slotKey: string;
    challengeKey: string;
    runtimeId: string;
    startedAt: string;
    doubledTeamIds: string[];
    /**
     * The World's decorative question backdrop, captured at launch (roadmap
     * §30.22 Track A). Absent when the World has no artwork, which is a normal
     * state: the question is then presented without a backdrop. It is never the
     * question's own media, so a client must not treat it as the stimulus.
     */
    questionBackdropUrl?: string;
  };
  doubles: Array<{
    teamId: string;
    status: 'available' | 'armed' | 'consumed';
  }>;
  scoring: {
    matchTotals: LiveSessionMatchTeamScore[];
    worldSubtotals: LiveSessionMatchTeamScore[];
  };
  /**
   * Both teams with their names and totals, so a board header needs no second
   * lookup to say who is playing and who is leading.
   */
  standings: LiveSessionMatchTeamStanding[];
  /**
   * The result the Match is standing on. Present exactly while the stage is
   * `challenge_result`, so a refresh mid-reveal restores the reveal.
   */
  challengeResult?: LiveSessionChallengeResult;
  /**
   * Every finished challenge, oldest first and append-only. The foundation of
   * Match history: a client never rebuilds this from socket events.
   */
  challengeHistory: LiveSessionChallengeResult[];
  result?: {
    teams: LiveSessionMatchTeamScore[];
    winnerTeamId: string | null;
    tie: boolean;
    worlds: Array<{
      occurrenceIndex: number;
      worldId: string;
      subtotals: LiveSessionMatchTeamScore[];
      completedAt?: string;
    }>;
  };
  /**
   * The end-of-Match titles. `null` until the Match is complete, and for an
   * old Match whose results carry no player data.
   */
  titles: LiveSessionMatchTitles | null;
  availableActions: string[];
}
