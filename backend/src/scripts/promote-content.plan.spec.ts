import {
  planPromotion,
  type Doc,
  type PromotionSource,
} from './promote-content.plan';

const empty = (): PromotionSource => ({
  worlds: [],
  scopes: [],
  challenge_types: [],
  world_challenge_configurations: [],
  content_items: [],
  scoped_mechanic_tutorials: [],
  media_rights: [],
});

const football = { _id: 'w-fb', slug: 'football', name: 'عالم الكورة' };
const puzzles = { _id: 'w-pz', slug: 'puzzles', name: 'عالم الألغاز' };
const fbScope = { _id: 's-fb', worldId: 'w-fb', slug: 'league' };
const pzScope = { _id: 's-pz', worldId: 'w-pz', slug: 'riddles' };
const xo = { _id: 't-xo', key: 'moving-xo' };

const item = (over: Partial<Doc> & { _id: string }): Doc => ({
  status: 'ready',
  answerPayload: { mode: 'choice' },
  ...over,
});
const closest = (
  _id: string,
  slider: boolean,
  worldId = 'w-fb',
  scopeId = 's-fb',
) =>
  item({
    _id,
    worldId,
    scopeId,
    answerPayload: { mode: 'closest' },
    mechanicPayload: slider ? { closestSlider: { min: 0, max: 10 } } : {},
  });

function setup() {
  const source = empty();
  source.worlds.push(football, puzzles);
  source.scopes.push(fbScope, pzScope);
  source.challenge_types.push(xo);
  source.world_challenge_configurations.push({
    _id: 'c-1',
    worldId: 'w-pz',
    challengeTypeId: 't-xo',
    slotKey: 'a',
  });
  const target = empty();
  target.worlds.push(football);
  target.scopes.push(fbScope);
  return { source, target };
}

const ids = (docs: Doc[]) => docs.map((d) => d._id);

describe('planPromotion (HQ-04 rules)', () => {
  it('brings a named World whole, with its scopes, board and challenge types', () => {
    const { source, target } = setup();
    source.content_items.push(
      item({ _id: 'q1', worldId: 'w-pz', scopeId: 's-pz' }),
    );
    const plan = planPromotion(source, target, { worlds: ['puzzles'] });
    expect(ids(plan.insert.worlds)).toEqual(['w-pz']);
    expect(ids(plan.insert.scopes)).toEqual(['s-pz']);
    expect(ids(plan.insert.challenge_types)).toEqual(['t-xo']);
    expect(ids(plan.insert.world_challenge_configurations)).toEqual(['c-1']);
    expect(ids(plan.insert.content_items)).toEqual(['q1']);
  });

  it('takes «مين أقرب» only with a slider, from any World', () => {
    const { source, target } = setup();
    source.content_items.push(
      closest('slider-fb', true),
      closest('typed-fb', false),
      closest('typed-pz', false, 'w-pz', 's-pz'),
      item({ _id: 'choice-fb', worldId: 'w-fb', scopeId: 's-fb' }),
    );
    const plan = planPromotion(source, target, { worlds: ['عالم الألغاز'] });
    expect(ids(plan.insert.content_items)).toEqual(['slider-fb']);
    expect(plan.skipped).toEqual([
      expect.objectContaining({
        id: 'typed-pz',
        reason: 'مين أقرب بدون سلايدر',
      }),
    ]);
  });

  it('never overwrites, and skips drafts and archived questions', () => {
    const { source, target } = setup();
    source.content_items.push(
      item({ _id: 'q1', worldId: 'w-pz', scopeId: 's-pz' }),
      item({ _id: 'draft', worldId: 'w-pz', scopeId: 's-pz', status: 'draft' }),
      item({
        _id: 'old',
        worldId: 'w-pz',
        scopeId: 's-pz',
        status: 'archived',
      }),
    );
    target.content_items.push(
      item({ _id: 'q1', worldId: 'w-pz', scopeId: 's-pz' }),
    );
    const plan = planPromotion(source, target, { worlds: ['w-pz'] });
    expect(plan.insert.content_items).toEqual([]);
  });

  it('reports a natural-key conflict instead of writing it', () => {
    const { source, target } = setup();
    target.challenge_types.push({ _id: 'other-xo', key: 'moving-xo' });
    source.content_items.push(
      item({ _id: 'q1', worldId: 'w-pz', scopeId: 's-pz' }),
    );
    const plan = planPromotion(source, target, { worlds: ['puzzles'] });
    expect(plan.insert.challenge_types).toEqual([]);
    expect(plan.insert.world_challenge_configurations).toEqual([]);
    expect(plan.skipped[0].reason).toMatch(/conflict/);
  });

  it('skips a slider question whose World production lacks', () => {
    const { source, target } = setup();
    source.content_items.push(closest('pz-slider', true, 'w-pz', 's-pz'));
    const plan = planPromotion(source, target, { worlds: [] });
    expect(plan.insert.content_items).toEqual([]);
    expect(plan.skipped[0].reason).toMatch(/World/);
  });

  it('counts media hosts and carries the rights row of each picture', () => {
    const { source, target } = setup();
    const url = 'https://media.example.com/a.png';
    source.content_items.push(
      item({
        _id: 'q1',
        worldId: 'w-pz',
        scopeId: 's-pz',
        media: { assets: [{ url }, { url: '/uploads/b.png' }] },
      }),
    );
    source.media_rights.push({ _id: 'r1', assetUrl: url });
    const plan = planPromotion(source, target, { worlds: ['puzzles'] });
    expect(plan.mediaHosts).toEqual({
      'media.example.com': 1,
      '(relative to the API)': 1,
    });
    expect(ids(plan.insert.media_rights)).toEqual(['r1']);
  });

  describe('adoptBoard', () => {
    const prodSlot = {
      _id: 'prod-c-1',
      worldId: 'w-pz',
      challengeTypeId: 't-rakkibha',
      slotKey: 'a',
      createdAt: 'old',
    };
    const withPuzzlesInProd = () => {
      const { source, target } = setup();
      target.worlds.push(puzzles);
      target.scopes.push(pzScope);
      target.world_challenge_configurations.push(prodSlot);
      source.content_items.push(
        item({ _id: 'q1', worldId: 'w-pz', scopeId: 's-pz' }),
      );
      return { source, target };
    };

    it('reports the slot as a conflict without it', () => {
      const { source, target } = withPuzzlesInProd();
      const plan = planPromotion(source, target, { worlds: ['puzzles'] });
      expect(plan.boardUpdates).toEqual([]);
      expect(plan.skipped[0].reason).toMatch(/conflict/);
    });

    it("rewrites production's slot to staging's challenge, keeping its _id", () => {
      const { source, target } = withPuzzlesInProd();
      const plan = planPromotion(source, target, {
        worlds: ['puzzles'],
        adoptBoard: true,
      });
      expect(plan.boardUpdates).toEqual([
        {
          before: prodSlot,
          set: { worldId: 'w-pz', challengeTypeId: 't-xo', slotKey: 'a' },
        },
      ]);
      expect(ids(plan.insert.challenge_types)).toEqual(['t-xo']);
      expect(plan.insert.world_challenge_configurations).toEqual([]);
      expect(plan.skipped).toEqual([]);
    });
  });
});
