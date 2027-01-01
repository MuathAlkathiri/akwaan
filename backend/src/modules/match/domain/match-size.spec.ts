import { WorldChallengeSlotKey } from '../../world-content/domain/world-content.constants';
import { ConfiguredWorldOccurrence } from './configured-world-occurrence';
import { Match, MatchState } from './match';
import {
  MATCH_SLOT_ORDER,
  MatchSlotLaunchability,
  MatchStage,
  MatchStatus,
} from './match.constants';

/** «أكوان مصغّر» (owner, 2026-12-30): the real Match, one World long. */
const NOW = new Date('2026-12-30T18:00:00.000Z');
const SCOPES = ['clubs', 'legends', 'world-cup', 'saudi-league'];

const occurrence = (index: number): ConfiguredWorldOccurrence => ({
  occurrenceIndex: index,
  worldId: 'football',
  selectedScopeIds: [...SCOPES],
});

function create(
  worldCount: number,
  extra: Partial<Parameters<typeof Match.createUnified>[0]> = {},
): Match {
  const occurrences = Array.from({ length: worldCount }, (_, index) =>
    occurrence(index),
  );
  return Match.createUnified({
    liveSessionId: 'session-1',
    teams: [
      { id: 'team-a', name: 'نورة' },
      { id: 'team-b', name: 'فهد' },
    ],
    occurrences,
    boardPositions: occurrences.flatMap((configured) =>
      MATCH_SLOT_ORDER.map((slotKey, index) => ({
        occurrenceIndex: configured.occurrenceIndex,
        worldId: configured.worldId,
        slotKey,
        challengeTypeId: `type-${index}`,
        challengeTypeSlug: `mechanic-${index}`,
        displayName: slotKey,
      })),
    ),
    coinToss: { winnerTeamId: 'team-a', roll: 0, resolvedAt: NOW },
    now: NOW,
    ...extra,
  });
}

function play(match: Match, slotKey: WorldChallengeSlotKey): void {
  const runtimeId = `runtime-${slotKey}`;
  match.launchChallenge({
    commandId: `launch-${slotKey}`,
    now: NOW,
    occurrenceIndex: 0,
    slotKey,
    challengeKey: 'mechanic',
    runtimeId,
    contentItemIds: [`${slotKey}-item`],
    launchability: MatchSlotLaunchability.LAUNCHABLE,
  });
  match.completeChallenge({
    commandId: `complete-${slotKey}`,
    now: NOW,
    runtimeId,
    events: [],
    winnerTeamId: 'team-a',
  });
}

describe('the size of a Match', () => {
  it('is three Worlds on a TV unless it says otherwise', () => {
    const match = create(3);
    expect(match.size).toBe(3);
    expect(match.screens).toBe('tv');
    expect(() => create(1)).toThrow(/exactly 3/);
  });

  it('can be one World on phones, and then takes no more', () => {
    const match = create(1, { size: 1, screens: 'phones' });
    expect(match.size).toBe(1);
    expect(match.screens).toBe('phones');
    expect(match.unifiedBoard()).toHaveLength(4);
    expect(() => create(3, { size: 1 })).toThrow(/exactly 1/);
  });

  it('ends one World after its four challenges, not after twelve', () => {
    const match = create(1, { size: 1, screens: 'phones' });
    MATCH_SLOT_ORDER.forEach((slotKey, index) => {
      play(match, slotKey);
      match.continueFromChallengeResult({
        commandId: `continue-${slotKey}`,
        now: NOW,
      });
      expect(match.stage).toBe(
        index === 3 ? MatchStage.MATCH_COMPLETE : MatchStage.BOARD,
      );
    });
    expect(match.status).toBe(MatchStatus.COMPLETED);
  });

  it('lets one World change its Scopes', () => {
    const match = create(1, { size: 1 });
    match.replaceOccurrenceScopes({
      commandId: 'scopes',
      now: NOW,
      occurrenceIndex: 0,
      selectedScopeIds: ['a', 'b', 'c', 'd'],
    });
    expect(match.selectedScopeIds(0)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('reads a Match stored before sizes existed as three Worlds on a TV', () => {
    const { size: _size, screens: _screens, ...old } = create(3).serialize();
    const restored = Match.restore(old as MatchState, []);
    expect(restored.size).toBe(3);
    expect(restored.screens).toBe('tv');
    expect(restored.unifiedBoard()).toHaveLength(12);
  });
});
