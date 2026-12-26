import { StartBombGameplayFromContent } from './start-bomb-from-content.use-case';
import { StartClosestGameplay } from './start-closest-gameplay.use-case';
import { StartComboGameplay } from './start-combo-gameplay.use-case';
import { StartFirstNoteGameplay } from './start-first-note-gameplay.use-case';
import { StartMarhalaGameplay } from './start-marhala-gameplay.use-case';
import { closestVoiceTurnTeam } from '../domain/closest-gameplay.plugin';
import { comboActiveTeamId } from '../domain/combo-gameplay.plugin';
import { marhalaActiveTeamId } from '../domain/marhala-gameplay.plugin';
import { GameplayModeState } from '../domain/gameplay-mode.plugin';
import { parseTeamActionAssignments } from '../domain/team-action-assignment';

/**
 * The team that picked the challenge starts it (owner, 2026-12-26), in every
 * mechanic where one team goes first. Team order itself never changes on
 * screen, and a launch that knows no picking team opens with the first team.
 */
const FIRST = 'team-first';
const SECOND = 'team-second';

type Start = {
  execute(input: Record<string, unknown>): Promise<unknown>;
};

async function launch(
  Use: new (...args: never[]) => unknown,
  slug: string,
  items: object[],
  startingTeamId?: string,
) {
  let created: GameplayModeState = {};
  let round: { activeTeamId?: string; activeParticipantId?: string } = {};
  const documents = items.map((item, index) => ({
    _id: `item-${index}`,
    worldId: 'world-1',
    scopeId: `scope-${index}`,
    status: 'ready',
    compatibleChallengeTypeIds: ['type'],
    prompt: { ar: `سؤال ${index}`, text: `سؤال ${index}` },
    ...item,
  }));
  const players = [FIRST, SECOND].map((teamId) => ({
    id: `player-${teamId}`,
    teamId,
    role: 'team-player',
    connected: true,
  }));
  const runtime = {
    id: 'runtime',
    revision: 1,
    serialize: () => ({ activeRound: { id: 'round' } }),
  };
  const done = { execute: () => Promise.resolve(undefined) };
  const shared = [
    { findById: () => Promise.resolve({ _id: 'type', slug }) },
    {
      findByWorldAndSlot: () => Promise.resolve({ challengeTypeId: 'type' }),
    },
    {
      execute: (input: { initialState: GameplayModeState }) => {
        created = input.initialState;
        return Promise.resolve(undefined);
      },
    },
    done,
    {
      execute: (input: typeof round) => {
        round = input;
        return Promise.resolve(undefined);
      },
    },
    done,
    done,
    { now: () => new Date(0) },
  ];
  const use = new (Use as new (...args: unknown[]) => Start)(
    {
      findById: () =>
        Promise.resolve({
          revision: 1,
          controllerActorId: 'host',
          serialize: () => ({
            status: 'active',
            teams: [
              { id: FIRST, active: true },
              { id: SECOND, active: true },
            ],
            participants: players,
          }),
          allocateChallengeTeamClocks: () => undefined,
          completeCommand: () => undefined,
        }),
      save: () => Promise.resolve(undefined),
    },
    { findBySessionId: () => Promise.resolve(runtime) },
    // المرحلة draws nothing at launch, so it takes no content repository.
    ...(items.length
      ? [
          {
            findById: (id: string) =>
              Promise.resolve(documents.find((item) => item._id === id)),
          },
        ]
      : []),
    ...shared,
  );
  await use.execute({
    sessionId: 'session',
    actorId: 'host',
    worldId: 'world-1',
    slotKey: 'slot_1',
    contentItemIds: documents.map((item) => item._id),
    ...(startingTeamId ? { startingTeamId } : {}),
  });
  return { created, round };
}

const holderTeams = (state: GameplayModeState) =>
  parseTeamActionAssignments(state.teamActionJson).assignments.map(
    (assignment) => assignment.teamId,
  );

const many = (count: number, item: (index: number) => object) =>
  Array.from({ length: count }, (_, index) => item(index));

const songs = many(3, (index) => ({
  answerPayload: { mode: 'match', acceptedAnswers: [`أغنية ${index}`] },
  mechanicPayload: { contextualClue: { ar: 'تلميح' } },
  media: { type: 'audio', assets: [{ url: '/song.mp3' }] },
}));
const pictures = many(10, (index) => ({
  answerPayload: { mode: 'match', acceptedAnswers: [`جواب ${index}`] },
  media: { type: 'image', assets: [{ url: '/picture.png' }] },
}));
const questions = many(8, (index) => ({
  scopeId: `scope-${index % 4}`,
  answerPayload: { mode: 'match', acceptedAnswers: [`جواب ${index}`] },
  mechanicPayload: { comboStage: (index % 4) + 1 },
}));
const clips = many(3, () => ({
  answerPayload: { mode: 'closest', correctValue: 100 },
  mechanicPayload: {
    closestSlider: {
      mode: 'voice-mimic',
      min: 0,
      max: 100,
      clipKind: 'sound-effect',
    },
  },
}));

describe.each([
  ['names the second team', SECOND, SECOND, FIRST],
  ['names the first team', FIRST, FIRST, SECOND],
  ['names no team', undefined, FIRST, SECOND],
  ['names a team that is not here', 'stranger', FIRST, SECOND],
])('a launch that %s', (_name, starting, opener, other) => {
  it('gives that team the first bomb', async () => {
    const { created, round } = await launch(
      StartBombGameplayFromContent,
      'bomb',
      pictures,
      starting,
    );
    expect(round).toMatchObject({
      activeTeamId: opener,
      activeParticipantId: `player-${opener}`,
    });
    // The two teams keep their places on screen.
    const setup = JSON.parse(String(created.holderSetupJson)) as {
      teams: { teamId: string }[];
    };
    expect(setup.teams.map((team) => team.teamId)).toEqual([FIRST, SECOND]);
  });

  it('gives that team the first bid in «من أول نغمة»', async () => {
    const { created, round } = await launch(
      StartFirstNoteGameplay,
      'first-note',
      songs,
      starting,
    );
    expect(created.biddingTeamId).toBe(opener);
    expect(holderTeams(created)).toEqual([opener]);
    expect(round.activeTeamId).toBe(opener);
    // Later songs alternate from the opener.
    expect(JSON.parse(String(created.teamIdsJson))).toEqual([opener, other]);
  });

  it('gives that team the first run in «الكومبو»', async () => {
    const { created, round } = await launch(
      StartComboGameplay,
      'combo',
      questions,
      starting,
    );
    expect(comboActiveTeamId(created)).toBe(opener);
    expect(comboActiveTeamId({ ...created, runIndex: 1 })).toBe(other);
    expect(holderTeams(created)).toEqual([opener]);
    expect(round.activeTeamId).toBe(opener);
  });

  it('gives that team the first turn in «المرحلة»', async () => {
    const { created } = await launch(
      StartMarhalaGameplay,
      'marhala',
      [],
      starting,
    );
    expect(marhalaActiveTeamId(created)).toBe(opener);
    expect(holderTeams(created)).toEqual([opener]);
    expect(JSON.parse(String(created.teamIdsJson))).toEqual([FIRST, SECOND]);
  });

  it('gives that team the first voice take in «مين أقرب»', async () => {
    const { created, round } = await launch(
      StartClosestGameplay,
      'closest',
      clips,
      starting,
    );
    expect(closestVoiceTurnTeam(created)).toBe(opener);
    expect(closestVoiceTurnTeam({ ...created, currentItemIndex: 1 })).toBe(
      other,
    );
    expect(closestVoiceTurnTeam({ ...created, currentItemIndex: 2 })).toBe(
      opener,
    );
    expect(round.activeTeamId).toBe(opener);
    // The two estimates keep their places on screen.
    expect(JSON.parse(String(created.teamIdsJson))).toEqual([FIRST, SECOND]);
  });
});
