import { EligibleParticipant } from './team-action-assignment';
import {
  GameplayCommandPayload,
  GameplayModeState,
} from './gameplay-mode.plugin';
import {
  TRAVEL_CALL_GAMEPLAY_PLUGIN,
  TravelCallRuntimePlace,
} from './travel-call-gameplay.plugin';

/** Test helper: one «رسالة من المسافر» challenge driven through its plugin. */
export const TEAM_A = 'team-a';
export const TEAM_B = 'team-b';

export const ROME = { lat: 41.8902, lng: 12.4922 };
/** About 230 km from Rome: inside the 2-point ring of western-europe. */
export const FLORENCE = { lat: 43.7696, lng: 11.2558 };
/** Over 1,000 km from Rome: outside it. */
export const PARIS = { lat: 48.8566, lng: 2.3522 };

const travelCallSecret = (index: number) => ({
  id: `place-${index}`,
  mapKey: 'western-europe' as const,
  country: `الدولة السرية ${index}`,
  countryIso3: 'ITA',
  media: {
    type: 'image',
    assets: [
      {
        url: `https://media.test/secret-photo-${index}.jpg`,
        altText: `وصف الصورة ${index}`,
      },
    ],
  },
  forbidden: [1, 2, 3].map((word) => ({
    label: `ممنوعة${index}${word}`,
    forms: [`شكل${index}${word}`],
  })),
  clues: [
    `دليل صعب ${index}`,
    `دليل متوسط ${index}`,
    `دليل سهل ${index}`,
  ] as TravelCallRuntimePlace['clues'],
});

export const travelCallPlace = (index: number): TravelCallRuntimePlace => ({
  ...travelCallSecret(index),
  answer: 'landmark',
  placeName: `المكان السري ${index}`,
  ...ROME,
});

/** Italy whole, by a sight in it. */
export const travelCallCountry = (index: number): TravelCallRuntimePlace => ({
  ...travelCallSecret(index),
  answer: 'country',
  placeName: `الدولة السرية ${index}`,
  sight: `المعلم السري ${index}`,
});

export const travelCallPlayers = (
  perTeam: number,
  inTeamB = perTeam,
): EligibleParticipant[] =>
  [TEAM_A, TEAM_B].flatMap((teamId) =>
    Array.from(
      { length: teamId === TEAM_A ? perTeam : inTeamB },
      (_, index) => ({
        participantId: `${teamId}-p${index + 1}`,
        teamId,
        connected: true,
      }),
    ),
  );

export const travelCallLaunchState = (
  participants: readonly EligibleParticipant[],
  captains: Record<string, string> = {},
  placeOf = travelCallPlace,
): GameplayModeState => ({
  placesJson: JSON.stringify([1, 2, 3].map((index) => placeOf(index))),
  teamIdsJson: JSON.stringify([TEAM_A, TEAM_B]),
  rosterJson: JSON.stringify(
    Object.fromEntries(
      [TEAM_A, TEAM_B].map((teamId) => [
        teamId,
        participants
          .filter((participant) => participant.teamId === teamId)
          .map((participant) => participant.participantId),
      ]),
    ),
  ),
  captainsJson: JSON.stringify(captains),
  roundIndex: 0,
  phase: 'preparing',
});

export class TravelCallGame {
  readonly plugin = TRAVEL_CALL_GAMEPLAY_PLUGIN;
  now = new Date('2026-12-22T18:00:00.000Z');
  runtime: GameplayModeState;
  round: GameplayModeState;

  /** Two against one, so a game that says nothing else is the character form. */
  constructor(
    public participants = travelCallPlayers(2, 1),
    captains: Record<string, string> = {},
    placeOf = travelCallPlace,
  ) {
    const context = {
      sessionId: 's',
      runtimeId: 'r',
      initialState: travelCallLaunchState(participants, captains, placeOf),
    };
    this.runtime = this.plugin.createInitialRuntimeState(context);
    this.round = this.plugin.createInitialRoundState({
      ...context,
      runtimeState: this.runtime,
    });
  }

  activate(): this {
    this.runtime = this.plugin.activatePresentation!(this.runtime, this.now, {
      sessionId: 's',
      runtimeId: 'r',
    }) as GameplayModeState;
    return this;
  }

  /** Moves the clock to the server's own wake-up time and lets it fire. */
  wake(): this {
    this.now = new Date(String(this.runtime.deadlineAt));
    const byPhase = this.plugin.deadline as {
      commandType: string;
      commandTypeByPhase?: Record<string, string>;
    };
    return this.send(
      byPhase.commandTypeByPhase?.[String(this.runtime.phase)] ??
        byPhase.commandType,
    );
  }

  /** Activation and the count, so round 1 is open. */
  open(): this {
    return this.activate().wake();
  }

  later(seconds: number): this {
    this.now = new Date(this.now.getTime() + seconds * 1000);
    return this;
  }

  send(
    type: string,
    payload: GameplayCommandPayload = {},
    submitterParticipantId?: string,
    serverOwnedCommand = false,
  ): this {
    const command = this.plugin.command(type);
    if (!command) throw new Error(`unknown command ${type}`);
    const result = this.plugin.handleCommand(
      {
        sessionId: 's',
        runtimeId: 'r',
        now: this.now,
        eligibleParticipants: this.participants,
        ...(submitterParticipantId ? { submitterParticipantId } : {}),
        ...(serverOwnedCommand ? { serverOwnedCommand } : {}),
      },
      {
        type,
        payload: command.validatePayload(payload),
        runtimeState: this.runtime,
        roundState: this.round,
      },
    );
    this.runtime = result.runtimeState;
    this.round = result.roundState;
    this.events.push({ type: result.eventType, ...result.eventPayload });
    return this;
  }

  /** One against one with no TV, where the players describe to رائد. */
  static describing(placeOf = travelCallPlace): TravelCallGame {
    const game = new TravelCallGame(travelCallPlayers(1), {}, placeOf);
    game.runtime = { ...game.runtime, describes: true };
    return game;
  }

  /** «خلصت». */
  finish(teamId: string): this {
    return this.send(
      'finish-travel-call-description',
      { roundIndex: Number(this.runtime.roundIndex) },
      this.traveller(teamId) ?? undefined,
    );
  }

  /** Where رائد pinned each description; null when he could not read. */
  raed(pins: Record<string, { lat: number; lng: number } | null> | null): this {
    return this.send(
      'finish-travel-call-reading',
      {
        roundIndex: Number(this.runtime.roundIndex),
        pinsJson: pins && JSON.stringify(pins),
      },
      undefined,
      true,
    );
  }

  readonly events: Record<string, unknown>[] = [];

  /** Players whose phones are, or are not, here from now on. */
  connect(connected: boolean, ...ids: string[]): this {
    this.participants = this.participants.map((player) =>
      ids.includes(player.participantId) ? { ...player, connected } : player,
    );
    return this;
  }

  /** What the server is told when somebody comes, goes, or is made captain. */
  roster(captain?: { teamId: string; captainId: string | undefined }) {
    return this.plugin.onRosterChanged!(this.runtime, {
      participants: this.participants,
      now: this.now,
      ...(captain ? { captain } : {}),
    });
  }

  private told(captain?: {
    teamId: string;
    captainId: string | undefined;
  }): this {
    this.runtime = this.roster(captain) ?? this.runtime;
    return this;
  }

  drop(...ids: string[]): this {
    return this.connect(false, ...ids).told();
  }

  back(...ids: string[]): this {
    return this.connect(true, ...ids).told();
  }

  captain(teamId: string, captainId: string | undefined): this {
    return this.told({ teamId, captainId });
  }

  traveller(teamId: string): string | null {
    return (
      JSON.parse(String(this.runtime.rolesJson)) as Record<
        string,
        { travellerId: string | null }
      >
    )[teamId].travellerId;
  }

  ready(teamId: string): this {
    return this.send(
      'ready-travel-call-photo',
      { roundIndex: Number(this.runtime.roundIndex) },
      this.traveller(teamId) ?? undefined,
    );
  }

  /** Both travellers' photos are in, so the clock is running. */
  bothReady(): this {
    return this.ready(TEAM_A).ready(TEAM_B);
  }

  holder(teamId: string): string {
    return (
      JSON.parse(String(this.runtime.rolesJson)) as Record<
        string,
        { holderId: string }
      >
    )[teamId].holderId;
  }

  pin(teamId: string, at: { lat: number; lng: number }): this {
    return this.send(
      'place-travel-call-pin',
      { roundIndex: Number(this.runtime.roundIndex), ...at },
      this.holder(teamId),
    );
  }

  lock(teamId: string, at: { lat: number; lng: number }): this {
    return this.send(
      'lock-travel-call-pin',
      { roundIndex: Number(this.runtime.roundIndex), ...at },
      this.holder(teamId),
    );
  }

  /** The team's traveller writes, unless somebody else is named. */
  write(teamId: string, text: string, by = this.traveller(teamId)): this {
    return this.send(
      'send-travel-call-message',
      { roundIndex: Number(this.runtime.roundIndex), text },
      by ?? undefined,
    );
  }

  /** The latest resolved round, one team's half. */
  graded(teamId: string) {
    const results = JSON.parse(String(this.runtime.resultsJson)) as {
      teams: {
        teamId: string;
        travellerId: string | null;
        km: number | null;
        basePoints: number;
        penalty: number;
        points: number;
        messages: string[];
        lastBlocked: { text: string; word: string } | null;
        lockedAtClue: number | null;
        pin: { lat: number; lng: number } | null;
      }[];
    }[];
    return results[results.length - 1].teams.find(
      (team) => team.teamId === teamId,
    )!;
  }

  view(teamId?: string, participantId?: string): GameplayModeState {
    return this.plugin.projectRuntimeStateForActor!(this.runtime, {
      controller: !teamId,
      ...(teamId ? { teamId } : {}),
      ...(participantId ? { participantId } : {}),
    } as never);
  }
}
