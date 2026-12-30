import { WorldChallengeSlotKey } from '../../world-content/domain/world-content.constants';
import {
  MatchDomainError,
  MatchScopeContentShortError,
} from '../domain/match.errors';
import { ChallengeLauncherRegistry } from './challenge-launcher.registry';
import { MatchContentExhaustedError } from './content-exposure.service';
import { MatchContentPool } from './match-content-pool.service';
import { MatchContentSelector } from './match-content-selection.service';
import {
  MatchSetupContentCheck,
  scopeShortMessage,
} from './match-setup-content-check.service';
import { MatchWorldCatalog } from './match-world.catalog';

const PUZZLES = 'world-puzzles';
const XO = { id: 'type-xo', slug: 'moving-xo' };
const RYO = { id: 'type-ryo', slug: 'read-your-opponent' };

const slot = (
  slotKey: WorldChallengeSlotKey,
  type: { id: string; slug: string },
) => ({
  slotKey,
  challengeTypeId: type.id,
  challengeTypeSlug: type.slug,
  displayName: type.slug,
});

const BOARD = [
  // Out of board order on purpose: a shortfall is reported in board order.
  slot(WorldChallengeSlotKey.SLOT_2, XO),
  slot(WorldChallengeSlotKey.SLOT_1, RYO),
];

const SCOPE_NAMES: Record<string, string> = {
  illusions: 'الخدع البصرية',
  riddles: 'الألغاز',
  logic: 'المنطق',
  math: 'الرياضيات',
  words: 'الكلمات',
};

const exhausted = () =>
  new MatchContentExhaustedError('seen', {
    challengeTypeKey: XO.slug,
    required: 24,
    unseenAvailable: 20,
    alreadySeen: 10,
  });

function build(options: {
  /** Outcome of the real draw, per mechanic slug. */
  draw?: (slug: string) => Error | undefined;
  unseen?: Record<string, number>;
  /** Ready questions, keyed `scopeId:challengeTypeId`. */
  ready?: Record<string, number>;
  exposed?: Array<{
    challengeTypeKey: string;
    scopeId: string;
    compatibleChallengeTypeIds: string[];
  }>;
  scopes?: Array<{ scopeId: string; excludedChallengeTypeIds?: string[] }>;
}) {
  const draws: Array<{ slug: string; ownerAccountId: string }> = [];
  const selector = {
    select: (input: {
      exposureScope: { challengeTypeKey: string; ownerAccountId: string };
    }) => {
      draws.push({
        slug: input.exposureScope.challengeTypeKey,
        ownerAccountId: input.exposureScope.ownerAccountId,
      });
      const error = options.draw?.(input.exposureScope.challengeTypeKey);
      return error ? Promise.reject(error) : Promise.resolve([]);
    },
    unseenByScope: (input: { selectedScopeIds: string[] }) =>
      Promise.resolve(
        new Map(
          input.selectedScopeIds.map((id) => [id, options.unseen?.[id] ?? 0]),
        ),
      ),
  };
  const service = new MatchSetupContentCheck(
    {
      launchableBoards: (worldIds: string[]) =>
        Promise.resolve(
          new Map(
            worldIds.filter((id) => id === PUZZLES).map((id) => [id, BOARD]),
          ),
        ),
    } as unknown as MatchWorldCatalog,
    {
      find: () => ({ launchRequirements: { contentItemCount: 0 } }),
    } as unknown as ChallengeLauncherRegistry,
    selector as unknown as MatchContentSelector,
    {
      listSelectableScopes: () =>
        Promise.resolve(
          (options.scopes ?? []).map((scope) => ({
            scopeId: scope.scopeId,
            name: SCOPE_NAMES[scope.scopeId],
            readyContentItemCount: 1,
            excludedChallengeTypeIds: scope.excludedChallengeTypeIds ?? [],
          })),
        ),
    } as unknown as MatchContentPool,
    {
      readyCountsByScopeAndChallenge: () =>
        Promise.resolve(new Map(Object.entries(options.ready ?? {}))),
    } as never,
    {
      findByIds: (ids: string[]) =>
        Promise.resolve(ids.map((id) => ({ _id: id, name: SCOPE_NAMES[id] }))),
    } as never,
    {
      exposedInWorlds: () =>
        Promise.resolve(
          (options.exposed ?? []).map((row) => ({ ...row, worldId: PUZZLES })),
        ),
    } as never,
    { collection: { name: 'content_items' } } as never,
  );
  return { service, draws };
}

const PICKED = ['riddles', 'illusions', 'logic', 'math'];

describe('MatchSetupContentCheck — four picked Scopes', () => {
  it('lets four Scopes through when every board position can launch', async () => {
    const { service, draws } = build({});
    await expect(
      service.checkOccurrence({
        ownerAccountId: 'host',
        worldId: PUZZLES,
        selectedScopeIds: PICKED,
      }),
    ).resolves.toBeUndefined();
    // Every position is drawn, against the host's own history.
    expect(draws.map((draw) => draw.slug).sort()).toEqual(
      [RYO.slug, XO.slug].sort(),
    );
    expect(draws.every((draw) => draw.ownerAccountId === 'host')).toBe(true);
  });

  it('names the picked Scope with the fewest unseen questions for the short challenge (prod XO, 2026-12-14)', async () => {
    const { service } = build({
      draw: (slug) => (slug === XO.slug ? exhausted() : undefined),
      unseen: { riddles: 12, illusions: 1, logic: 4, math: 3 },
    });
    const shortfall = await service.checkOccurrence({
      ownerAccountId: 'host',
      worldId: PUZZLES,
      selectedScopeIds: PICKED,
    });
    expect(shortfall).toMatchObject({
      challengeTypeSlug: XO.slug,
      scopeId: 'illusions',
      scopeName: 'الخدع البصرية',
      unseen: 1,
      message: 'نطاق الخدع البصرية ما فيه أسئلة كافية، اختر نطاق ثاني',
    });
    expect(shortfall?.message).not.toContain('سكوب');
  });

  const catalogueShort = () =>
    new MatchDomainError('MATCH_INSUFFICIENT_PLAYABLE_CONTENT', 'not enough');

  it('lets a position the catalogue cannot fill for anyone through (Anime closest, 2026-12-16)', async () => {
    const { service } = build({
      draw: (slug) => (slug === RYO.slug ? catalogueShort() : undefined),
    });
    await expect(
      service.checkOccurrence({
        ownerAccountId: 'host',
        worldId: PUZZLES,
        selectedScopeIds: PICKED,
      }),
    ).resolves.toBeUndefined();
    // Match creation follows the same rule.
    await expect(
      service.assertOccurrences('host', [
        { occurrenceIndex: 0, worldId: PUZZLES, selectedScopeIds: PICKED },
      ]),
    ).resolves.toBeUndefined();
  });

  it('refuses it on phones, where every challenge must be playable (2026-12-30)', async () => {
    const { service } = build({
      draw: (slug) => (slug === RYO.slug ? catalogueShort() : undefined),
      unseen: { riddles: 1, illusions: 0, logic: 1, math: 1 },
    });
    await expect(
      service.assertOccurrences(
        'phone',
        [{ occurrenceIndex: 0, worldId: PUZZLES, selectedScopeIds: PICKED }],
        undefined,
        'phones',
      ),
    ).rejects.toMatchObject({
      shortfall: { challengeTypeSlug: RYO.slug, scopeId: 'illusions' },
    });
  });

  it('refuses only for the position the account used up when a World has both', async () => {
    // RYO is first in board order and catalogue-short; it must be skipped, not
    // reported in place of XO.
    const { service } = build({
      draw: (slug) => (slug === RYO.slug ? catalogueShort() : exhausted()),
      unseen: { riddles: 12, illusions: 1, logic: 4, math: 3 },
    });
    const shortfall = await service.checkOccurrence({
      ownerAccountId: 'host',
      worldId: PUZZLES,
      selectedScopeIds: PICKED,
    });
    expect(shortfall).toMatchObject({
      challengeTypeSlug: XO.slug,
      scopeId: 'illusions',
    });
  });

  it('reports the first short position in board order, and the first-picked Scope on a tie', async () => {
    const { service } = build({
      draw: () => exhausted(),
      unseen: { riddles: 0, illusions: 0, logic: 5, math: 5 },
    });
    const shortfall = await service.checkOccurrence({
      ownerAccountId: 'host',
      worldId: PUZZLES,
      selectedScopeIds: PICKED,
    });
    expect(shortfall?.slotKey).toBe(WorldChallengeSlotKey.SLOT_1);
    expect(shortfall?.scopeId).toBe('riddles');
  });

  it('does not swallow a failure that is not a shortage', async () => {
    const { service } = build({ draw: () => new Error('database down') });
    await expect(
      service.checkOccurrence({
        ownerAccountId: 'host',
        worldId: PUZZLES,
        selectedScopeIds: PICKED,
      }),
    ).rejects.toThrow('database down');
  });

  it('refuses Match creation with the occurrence and the Scope to swap', async () => {
    const { service } = build({
      draw: (slug) => (slug === XO.slug ? exhausted() : undefined),
      unseen: { riddles: 12, illusions: 1, logic: 4, math: 3 },
    });
    const refusal = await service
      .assertOccurrences('host', [
        { occurrenceIndex: 2, worldId: PUZZLES, selectedScopeIds: PICKED },
      ])
      .catch((error: unknown) => error);
    expect(refusal).toBeInstanceOf(MatchScopeContentShortError);
    expect(
      (refusal as MatchScopeContentShortError).getResponse(),
    ).toMatchObject({
      code: 'MATCH_SCOPE_CONTENT_SHORT',
      details: {
        occurrenceIndex: 2,
        scopeId: 'illusions',
        userMessage: scopeShortMessage('الخدع البصرية'),
      },
    });
    expect(
      (refusal as MatchScopeContentShortError).getResponse(),
    ).toMatchObject({ message: expect.stringContaining('occurrence 2') });
  });
});

describe('MatchSetupContentCheck — used-up Scopes', () => {
  it('hides a Scope with nothing unseen on any board challenge, and counts the rest', async () => {
    const { service } = build({
      scopes: [
        { scopeId: 'illusions' },
        { scopeId: 'riddles' },
        { scopeId: 'logic' },
        { scopeId: 'math' },
        { scopeId: 'words' },
      ],
      ready: {
        [`illusions:${XO.id}`]: 1,
        [`illusions:${RYO.id}`]: 1,
        [`riddles:${XO.id}`]: 2,
        [`logic:${RYO.id}`]: 3,
        [`math:${XO.id}`]: 1,
        // `words` has nothing on this board at all: the catalogue's gap, not
        // the account's, so it is neither hidden nor counted as closed.
      },
      exposed: [
        // illusions: both questions seen in their own mechanic.
        {
          challengeTypeKey: XO.slug,
          scopeId: 'illusions',
          compatibleChallengeTypeIds: [XO.id],
        },
        {
          challengeTypeKey: RYO.slug,
          scopeId: 'illusions',
          compatibleChallengeTypeIds: [RYO.id, XO.id],
        },
        // riddles: one of two seen, so still open.
        {
          challengeTypeKey: XO.slug,
          scopeId: 'riddles',
          compatibleChallengeTypeIds: [XO.id],
        },
        // math: seen in a mechanic not on this board — still owed in XO.
        {
          challengeTypeKey: 'bomb',
          scopeId: 'math',
          compatibleChallengeTypeIds: [XO.id],
        },
      ],
    });
    const [puzzles] = await service.scopeAvailability('host', [PUZZLES]);
    expect(puzzles).toEqual({
      worldId: PUZZLES,
      spentScopeIds: ['illusions'],
      openScopeCount: 4,
    });
  });

  it('does not count a question the Scope excludes from a mechanic', async () => {
    const { service } = build({
      scopes: [{ scopeId: 'logic', excludedChallengeTypeIds: [RYO.id] }],
      ready: { [`logic:${RYO.id}`]: 3, [`logic:${XO.id}`]: 1 },
      exposed: [
        {
          challengeTypeKey: XO.slug,
          scopeId: 'logic',
          compatibleChallengeTypeIds: [XO.id],
        },
      ],
    });
    const [puzzles] = await service.scopeAvailability('host', [PUZZLES]);
    expect(puzzles.spentScopeIds).toEqual(['logic']);
    expect(puzzles.openScopeCount).toBe(0);
  });

  it('does not call a Scope used up because one challenge has 0 ready questions', async () => {
    const { service } = build({
      scopes: [{ scopeId: 'riddles' }, { scopeId: 'logic' }],
      // No RYO question exists in either Scope.
      ready: { [`riddles:${XO.id}`]: 2, [`logic:${XO.id}`]: 1 },
      exposed: [
        {
          challengeTypeKey: XO.slug,
          scopeId: 'riddles',
          compatibleChallengeTypeIds: [XO.id],
        },
      ],
    });
    const [puzzles] = await service.scopeAvailability('host', [PUZZLES]);
    expect(puzzles.spentScopeIds).toEqual([]);
    expect(puzzles.openScopeCount).toBe(2);
  });

  it('answers a World that cannot be picked with nothing open', async () => {
    const { service } = build({});
    await expect(
      service.scopeAvailability('host', ['world-upcoming']),
    ).resolves.toEqual([
      { worldId: 'world-upcoming', spentScopeIds: [], openScopeCount: 0 },
    ]);
  });
});
