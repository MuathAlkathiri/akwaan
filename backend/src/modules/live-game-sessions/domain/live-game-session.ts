import { randomUUID } from 'crypto';
import { LiveGameModeRules } from './live-game-mode.registry';
import {
  LiveSessionDomainError,
  StaleLiveSessionRevisionError,
  LiveSessionForbiddenError,
} from './live-session.errors';
import {
  participantIsAbsent,
  ParticipantPresenceProjection,
} from './participant-presence';
import {
  PlayerAvatarKey,
  firstFreeAvatar,
  isPlayerAvatarKey,
} from './player-avatars';
import { TeamClock, TeamClockState } from './team-clock';
import {
  PHONES_TEAM_CAPACITY,
  PHONES_TEAM_NAMES,
} from './phones-session-limits';
import { normaliseTeamName, TEAM_NAME_MAX_LENGTH } from './team-names';

export type LiveSessionStatus =
  | 'waiting'
  | 'ready'
  | 'active'
  | 'paused'
  | 'finished'
  | 'cancelled'
  | 'expired';

export interface LiveSessionTeamState {
  id: string;
  name: string;
  active: boolean;
  /**
   * Which colour this team wears, as an id from the client's team palette.
   *
   * Held here rather than resolved per device because both clients — the shared
   * screen and every phone — have to agree on it. A colour chosen locally would
   * make one team green on the TV and violet in someone's hand. The server keeps the
   * id opaque: it is presentation the host chose, not a rule the server enforces.
   *
   * Optional so sessions created before the pick existed, and sessions derived from
   * a parent game, still restore; the client falls back to its own default.
   */
  colorId?: string;
  /**
   * The team's lobby captain, if the host named one.
   *
   * Set only in the lobby and therefore locked once the Match starts. When set,
   * the captain takes every single-submitter team action while connected; when
   * absent the team's actions rotate over the whole roster. Cleared whenever the
   * captain leaves the team or the room, so it always names a current member.
   */
  captainParticipantId?: string;
  clock: TeamClockState;
}

export interface LiveSessionParticipantState {
  id: string;
  actorId?: string;
  displayName: string;
  normalizedDisplayName: string;
  /**
   * Which character this player is, from `player-avatars.ts`.
   *
   * Optional because a controller has none and because sessions created before
   * characters existed still restore; a player enrolled today always has one.
   */
  avatarKey?: PlayerAvatarKey;
  role: 'controller' | 'team-player' | 'observer';
  teamId?: string;
  reconnectTokenHash?: string;
  ready: boolean;
  joinedAt: Date;
  /**
   * Presence, merged in when the session is read and never written back.
   *
   * These three are a *projection* of `live_session_presence`, not aggregate
   * state: the repository hydrates them on load and strips them on save, so a
   * gameplay save carrying a stale copy cannot revert a newer connection. See
   * `participant-presence.ts` for why they cannot live in the persisted blob.
   */
  connected: boolean;
  connectedDeviceCount: number;
  lastSeenAt: Date;
  credentialVersion: number;
  removedAt?: Date;
  joinRequestId?: string;
  device?: {
    label?: string;
    platform?: string;
  };
}

export interface LiveSessionTurnState {
  sequence: number;
  teamId: string;
  startedAt: Date;
  endedAt?: Date;
  transitionReason: string;
}

export interface LiveSessionResultState {
  reason: string;
  winnerTeamId?: string;
  finishedAt: Date;
  metadata?: Record<string, string | number | boolean>;
}

export interface LiveGameSessionState {
  id: string;
  parentGameId?: string;
  parentGameQuestionId?: string;
  modeKey: string;
  modeVersion: number;
  status: LiveSessionStatus;
  controllerActorId: string;
  teams: LiveSessionTeamState[];
  participants: LiveSessionParticipantState[];
  activeTeamId?: string;
  currentRound: number;
  currentTurn?: LiveSessionTurnState;
  turnHistory: LiveSessionTurnState[];
  processedCommandIds: string[];
  createdAt: Date;
  startedAt?: Date;
  countdownEndsAt?: Date;
  lastTransitionAt: Date;
  expiresAt: Date;
  revision: number;
  result?: LiveSessionResultState;
  /**
   * The game the host opened after this one, so the phones still sitting in
   * this room can move across without scanning a new code. Set on the old
   * session only; see `linkNextSession`.
   */
  nextSessionId?: string;
  /** The game whose players this session took over, if any. */
  previousSessionId?: string;
  /**
   * `phones` when the players' phones are the only screens («أكوان مصغّر»,
   * owner 2026-12-30). Absent: there is a TV, as in every session before it.
   */
  screens?: 'phones';
  /** On phones alone: the first player in, who does what the host does. */
  hostParticipantId?: string;
}

const terminalStatuses: LiveSessionStatus[] = [
  'finished',
  'cancelled',
  'expired',
];
const MAX_TURN_HISTORY = 100;
const MAX_COMMAND_HISTORY = 100;

export class LiveGameSession {
  private constructor(
    private readonly state: LiveGameSessionState,
    private readonly rules: LiveGameModeRules,
  ) {}

  static create(input: {
    id?: string;
    parentGameId?: string;
    parentGameQuestionId?: string;
    controllerActorId: string;
    controllerDisplayName: string;
    teamNames: string[];
    /** Positional, aligned with `teamNames`; absent entries take the client default. */
    teamColorIds?: string[];
    reconnectTokenHash: string;
    rules: LiveGameModeRules;
    now: Date;
    screens?: 'phones';
  }): LiveGameSession {
    if (
      input.teamNames.length < input.rules.minimumTeamCount ||
      input.teamNames.length > input.rules.maximumTeamCount
    ) {
      throw new LiveSessionDomainError(
        'INVALID_TEAM_COUNT',
        `Mode requires ${input.rules.minimumTeamCount}-${input.rules.maximumTeamCount} teams`,
      );
    }
    const names = input.teamNames.map((name) => name.trim());
    if (names.some((name) => name.length === 0)) {
      throw new LiveSessionDomainError(
        'INVALID_TEAM_NAME',
        'Team names cannot be empty',
      );
    }
    const id = input.id ?? randomUUID();
    return new LiveGameSession(
      {
        id,
        parentGameId: input.parentGameId,
        parentGameQuestionId: input.parentGameQuestionId,
        modeKey: input.rules.key,
        modeVersion: input.rules.version,
        status: 'waiting',
        controllerActorId: input.controllerActorId,
        teams: names.map((name, index) => ({
          id: randomUUID(),
          name,
          active: true,
          ...(input.teamColorIds?.[index]
            ? { colorId: input.teamColorIds[index] }
            : {}),
          clock: TeamClock.create(
            input.rules.initialTeamDurationMs,
          ).serialize(),
        })),
        participants: [
          {
            id: randomUUID(),
            actorId: input.controllerActorId,
            displayName: input.controllerDisplayName,
            normalizedDisplayName: input.controllerDisplayName
              .trim()
              .toLocaleLowerCase(),
            role: 'controller',
            reconnectTokenHash: input.reconnectTokenHash,
            ready: true,
            joinedAt: input.now,
            connected: false,
            connectedDeviceCount: 0,
            lastSeenAt: input.now,
            credentialVersion: 1,
          },
        ],
        currentRound: 1,
        turnHistory: [],
        processedCommandIds: [],
        createdAt: input.now,
        lastTransitionAt: input.now,
        expiresAt: new Date(input.now.getTime() + input.rules.expirationMs),
        revision: 0,
        ...(input.screens ? { screens: input.screens } : {}),
      },
      input.rules,
    );
  }

  static restore(
    state: LiveGameSessionState,
    rules: LiveGameModeRules,
  ): LiveGameSession {
    return new LiveGameSession(
      {
        ...state,
        createdAt: new Date(state.createdAt),
        startedAt: state.startedAt ? new Date(state.startedAt) : undefined,
        countdownEndsAt: state.countdownEndsAt
          ? new Date(state.countdownEndsAt)
          : undefined,
        lastTransitionAt: new Date(state.lastTransitionAt),
        expiresAt: new Date(state.expiresAt),
        teams: state.teams.map((team) => ({
          ...team,
          clock: TeamClock.restore(team.clock).serialize(),
        })),
        participants: state.participants.map((participant) => ({
          ...participant,
          normalizedDisplayName:
            participant.normalizedDisplayName ??
            participant.displayName.trim().toLocaleLowerCase(),
          ready: participant.ready ?? participant.role === 'controller',
          joinedAt: participant.joinedAt
            ? new Date(participant.joinedAt)
            : new Date(state.createdAt),
          // Presence is stripped before persistence, so a document restored
          // from Mongo carries none of it. `restore` also backs `serialize()`,
          // which runs on an already-hydrated aggregate — hence preserve what
          // is there rather than resetting it.
          connected: participant.connected ?? false,
          connectedDeviceCount: participant.connectedDeviceCount ?? 0,
          lastSeenAt: participant.lastSeenAt
            ? new Date(participant.lastSeenAt)
            : new Date(participant.joinedAt ?? state.createdAt),
          credentialVersion: participant.credentialVersion ?? 1,
          removedAt: participant.removedAt
            ? new Date(participant.removedAt)
            : undefined,
        })),
        currentTurn: state.currentTurn
          ? LiveGameSession.cloneTurn(state.currentTurn)
          : undefined,
        turnHistory: state.turnHistory.map(LiveGameSession.cloneTurn),
        result: state.result
          ? { ...state.result, finishedAt: new Date(state.result.finishedAt) }
          : undefined,
      },
      rules,
    );
  }

  get id(): string {
    return this.state.id;
  }

  get revision(): number {
    return this.state.revision;
  }

  get modeKey(): string {
    return this.state.modeKey;
  }

  get controllerActorId(): string {
    return this.state.controllerActorId;
  }

  /** Whether the players' phones are the only screens. */
  get onPhonesOnly(): boolean {
    return this.state.screens === 'phones';
  }

  get hostParticipantId(): string | undefined {
    return this.state.hostParticipantId;
  }

  get nextSessionId(): string | undefined {
    return this.state.nextSessionId;
  }

  get previousSessionId(): string | undefined {
    return this.state.previousSessionId;
  }

  get lastTransitionAt(): Date {
    return this.state.lastTransitionAt;
  }

  /** Players still seated here, the people a next game would take over. */
  activeTeamPlayers(): LiveSessionParticipantState[] {
    return this.state.participants.filter(
      (participant) =>
        participant.role === 'team-player' && !participant.removedAt,
    );
  }

  /** The team's position, which is how a next game finds the same side. */
  teamIndexOf(teamId: string | undefined): number {
    if (!teamId) return -1;
    return this.state.teams.findIndex((team) => team.id === teamId);
  }

  teamIdAt(index: number): string | undefined {
    if (index < 0) return undefined;
    const team = this.state.teams[index];
    return team?.active ? team.id : undefined;
  }

  captainOf(teamId: string | undefined): string | undefined {
    if (!teamId) return undefined;
    return this.state.teams.find((team) => team.id === teamId)
      ?.captainParticipantId;
  }

  /**
   * Points this game at the one the host opened after it.
   *
   * Allowed in any status, a finished game included: that is the usual case,
   * and a game the host walked away from mid-way is the other. It changes no
   * play, so it does not go through the status rules; the revision moves so
   * every phone in the room refetches and sees where to go. The latest game
   * wins if the host opens more than one.
   */
  linkNextSession(nextSessionId: string, now: Date): boolean {
    if (nextSessionId === this.state.id) {
      throw new LiveSessionDomainError(
        'INVALID_NEXT_SESSION',
        'A game cannot follow itself',
      );
    }
    if (this.state.nextSessionId === nextSessionId) return false;
    this.state.nextSessionId = nextSessionId;
    this.state.lastTransitionAt = now;
    this.state.revision += 1;
    return true;
  }

  /** Records which game this one took its players from. Set once. */
  markTakesPlayersFrom(previousSessionId: string, now: Date): boolean {
    if (previousSessionId === this.state.id) {
      throw new LiveSessionDomainError(
        'INVALID_NEXT_SESSION',
        'A game cannot follow itself',
      );
    }
    if (this.state.previousSessionId) return false;
    this.state.previousSessionId = previousSessionId;
    this.state.lastTransitionAt = now;
    this.state.revision += 1;
    return true;
  }

  isDuplicate(commandId: string): boolean {
    return this.state.processedCommandIds.includes(commandId);
  }

  assertRevision(expectedRevision: number): void {
    if (expectedRevision !== this.state.revision) {
      throw new StaleLiveSessionRevisionError(
        expectedRevision,
        this.state.revision,
      );
    }
  }

  markReady(now: Date): void {
    this.assertStatus(['waiting'], now);
    if (this.state.teams.filter((team) => team.active).length < 2) {
      throw new LiveSessionDomainError(
        'SESSION_NOT_READY',
        'At least two active teams are required',
      );
    }
    const players = this.state.participants.filter(
      (participant) =>
        participant.role === 'team-player' && !participant.removedAt,
    );
    if (
      players.length > 0 &&
      this.state.teams
        .filter((team) => team.active)
        .some(
          (team) =>
            players.filter(
              (participant) =>
                participant.teamId === team.id && participant.ready,
            ).length < this.rules.readyPlayersRequiredPerTeam,
        )
    ) {
      throw new LiveSessionDomainError(
        'SESSION_NOT_READY',
        'Every active team requires a ready participant',
      );
    }
    this.transitionTo('ready', now);
  }

  beginCountdown(now: Date, durationMs: number): void {
    this.markReady(now);
    this.state.countdownEndsAt = new Date(now.getTime() + durationMs);
  }

  cancelCountdown(now: Date): void {
    this.assertStatus(['ready'], now);
    this.state.countdownEndsAt = undefined;
    this.transitionTo('waiting', now);
  }

  /**
   * The statuses a session accepts new participants in.
   *
   * A unified Match starts its session before anybody is in the room — phones are
   * invited later, at the preflight of the first challenge that needs them — so an
   * `active` session must stay joinable. Bomb mode is unchanged: it hands out its
   * private roles at the start and cannot absorb a latecomer.
   *
   * This is the single expression of the rule; join access and code resolution ask
   * it rather than restating a status list.
   */
  static joinableStatuses(modeKey: string): LiveSessionStatus[] {
    return modeKey === 'bomb' ? ['waiting'] : ['waiting', 'ready', 'active'];
  }

  /**
   * On phones alone the room closes when the game begins: nobody there can let
   * a latecomer in, and the sides are what the players agreed on.
   */
  private statusesToEnrol(): LiveSessionStatus[] {
    return LiveGameSession.joinableStatuses(this.state.modeKey).filter(
      (status) => !(this.onPhonesOnly && status === 'active'),
    );
  }

  /** On phones alone: the game is on, so its link opens nothing any more. */
  get closedToNewPhones(): boolean {
    return (
      this.onPhonesOnly && ['active', 'paused'].includes(this.state.status)
    );
  }

  /**
   * Whether this session would accept a new participant right now.
   *
   * It consults expiry as well as status, which it did not before: nothing
   * touches an abandoned session, so its stored status stays whatever it was
   * when somebody last did. A room that timed out overnight went on telling
   * phones to come in, and the enrolment refused them only after they had
   * picked a character and typed a name.
   */
  acceptsNewParticipants(now: Date): boolean {
    if (!this.statusesToEnrol().includes(this.state.status)) return false;
    return now.getTime() < this.effectiveExpiry().getTime();
  }

  /**
   * When this session stops being joinable.
   *
   * A room nobody has joined gets the shorter of the two budgets: holding a
   * live join code for a day on behalf of a gathering that never happened
   * serves nobody. One player is enough to make it a room in use, and the
   * ordinary cap takes over.
   */
  private effectiveExpiry(): Date {
    const joined = this.state.participants.some(
      (participant) =>
        participant.role === 'team-player' && !participant.removedAt,
    );
    if (joined) return this.state.expiresAt;
    const unjoined = new Date(
      this.state.createdAt.getTime() + this.rules.unjoinedExpirationMs,
    );
    return unjoined < this.state.expiresAt ? unjoined : this.state.expiresAt;
  }

  /**
   * Lets a player who lost their phone's credential take their own place back.
   *
   * Typing the name again is the claim «I am that person», not a request for a
   * new seat, so this returns the SAME participant: same id, same team, same
   * score, same turn. Nothing about them is reset. The credential version is
   * raised so the lost credential cannot come back and contend for the seat.
   *
   * The name is only released while its holder is absent. Someone actually
   * playing keeps it, and the caller still refuses the join.
   */
  reclaimParticipantByName(input: {
    displayName: string;
    joinRequestId: string;
    now: Date;
  }): LiveSessionParticipantState | undefined {
    // One link and two strangers' phones: a typed name proves nothing here, and
    // the seat it would open is a whole side. A phone returns by its credential.
    if (this.onPhonesOnly) return undefined;
    const normalizedDisplayName = input.displayName.trim().toLocaleLowerCase();
    const holder = this.state.participants.find(
      (participant) =>
        !participant.removedAt &&
        participant.role === 'team-player' &&
        participant.normalizedDisplayName === normalizedDisplayName,
    );
    if (!holder) return undefined;
    if (!participantIsAbsent(holder, input.now)) return undefined;

    holder.credentialVersion += 1;
    holder.joinRequestId = input.joinRequestId;
    holder.lastSeenAt = input.now;
    holder.ready = false;
    this.state.lastTransitionAt = input.now;
    return holder;
  }

  enrollParticipant(input: {
    id?: string;
    displayName: string;
    teamId?: string;
    /** The character the player asked for; the first free one when absent. */
    avatarKey?: string;
    role: 'team-player' | 'observer';
    joinRequestId: string;
    device?: { label?: string; platform?: string };
    now: Date;
  }): LiveSessionParticipantState {
    if (this.closedToNewPhones) {
      throw new LiveSessionDomainError(
        'SESSION_STARTED',
        'The game in this room has already begun',
      );
    }
    this.assertStatus(this.statusesToEnrol(), input.now);
    const duplicate = this.state.participants.find(
      (participant) =>
        participant.joinRequestId === input.joinRequestId &&
        !participant.removedAt,
    );
    if (duplicate) return duplicate;
    const normalizedDisplayName = input.displayName.trim().toLocaleLowerCase();
    if (
      this.state.participants.some(
        (participant) =>
          !participant.removedAt &&
          participant.normalizedDisplayName === normalizedDisplayName,
      )
    ) {
      throw new LiveSessionDomainError(
        'DISPLAY_NAME_TAKEN',
        'Display name is already in use',
      );
    }
    if (input.teamId) this.requireTeam(input.teamId);
    if (this.onPhonesOnly) this.assertPhonesTeamHasRoom(input.teamId);
    const avatarKey = this.resolveAvatar(input.avatarKey);
    const participant: LiveSessionParticipantState = {
      id: input.id ?? randomUUID(),
      displayName: input.displayName.trim(),
      normalizedDisplayName,
      ...(avatarKey ? { avatarKey } : {}),
      role: input.role,
      teamId: input.teamId,
      ready: false,
      joinedAt: input.now,
      connected: false,
      connectedDeviceCount: 0,
      lastSeenAt: input.now,
      credentialVersion: 1,
      joinRequestId: input.joinRequestId,
      device: input.device,
    };
    this.state.participants.push(participant);
    this.state.lastTransitionAt = input.now;
    if (this.onPhonesOnly && participant.role === 'team-player') {
      this.state.hostParticipantId ??= participant.id;
      this.nameSidesByPlayers();
    }
    return participant;
  }

  /** On phones alone: whether no side has more than one player. */
  get onePlayerASide(): boolean {
    return this.state.teams.every(
      (team) => this.playersOn(team.id).length <= 1,
    );
  }

  private playersOn(teamId: string): LiveSessionParticipantState[] {
    return this.activeTeamPlayers().filter(
      (player) => player.teamId === teamId,
    );
  }

  /**
   * What a room with no TV calls its sides, after every change of who is in it.
   *
   * One against one, a side is its player: it carries their name and has no
   * captain. From three players on the sides are teams, each led by whoever
   * came in first. A name or a captain is settled before the game begins and
   * never after: nobody joins or moves once it has.
   */
  private nameSidesByPlayers(): void {
    const onePlayerASide = this.onePlayerASide;
    this.state.teams.forEach((team, index) => {
      const players = this.playersOn(team.id);
      if (!onePlayerASide) {
        team.name = PHONES_TEAM_NAMES[index] ?? team.name;
        if (!players.some(({ id }) => id === team.captainParticipantId)) {
          team.captainParticipantId = players[0]?.id;
        }
        if (!team.captainParticipantId) delete team.captainParticipantId;
        return;
      }
      delete team.captainParticipantId;
      if (players[0]) {
        team.name = [...normaliseTeamName(players[0].displayName)]
          .slice(0, TEAM_NAME_MAX_LENGTH)
          .join('');
      }
    });
  }

  /**
   * On phones alone: whose screens a challenge waits for before its clock. A
   * player who is away does not hold up a side that has somebody here; a side
   * with nobody is waited for, as one against one always was.
   */
  phonesToWaitFor(): LiveSessionParticipantState[] {
    return this.activeTeamPlayers().filter(
      (player) =>
        player.connected ||
        !this.playersOn(player.teamId ?? '').some((mate) => mate.connected),
    );
  }

  private assertPhonesTeamHasRoom(teamId: string | undefined): void {
    const full = (id: string) =>
      this.playersOn(id).length >= PHONES_TEAM_CAPACITY;
    if (this.state.teams.every((team) => full(team.id))) {
      throw new LiveSessionDomainError(
        'SESSION_FULL',
        'Session participant capacity has been reached',
      );
    }
    if (teamId && full(teamId)) {
      throw new LiveSessionDomainError(
        'TEAM_FULL',
        'Selected team capacity has been reached',
      );
    }
  }

  /**
   * The character this player will wear.
   *
   * A requested one must be free: the shape is the only thing telling two
   * players on one team apart, so handing out a duplicate would quietly undo
   * the point of having characters at all. With none requested the first free
   * one is assigned, so a player who just wants to play never picks.
   */
  private resolveAvatar(requested?: string): PlayerAvatarKey | undefined {
    const taken = this.state.participants
      .filter((participant) => !participant.removedAt)
      .map((participant) => participant.avatarKey);
    if (requested === undefined) return firstFreeAvatar(taken);
    if (!isPlayerAvatarKey(requested)) {
      throw new LiveSessionDomainError(
        'UNKNOWN_AVATAR',
        'That character does not exist',
      );
    }
    if (taken.includes(requested)) {
      throw new LiveSessionDomainError(
        'AVATAR_TAKEN',
        'Another player is already that character',
      );
    }
    return requested;
  }

  participantById(participantId: string): LiveSessionParticipantState {
    const participant = this.state.participants.find(
      (candidate) => candidate.id === participantId,
    );
    if (!participant) {
      throw new LiveSessionDomainError(
        'UNKNOWN_PARTICIPANT',
        'Participant does not belong to this session',
      );
    }
    return participant;
  }

  setParticipantReady(participantId: string, ready: boolean, now: Date): void {
    this.assertStatus(
      this.state.modeKey === 'bomb' ? ['waiting'] : ['waiting', 'ready'],
      now,
    );
    const participant = this.activeParticipant(participantId);
    if (participant.role !== 'team-player' || !participant.teamId) {
      throw new LiveSessionDomainError(
        'PARTICIPANT_CANNOT_READY',
        'Only assigned team players can change readiness',
      );
    }
    participant.ready = ready;
    participant.lastSeenAt = now;
    this.state.lastTransitionAt = now;
  }

  assignParticipantTeam(
    participantId: string,
    teamId: string,
    now: Date,
  ): void {
    this.assertStatus(
      this.state.modeKey === 'bomb' ? ['waiting'] : ['waiting', 'ready'],
      now,
    );
    const participant = this.activeParticipant(participantId);
    this.requireTeam(teamId);
    if (participant.role !== 'team-player') {
      throw new LiveSessionDomainError(
        'PARTICIPANT_NOT_TEAM_PLAYER',
        'Only team players may be assigned to teams',
      );
    }
    if (this.onPhonesOnly && participant.teamId !== teamId) {
      // One against one there is no other side to go to: it is somebody.
      if (this.activeTeamPlayers().length <= 2) {
        throw new LiveSessionForbiddenError();
      }
      if (this.playersOn(teamId).length >= PHONES_TEAM_CAPACITY) {
        throw new LiveSessionDomainError(
          'TEAM_FULL',
          'Selected team capacity has been reached',
        );
      }
    }
    if (participant.teamId !== teamId) this.clearCaptaincy(participantId);
    participant.teamId = teamId;
    participant.ready = false;
    participant.lastSeenAt = now;
    if (this.onPhonesOnly) this.nameSidesByPlayers();
    this.state.lastTransitionAt = now;
  }

  /**
   * The host moving a player to the other team once the Match is running.
   *
   * Its own command, so the lobby's window stays the only one a player's
   * «بدّل فريقك» can reach. When a move is safe is the Match's to say: this
   * session cannot see whether a challenge is in play. The side that loses the
   * player must still have a phone here, or it could not play on.
   */
  moveParticipantDuringMatch(
    participantId: string,
    teamId: string,
    now: Date,
  ): void {
    this.assertStatus(['active'], now);
    const participant = this.activeParticipant(participantId);
    this.requireTeam(teamId);
    // Nobody hosts a room with no TV: its sides are settled before the game.
    if (this.onPhonesOnly) throw new LiveSessionForbiddenError();
    if (participant.role !== 'team-player' || !participant.teamId) {
      throw new LiveSessionDomainError(
        'PARTICIPANT_NOT_TEAM_PLAYER',
        'Only team players may be assigned to teams',
      );
    }
    if (participant.teamId === teamId) return;
    const stays = this.state.participants.some(
      (other) =>
        other.id !== participantId &&
        other.role === 'team-player' &&
        !other.removedAt &&
        other.teamId === participant.teamId &&
        other.connected,
    );
    if (!stays) {
      throw new LiveSessionDomainError(
        'TEAM_WOULD_BE_EMPTY',
        'The team would be left with no connected player',
      );
    }
    this.clearCaptaincy(participantId);
    participant.teamId = teamId;
    this.state.lastTransitionAt = now;
  }

  /**
   * Names a team's captain, or clears it with `undefined`.
   *
   * Allowed mid-Match, not only in the lobby. The captain used to be locked
   * once play began, and that lock produced the worst failure this project has
   * seen in a real room: on 2026-11-21 a team's captain left mid-match, the
   * host could not name a replacement, and the team could not act at all for
   * the rest of the challenge. The host owns the room, so the host must be able
   * to move the armband.
   *
   * The captain must be a current team player on that team. Changing it mid-
   * challenge also moves whatever action that team currently holds — see
   * `retargetRotationCaptain`; the session alone cannot do that, because the
   * live rotation lives in the gameplay runtime.
   */
  setTeamCaptain(
    teamId: string,
    participantId: string | undefined,
    now: Date,
  ): void {
    this.assertStatus(
      this.state.modeKey === 'bomb'
        ? ['waiting', 'active']
        : ['waiting', 'ready', 'active'],
      now,
    );
    const team = this.requireTeam(teamId);
    if (participantId === undefined) {
      delete team.captainParticipantId;
      this.state.lastTransitionAt = now;
      return;
    }
    const participant = this.activeParticipant(participantId);
    if (participant.role !== 'team-player' || participant.teamId !== teamId) {
      throw new LiveSessionDomainError(
        'CAPTAIN_NOT_ON_TEAM',
        'A captain must be a player on that team',
      );
    }
    team.captainParticipantId = participantId;
    this.state.lastTransitionAt = now;
  }

  /**
   * The host renaming a team. Every team starts as «الفريق الأول» / «الفريق
   * الثاني»; the room may give it its own name at any point before the session
   * ends. Names are read live from here by every screen, so a rename shows
   * everywhere at once. Two teams may not share a name — the score would stop
   * saying who is who. Invisible format characters are stripped before either
   * check (`normaliseTeamName`).
   */
  renameTeam(teamId: string, name: string, now: Date): void {
    this.assertNotTerminal();
    const team = this.requireTeam(teamId);
    const trimmed = normaliseTeamName(name);
    if (trimmed.length === 0 || [...trimmed].length > TEAM_NAME_MAX_LENGTH) {
      throw new LiveSessionDomainError(
        'INVALID_TEAM_NAME',
        `A team name must be 1–${TEAM_NAME_MAX_LENGTH} characters`,
      );
    }
    const clash = this.state.teams.some(
      (other) =>
        other.id !== teamId && normaliseTeamName(other.name) === trimmed,
    );
    if (clash) {
      throw new LiveSessionDomainError(
        'TEAM_NAME_TAKEN',
        'The other team already has this name',
      );
    }
    if (team.name === trimmed) return;
    team.name = trimmed;
    this.state.lastTransitionAt = now;
  }

  removeParticipant(participantId: string, now: Date): void {
    this.assertNotTerminal();
    const participant = this.activeParticipant(participantId);
    if (participant.role === 'controller') {
      throw new LiveSessionDomainError(
        'CONTROLLER_CANNOT_BE_REMOVED',
        'The session controller cannot be removed',
      );
    }
    participant.removedAt = now;
    participant.ready = false;
    this.clearCaptaincy(participantId);
    // No presence write here. Removal is enforced by `removedAt` and the bumped
    // credential — which every reader already honours — and the socket this
    // participant still holds clears its own presence entry when it closes.
    participant.credentialVersion += 1;
    this.state.lastTransitionAt = now;
  }

  revokeParticipantCredential(participantId: string, now: Date): number {
    const participant = this.activeParticipant(participantId);
    participant.credentialVersion += 1;
    this.state.lastTransitionAt = now;
    return participant.credentialVersion;
  }

  start(now: Date): void {
    this.assertStatus(['ready'], now);
    this.state.startedAt = now;
    this.state.countdownEndsAt = undefined;
    this.transitionTo('active', now);
  }

  /**
   * Starts the session the way the waiting room starts it.
   *
   * `markReady` wants a ready player on every side, and the waiting room has no
   * way to produce one: nobody presses «جاهز» any more, and a side is allowed to
   * sit empty because the QR stays up on the challenge screen for whoever is
   * late. Gating on readiness meant the host could only cancel as soon as the
   * first player arrived.
   *
   * So this asks nothing about readiness and keeps the one guard that is still
   * real: a match needs two sides. A side with nobody on it blocks the
   * challenge's own start button, which is where that block belongs.
   */
  begin(now: Date): void {
    this.assertStatus(['waiting', 'ready'], now);
    if (this.state.teams.filter((team) => team.active).length < 2) {
      throw new LiveSessionDomainError(
        'SESSION_NOT_READY',
        'At least two active teams are required',
      );
    }
    this.state.startedAt = now;
    this.state.countdownEndsAt = undefined;
    this.transitionTo('active', now);
  }

  pause(now: Date): void {
    this.assertStatus(['active'], now);
    this.stopActiveClock(now);
    this.transitionTo('paused', now);
  }

  resume(now: Date): void {
    this.assertStatus(['paused'], now);
    this.transitionTo('active', now);
    if (this.state.activeTeamId) {
      const clock = this.clockFor(this.state.activeTeamId);
      clock.resume(now);
      this.requireTeam(this.state.activeTeamId).clock = clock.serialize();
    }
  }

  /**
   * `clockStartsAt`, when later than `now`, gives the team the turn now and
   * starts its clock burning only then (القنبلة's count before the first
   * question). The clock reads as running with a future `startedAt`; nothing is
   * consumed before it, and its expiry is that instant plus the budget.
   */
  startTurn(
    teamId: string,
    reason: string,
    now: Date,
    clockStartsAt?: Date,
  ): void {
    this.assertStatus(['active'], now);
    if (this.state.currentTurn && !this.state.currentTurn.endedAt) {
      throw new LiveSessionDomainError(
        'TURN_ALREADY_ACTIVE',
        'End or switch the active turn before starting another',
      );
    }
    this.activateTeam(teamId, reason, now, clockStartsAt);
  }

  pauseTurn(now: Date): void {
    this.assertStatus(['active'], now);
    if (!this.state.activeTeamId) {
      throw new LiveSessionDomainError('NO_ACTIVE_TURN', 'No turn is active');
    }
    this.stopActiveClock(now);
  }

  /**
   * `startsAt`, when later than `now`, restarts a clock that had not begun
   * burning when it was paused (القنبلة's count before the first question).
   */
  resumeTurn(now: Date, startsAt?: Date): void {
    this.assertStatus(['active'], now);
    const teamId = this.requireActiveTeam();
    const clock = this.clockFor(teamId);
    clock.resume(startsAt && startsAt > now ? startsAt : now);
    this.requireTeam(teamId).clock = clock.serialize();
    this.state.lastTransitionAt = now;
  }

  endTurn(reason: string, now: Date): void {
    this.assertStatus(['active'], now);
    this.requireActiveTeam();
    this.stopActiveClock(now);
    if (this.state.currentTurn) {
      this.state.currentTurn.endedAt = now;
      this.state.currentTurn.transitionReason = reason;
      const historyTurn = this.state.turnHistory.find(
        (turn) => turn.sequence === this.state.currentTurn?.sequence,
      );
      if (historyTurn) {
        historyTurn.endedAt = now;
        historyTurn.transitionReason = reason;
      }
    }
    this.state.activeTeamId = undefined;
    this.state.lastTransitionAt = now;
  }

  /** `clockStartsAt`, when later than `now`, holds the new clock until then. */
  switchTurn(
    teamId: string | undefined,
    reason: string,
    now: Date,
    clockStartsAt?: Date,
  ): void {
    this.assertStatus(['active'], now);
    const currentTeamId = this.requireActiveTeam();
    this.endTurn(reason, now);
    const nextTeamId = teamId ?? this.nextEligibleTeamId(currentTeamId);
    this.activateTeam(nextTeamId, reason, now, clockStartsAt);
  }

  /** `clockStartsAt`, when later than `now`, holds a running clock until then. */
  adjustActiveTeamTime(
    deltaMs: number,
    now: Date,
    clockStartsAt?: Date,
  ): number {
    this.assertStatus(['active'], now);
    const teamId = this.requireActiveTeam();
    const clock = this.clockFor(teamId);
    clock.adjust(deltaMs, now);
    if (clockStartsAt && clockStartsAt > now && clock.serialize().running) {
      clock.pause(now);
      clock.start(clockStartsAt);
    }
    this.requireTeam(teamId).clock = clock.serialize();
    this.state.lastTransitionAt = now;
    return clock.remainingMs(now);
  }

  /**
   * Hands team-turn ownership back when a challenge is over.
   *
   * A Match outlives its challenges, but only some mechanics take a turn:
   * القنبلة and أفضل 5 drive `activeTeamId`, مين أقرب and اقرأ خصمك never touch
   * it. Nothing used to give that ownership back, so a session that had once
   * played a turn-driving challenge carried an open turn for the rest of the
   * Match, and the next القنبلة met `allocateChallengeTeamClocks` with a turn
   * still active and was refused — the whole sequential-launch bug.
   *
   * Idempotent by design. Returning to the board must not depend on which
   * mechanic just finished, so releasing nothing is a normal outcome and is
   * reported as `false` rather than raised.
   */
  releaseChallengeTurn(reason: string, now: Date): boolean {
    if (this.state.status !== 'active' || !this.state.activeTeamId) {
      return false;
    }
    // `endTurn` stops the active clock and clears the active team together,
    // which is exactly the neutral state the next challenge expects.
    this.endTurn(reason, now);
    return true;
  }

  /**
   * Allocates the clocks for a newly launched timed challenge.
   *
   * Unified Match sessions outlive individual challenges and therefore start
   * with generic session clocks. A mechanic may establish its own canonical
   * budget only before its turn begins; handoffs can never call this seam.
   */
  allocateChallengeTeamClocks(allocatedMs: number, now: Date): void {
    this.assertStatus(['active'], now);
    if (
      this.state.activeTeamId ||
      this.state.teams.some((team) => team.clock.running)
    ) {
      throw new LiveSessionDomainError(
        'ACTIVE_CLOCK_CANNOT_BE_REALLOCATED',
        'Challenge clocks can only be allocated before a team turn starts',
      );
    }
    this.state.teams = this.state.teams.map((team) => ({
      ...team,
      clock: TeamClock.create(allocatedMs).serialize(),
    }));
    this.state.lastTransitionAt = now;
  }

  finish(
    reason: string,
    winnerTeamId: string | undefined,
    metadata: Record<string, string | number | boolean> | undefined,
    now: Date,
  ): void {
    this.assertStatus(['active', 'paused'], now);
    if (winnerTeamId) this.requireTeam(winnerTeamId);
    this.stopActiveClock(now);
    this.state.result = {
      reason,
      winnerTeamId,
      finishedAt: now,
      metadata,
    };
    this.transitionTo('finished', now);
  }

  cancel(now: Date): void {
    this.assertNotTerminal();
    this.stopActiveClock(now);
    this.transitionTo('cancelled', now);
  }

  /**
   * Rotates the participant's reconnect token.
   *
   * Only the token, which is durable identity the aggregate genuinely owns.
   * It used to also assert `connected = true`, which was a guess: holding a
   * valid reconnect token says the participant may come back, not that a socket
   * is open right now. The socket layer reports that, and the presence store
   * records it.
   */
  reconnectParticipant(
    actorId: string,
    reconnectTokenHash: string,
    now: Date,
  ): void {
    const participant = this.participantForActor(actorId);
    participant.reconnectTokenHash = reconnectTokenHash;
    this.state.lastTransitionAt = now;
  }

  /**
   * Merges observed presence onto the participants for readers.
   *
   * Called by the repository right after restoring, and by nothing else. There
   * is no inverse: presence never travels back out through a save.
   */
  applyPresence(
    presence: ReadonlyMap<string, ParticipantPresenceProjection>,
  ): void {
    for (const participant of this.state.participants) {
      const observed = participant.removedAt
        ? undefined
        : presence.get(participant.id);
      participant.connected = observed?.connected ?? false;
      participant.connectedDeviceCount = observed?.connectedDeviceCount ?? 0;
      if (observed?.lastSeenAt) participant.lastSeenAt = observed.lastSeenAt;
    }
  }

  completeCommand(commandId: string, now: Date): void {
    this.state.processedCommandIds.push(commandId);
    this.state.processedCommandIds =
      this.state.processedCommandIds.slice(-MAX_COMMAND_HISTORY);
    this.state.revision += 1;
    this.state.lastTransitionAt = now;
  }

  serialize(): LiveGameSessionState {
    return LiveGameSession.restore(this.state, this.rules).state;
  }

  private activateTeam(
    teamId: string,
    reason: string,
    now: Date,
    clockStartsAt?: Date,
  ): void {
    const team = this.requireTeam(teamId);
    const clock = TeamClock.restore(team.clock);
    // Eligibility is about the team, not its budget. A Match outlives its
    // challenges and its clocks are reallocated per challenge, so a spent clock
    // here meant a Match that could never launch another turn-driving challenge
    // — the whole `TEAM_NOT_ELIGIBLE` lockout. Expiry is now owned by whichever
    // mechanic gives it meaning.
    if (!team.active) {
      throw new LiveSessionDomainError(
        'TEAM_NOT_ELIGIBLE',
        'The selected team cannot receive a turn',
      );
    }
    if (
      this.rules.onlyOneClockRuns &&
      this.state.teams.some(
        (candidate) =>
          candidate.id !== teamId && candidate.clock.running === true,
      )
    ) {
      throw new LiveSessionDomainError(
        'MULTIPLE_RUNNING_CLOCKS',
        'Only the active team clock may run',
      );
    }
    clock.start(
      clockStartsAt && clockStartsAt.getTime() > now.getTime()
        ? clockStartsAt
        : now,
    );
    team.clock = clock.serialize();
    const turn: LiveSessionTurnState = {
      sequence: (this.state.currentTurn?.sequence ?? 0) + 1,
      teamId,
      startedAt: now,
      transitionReason: reason,
    };
    this.state.activeTeamId = teamId;
    this.state.currentTurn = turn;
    this.state.turnHistory.push(turn);
    this.state.turnHistory = this.state.turnHistory.slice(-MAX_TURN_HISTORY);
    this.state.lastTransitionAt = now;
  }

  private nextEligibleTeamId(currentId: string): string {
    const currentIndex = this.state.teams.findIndex(
      (team) => team.id === currentId,
    );
    for (let offset = 1; offset <= this.state.teams.length; offset += 1) {
      const team =
        this.state.teams[(currentIndex + offset) % this.state.teams.length];
      // Deliberately blind to the clock, for the reason given in `activateTeam`:
      // two spent clocks used to leave a Match with no team to hand the turn to.
      if (team.active && team.id !== currentId) {
        return team.id;
      }
    }
    throw new LiveSessionDomainError(
      'NO_ELIGIBLE_TEAM',
      'No other team is eligible for the next turn',
    );
  }

  private stopActiveClock(now: Date): void {
    if (!this.state.activeTeamId) return;
    const clock = this.clockFor(this.state.activeTeamId);
    clock.stop(now);
    this.requireTeam(this.state.activeTeamId).clock = clock.serialize();
  }

  private clockFor(teamId: string): TeamClock {
    return TeamClock.restore(this.requireTeam(teamId).clock);
  }

  private clearCaptaincy(participantId: string): void {
    for (const team of this.state.teams) {
      if (team.captainParticipantId === participantId) {
        delete team.captainParticipantId;
      }
    }
  }

  private requireTeam(teamId: string): LiveSessionTeamState {
    const team = this.state.teams.find((candidate) => candidate.id === teamId);
    if (!team) {
      throw new LiveSessionDomainError(
        'UNKNOWN_TEAM',
        'The selected team does not belong to this session',
      );
    }
    return team;
  }

  private requireActiveTeam(): string {
    if (!this.state.activeTeamId) {
      throw new LiveSessionDomainError('NO_ACTIVE_TURN', 'No turn is active');
    }
    return this.state.activeTeamId;
  }

  private participantForActor(actorId: string): LiveSessionParticipantState {
    const participant = this.state.participants.find(
      (candidate) => candidate.actorId === actorId,
    );
    if (!participant) {
      throw new LiveSessionDomainError(
        'UNKNOWN_PARTICIPANT',
        'Actor is not a session participant',
      );
    }
    return participant;
  }

  private activeParticipant(
    participantId: string,
  ): LiveSessionParticipantState {
    const participant = this.participantById(participantId);
    if (participant.removedAt) {
      throw new LiveSessionDomainError(
        'PARTICIPANT_REMOVED',
        'Participant has been removed',
      );
    }
    return participant;
  }

  private assertStatus(allowed: LiveSessionStatus[], now: Date): void {
    this.assertNotExpired(now);
    if (!allowed.includes(this.state.status)) {
      throw new LiveSessionDomainError(
        'INVALID_SESSION_TRANSITION',
        `Cannot perform this action while session is ${this.state.status}`,
      );
    }
  }

  private assertNotTerminal(): void {
    if (terminalStatuses.includes(this.state.status)) {
      throw new LiveSessionDomainError(
        'SESSION_IMMUTABLE',
        `Session is ${this.state.status} and cannot be changed`,
      );
    }
  }

  private assertNotExpired(now: Date): void {
    if (
      !terminalStatuses.includes(this.state.status) &&
      now.getTime() >= this.state.expiresAt.getTime()
    ) {
      this.state.status = 'expired';
      throw new LiveSessionDomainError(
        'SESSION_EXPIRED',
        'Live session has expired',
      );
    }
  }

  private transitionTo(status: LiveSessionStatus, now: Date): void {
    this.state.status = status;
    this.state.lastTransitionAt = now;
  }

  private static cloneTurn(turn: LiveSessionTurnState): LiveSessionTurnState {
    return {
      ...turn,
      startedAt: new Date(turn.startedAt),
      endedAt: turn.endedAt ? new Date(turn.endedAt) : undefined,
    };
  }
}
