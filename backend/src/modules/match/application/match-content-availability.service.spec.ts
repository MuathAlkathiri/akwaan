import { WorldChallengeSlotKey } from '../../world-content/domain/world-content.constants';
import { LiveGameSessionRepository } from '../../live-game-sessions/domain/live-game-session.repository';
import { Match } from '../domain/match';
import {
  MatchSlotLaunchability,
  MatchSlotStatus,
} from '../domain/match.constants';
import { MatchDomainError } from '../domain/match.errors';
import { ChallengeLauncherRegistry } from './challenge-launcher.registry';
import { MatchContentExhaustedError } from './content-exposure.service';
import { MatchContentAvailability } from './match-content-availability.service';
import { MatchContentSelector } from './match-content-selection.service';
import { MatchWorldCatalog } from './match-world.catalog';

const exhausted = () =>
  new MatchContentExhaustedError('seen it all', {
    challengeTypeKey: 'read-your-opponent',
    required: 3,
    unseenAvailable: 0,
    alreadySeen: 9,
  });

const SLOTS = [
  WorldChallengeSlotKey.SLOT_1,
  WorldChallengeSlotKey.SLOT_2,
  WorldChallengeSlotKey.SLOT_3,
  WorldChallengeSlotKey.SLOT_4,
];

const position = (
  positionKey: string,
  status: MatchSlotStatus = MatchSlotStatus.AVAILABLE,
) => ({
  positionKey,
  occurrenceIndex: 0,
  worldId: 'world-1',
  // One slot per position, so a draw can be traced back to its position.
  slotKey: SLOTS[Number(positionKey.replace(/\D/g, '')) % SLOTS.length],
  challengeTypeId: 'type-1',
  challengeTypeSlug: 'read-your-opponent',
  status,
});

function setup(options: {
  positions: ReturnType<typeof position>[];
  outcome: (positionKey: string) => Error | undefined;
  /** Unseen questions left at a position whose draw failed; 0 by default. */
  unseen?: (positionKey: string) => number;
  owner?: string | null;
  revision?: number;
}) {
  const asked: string[] = [];
  // select() runs once per open position, in board order; answer in that order.
  const open = options.positions.filter(
    (candidate) => candidate.status === MatchSlotStatus.AVAILABLE,
  );
  let call = 0;
  const selector = {
    unseenByScope: (draw: { slotKey: string; occurrenceIndex: number }) => {
      const target = open.find(
        (candidate) =>
          candidate.slotKey === draw.slotKey &&
          candidate.occurrenceIndex === draw.occurrenceIndex,
      );
      const left = options.unseen?.(target?.positionKey ?? '') ?? 0;
      return Promise.resolve(new Map([['s0', left]]));
    },
    select: () => {
      const target = open[call++ % open.length];
      asked.push(target.positionKey);
      const error = options.outcome(target.positionKey);
      return error ? Promise.reject(error) : Promise.resolve([]);
    },
  };
  const match = {
    id: 'match-1',
    revision: options.revision ?? 4,
    unifiedBoard: () => options.positions,
    selectedScopeIds: () => ['s0', 's1', 's2', 's3'],
    usedContentItemIds: () => [],
  } as unknown as Match;
  const service = new MatchContentAvailability(
    selector as unknown as MatchContentSelector,
    {
      find: () => ({ launchRequirements: { contentItemCount: 3 } }),
    } as unknown as ChallengeLauncherRegistry,
    {
      launchabilityFor: () => MatchSlotLaunchability.LAUNCHABLE,
    } as unknown as MatchWorldCatalog,
    {
      findById: () =>
        Promise.resolve(
          options.owner === null
            ? null
            : { controllerActorId: options.owner ?? 'host-account' },
        ),
    } as unknown as LiveGameSessionRepository,
  );
  return { service, match, asked };
}

describe('MatchContentAvailability («خلّصتوها ✓»)', () => {
  it('marks only the positions this account has seen to the end', async () => {
    const { service, match } = setup({
      positions: [position('p1'), position('p2'), position('p3')],
      outcome: (key) => (key === 'p2' ? exhausted() : undefined),
    });
    expect([
      ...(await service.positionContentState(match, 'session-1')).spent,
    ]).toEqual(['p2']);
  });

  it('reports a too-small catalog as short, never as finished', async () => {
    const { service, match } = setup({
      positions: [position('p1'), position('p2'), position('p3')],
      outcome: (key) =>
        key === 'p1'
          ? new MatchDomainError(
              'MATCH_INSUFFICIENT_PLAYABLE_CONTENT',
              'not enough content',
            )
          : key === 'p2'
            ? exhausted()
            : undefined,
    });
    const state = await service.positionContentState(match, 'session-1');
    expect([...state.short]).toEqual(['p1']);
    expect([...state.spent]).toEqual(['p2']);
  });

  it('closes nothing when the draw fails for another reason', async () => {
    const { service, match } = setup({
      positions: [position('p1')],
      outcome: () => new MatchDomainError('SOMETHING_ELSE', 'unrelated'),
    });
    expect(await service.positionContentState(match, 'session-1')).toEqual({
      spent: new Set(),
      short: new Set(),
    });
  });

  it('never checks a position that is already played', async () => {
    const { service, match, asked } = setup({
      positions: [position('p1', MatchSlotStatus.COMPLETED), position('p2')],
      outcome: () => exhausted(),
    });
    expect([
      ...(await service.positionContentState(match, 'session-1')).spent,
    ]).toEqual(['p2']);
    expect(asked).toEqual(['p2']);
  });

  it('works the board out once per Match revision', async () => {
    const { service, match, asked } = setup({
      positions: [position('p1'), position('p2')],
      outcome: () => undefined,
    });
    await service.positionContentState(match, 'session-1');
    await service.positionContentState(match, 'session-1');
    expect(asked).toHaveLength(2);
  });

  it('does not call a position finished while unseen questions are left (XO, 2026-12-15)', async () => {
    // 20 unseen XO puzzles where XO needs 24: the draw refuses, but the
    // players have not finished it, so it is not «خلّصتوها».
    const { service, match } = setup({
      positions: [position('p1'), position('p2')],
      outcome: () => exhausted(),
      unseen: (key) => (key === 'p1' ? 20 : 0),
    });
    expect([
      ...(await service.positionContentState(match, 'session-1')).spent,
    ]).toEqual(['p2']);
  });

  it('marks nothing when the Match owner cannot be resolved', async () => {
    const { service, match, asked } = setup({
      positions: [position('p1')],
      outcome: () => exhausted(),
      owner: null,
    });
    expect(await service.positionContentState(match, 'session-1')).toEqual({
      spent: new Set(),
      short: new Set(),
    });
    expect(asked).toEqual([]);
  });
});
