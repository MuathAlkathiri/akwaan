import { ScopeService } from './scope.service';

/**
 * «كل تحدي يبان كم سؤال فيه لكل سكوب» — owner, 2026-12-01.
 *
 * `readyContentItemCount` answers whether a Scope can be played at all, which
 * is not what an admin needs to know. A Scope with plenty of ready questions
 * can hold none for one of its mechanics, and the board offers that position
 * regardless — so the number that matters is the one against each challenge,
 * and a zero is the most useful number of all.
 */
describe('ready questions per challenge inside a Scope', () => {
  const slot = (challengeTypeId: string, displayName: string) => ({
    slotKey: 'a1',
    configurationId: 'cfg',
    challengeTypeId,
    challengeTypeSlug: displayName,
    family: 'SIGNATURE',
    displayName,
    itemStructure: 'single',
    answerMode: 'multiple_choice',
    scoringRuleId: 'rule',
    sortOrder: 0,
  });

  const build = (pairs: Record<string, number>) => {
    const scope = {
      _id: 'scope-1',
      worldId: 'world-1',
      name: 'دوري أبطال أوروبا',
      slug: 'champions-league',
      status: 'ACTIVE',
      sortOrder: 0,
    };
    return new ScopeService(
      {
        findById: async () => scope,
        listByWorld: async () => [scope],
      } as never,
      {
        findById: async () => ({ _id: 'world-1', name: 'كرة القدم' }),
      } as never,
      { listAll: async () => [] } as never,
      {
        countByScope: async () => 40,
        readyCountsByScope: async () => new Map([['scope-1', 40]]),
        readyCountsByScopeAndChallenge: async () =>
          new Map(Object.entries(pairs)),
      } as never,
      {
        evaluateScope: async () => ({
          scopeId: 'scope-1',
          usableSlots: [
            slot('ct-ryo', 'اقرأ خصمك'),
            slot('ct-bomb', 'القنبلة'),
          ],
          excludedSlots: [],
          blockers: [],
          warnings: [],
        }),
      } as never,
      { discard: async () => undefined } as never,
      { assertUnreferenced: async () => undefined } as never,
    );
  };

  it('counts each challenge separately inside the same Scope', async () => {
    const service = build({ 'scope-1:ct-ryo': 31, 'scope-1:ct-bomb': 9 });
    const summary = await (
      service as unknown as {
        summarize: (scope: unknown) => Promise<{
          readyContentItemCount: number;
          readyByChallenge: { displayName: string; ready: number }[];
        }>;
      }
    ).summarize({
      _id: 'scope-1',
      worldId: 'world-1',
      name: 'دوري أبطال أوروبا',
      slug: 'champions-league',
      status: 'ACTIVE',
    });
    expect(summary.readyContentItemCount).toBe(40);
    expect(summary.readyByChallenge).toEqual([
      {
        challengeTypeId: 'ct-ryo',
        challengeTypeSlug: 'اقرأ خصمك',
        displayName: 'اقرأ خصمك',
        ready: 31,
      },
      {
        challengeTypeId: 'ct-bomb',
        challengeTypeSlug: 'القنبلة',
        displayName: 'القنبلة',
        ready: 9,
      },
    ]);
  });

  /**
   * The whole point: a Scope reading forty, and one of its mechanics reading
   * nothing. Before this, nothing on the page said so.
   */
  it('reports a zero for a challenge the Scope cannot fill', async () => {
    const service = build({ 'scope-1:ct-ryo': 40 });
    const summary = await (
      service as unknown as {
        summarize: (scope: unknown) => Promise<{
          readyByChallenge: { displayName: string; ready: number }[];
        }>;
      }
    ).summarize({
      _id: 'scope-1',
      worldId: 'world-1',
      name: 'دوري أبطال أوروبا',
      slug: 'champions-league',
      status: 'ACTIVE',
    });
    const bomb = summary.readyByChallenge.find(
      (entry) => entry.displayName === 'القنبلة',
    );
    expect(bomb).toBeDefined();
    expect(bomb!.ready).toBe(0);
  });
});
