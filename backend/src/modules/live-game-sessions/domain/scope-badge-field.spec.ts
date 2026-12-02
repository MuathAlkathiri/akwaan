import { RYO_GAMEPLAY_PLUGIN } from './ryo-gameplay.plugin';
import { MOVING_XO_GAMEPLAY_PLUGIN } from './moving-xo-gameplay.plugin';
import { MARHALA_GAMEPLAY_PLUGIN } from './marhala-gameplay.plugin';

/**
 * The Scope badge, engine side. Contract agreed with the UI session,
 * 2026-11-29: `scope?: { name: string } | null` on the runtime snapshot,
 * naming the Scope of the question *on screen* — which changes inside one
 * challenge, so the challenge's own Scope would be the wrong answer.
 *
 * «مين فاز بنهائي 2014؟» has three right answers depending on the Scope, and
 * a player reading one sentence on a shared screen has nothing else to tell
 * them which was meant.
 */
describe('every item a runtime plays can be named', () => {
  it('اقرأ خصمك lists all of its items, in order', () => {
    const state = {
      itemsJson: JSON.stringify([
        { id: 'item-a' },
        { id: 'item-b' },
        { id: 'item-c' },
      ]),
    };
    expect(RYO_GAMEPLAY_PLUGIN.contentItemIds!(state as never)).toEqual([
      'item-a',
      'item-b',
      'item-c',
    ]);
  });

  it('إكس أو المتحرك lists its one question', () => {
    expect(
      MOVING_XO_GAMEPLAY_PLUGIN.contentItemIds!({
        question: { contentItemId: 'item-x' },
      } as never),
    ).toEqual(['item-x']);
  });

  it('المرحلة lists its one question', () => {
    expect(
      MARHALA_GAMEPLAY_PLUGIN.contentItemIds!({
        questionJson: JSON.stringify({ contentItemId: 'item-m' }),
      } as never),
    ).toEqual(['item-m']);
  });

  /**
   * A badge is a label on a card. A runtime whose state is malformed must
   * still launch and still play.
   */
  it('names nothing rather than throwing on a malformed state', () => {
    expect(RYO_GAMEPLAY_PLUGIN.contentItemIds!({} as never)).toEqual([]);
    expect(
      RYO_GAMEPLAY_PLUGIN.contentItemIds!({ itemsJson: 'not json' } as never),
    ).toEqual([]);
    expect(MOVING_XO_GAMEPLAY_PLUGIN.contentItemIds!({} as never)).toEqual([]);
    expect(
      MARHALA_GAMEPLAY_PLUGIN.contentItemIds!({
        questionJson: '{',
      } as never),
    ).toEqual([]);
  });

  it('skips an item with no id rather than naming an empty one', () => {
    expect(
      RYO_GAMEPLAY_PLUGIN.contentItemIds!({
        itemsJson: JSON.stringify([{ id: 'ok' }, {}, { id: '' }]),
      } as never),
    ).toEqual(['ok']);
  });

  /**
   * The ids a runtime lists are the ids the snapshot asks about. If these two
   * ever disagree the badge goes quiet, so they are checked against each
   * other rather than each on its own.
   */
  it('lists the same id the snapshot will look up', () => {
    const state = {
      itemsJson: JSON.stringify([{ id: 'item-a' }, { id: 'item-b' }]),
    };
    const listed = RYO_GAMEPLAY_PLUGIN.contentItemIds!(state as never);
    const current = RYO_GAMEPLAY_PLUGIN.currentContentItemId!(
      state as never,
      {
        itemIndex: 1,
      } as never,
    );
    expect(current).toBe('item-b');
    expect(listed).toContain(current);
  });
});
