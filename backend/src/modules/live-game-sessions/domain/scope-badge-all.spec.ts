import { BOMB_GAMEPLAY_PLUGIN } from './bomb-gameplay.plugin';
import { CLOSEST_GAMEPLAY_PLUGIN } from './closest-gameplay.plugin';
import { COMBO_GAMEPLAY_PLUGIN } from './combo-gameplay.plugin';
import { EKSHIFNI_GAMEPLAY_PLUGIN } from './ekshifni-gameplay.plugin';
import { FIRST_NOTE_GAMEPLAY_PLUGIN } from './first-note-gameplay.plugin';
import { LA_TAHRIQHA_GAMEPLAY_PLUGIN } from './la-tahriqha-gameplay.plugin';
import { LAQATHA_GAMEPLAY_PLUGIN } from './laqatha-gameplay.plugin';
import { MARHALA_GAMEPLAY_PLUGIN } from './marhala-gameplay.plugin';
import { MOVING_XO_GAMEPLAY_PLUGIN } from './moving-xo-gameplay.plugin';
import { ODD_PIECE_HOTSPOT_GAMEPLAY_PLUGIN } from './odd-piece-hotspot-gameplay.plugin';
import { ONE_CLUE_GAMEPLAY_PLUGIN } from './one-clue-gameplay.plugin';
import { RYO_GAMEPLAY_PLUGIN } from './ryo-gameplay.plugin';
import { TRAVEL_CALL_GAMEPLAY_PLUGIN } from './travel-call-gameplay.plugin';

/**
 * The Scope badge needs every mechanic to say which items it will play, so
 * their Scopes can be named at launch — the snapshot is synchronous and the
 * badge has to change from question to question inside one challenge.
 *
 * A mechanic that answers nothing shows no badge. That is a defensible
 * answer; it is not defensible for a mechanic to answer nothing by accident,
 * which is what this table is for.
 */
const MECHANICS = [
  ['القنبلة', BOMB_GAMEPLAY_PLUGIN],
  ['مين أقرب', CLOSEST_GAMEPLAY_PLUGIN],
  ['الكومبو', COMBO_GAMEPLAY_PLUGIN],
  ['اكشفني', EKSHIFNI_GAMEPLAY_PLUGIN],
  ['أول نغمة', FIRST_NOTE_GAMEPLAY_PLUGIN],
  ['لا تحرقها', LA_TAHRIQHA_GAMEPLAY_PLUGIN],
  ['رسالة من المسافر', TRAVEL_CALL_GAMEPLAY_PLUGIN],
  ['لقّطها', LAQATHA_GAMEPLAY_PLUGIN],
  ['المرحلة', MARHALA_GAMEPLAY_PLUGIN],
  ['إكس أو المتحرك', MOVING_XO_GAMEPLAY_PLUGIN],
  ['القطعة الدخيلة', ODD_PIECE_HOTSPOT_GAMEPLAY_PLUGIN],
  ['بدليل واحد', ONE_CLUE_GAMEPLAY_PLUGIN],
  ['اقرأ خصمك', RYO_GAMEPLAY_PLUGIN],
] as const;

describe('every mechanic can name the items it plays', () => {
  it.each(MECHANICS)('%s answers contentItemIds', (_name, plugin) => {
    expect(typeof plugin.contentItemIds).toBe('function');
  });

  /**
   * A badge is a label on a card. A malformed runtime must still launch and
   * still play, so none of these may throw whatever they are handed.
   */
  it.each(MECHANICS)(
    '%s names nothing rather than throwing',
    (_name, plugin) => {
      for (const state of [
        {},
        { itemsJson: 'not json' },
        { itemsJson: '{}' },
        { questionsJson: '[1, 2, null]' },
        { questionPlanJson: '[[{}], null]' },
        { songsJson: '[]' },
        { imagesJson: '["a"]' },
        { dishesJson: 'null' },
        { puzzlesJson: '[[]]' },
      ]) {
        expect(() => plugin.contentItemIds!(state as never)).not.toThrow();
        expect(Array.isArray(plugin.contentItemIds!(state as never))).toBe(
          true,
        );
      }
    },
  );
});

/**
 * The real contract, and the one that breaks quietly: a mechanic names its
 * items from one state field and the snapshot asks about another. The badge
 * then never appears and nothing says why — so the two are checked against
 * each other, mechanic by mechanic, rather than each on its own.
 */
describe('what a mechanic names covers what the snapshot asks for', () => {
  const CASES: [string, (typeof MECHANICS)[number][1], object, object][] = [
    [
      'اقرأ خصمك',
      RYO_GAMEPLAY_PLUGIN,
      { itemsJson: JSON.stringify([{ id: 'a' }, { id: 'b' }]) },
      { itemIndex: 1 },
    ],
    [
      'مين أقرب',
      CLOSEST_GAMEPLAY_PLUGIN,
      {
        itemsJson: JSON.stringify([{ id: 'c1' }, { id: 'c2' }]),
        currentItemIndex: 1,
      },
      {},
    ],
    [
      'بدليل واحد',
      ONE_CLUE_GAMEPLAY_PLUGIN,
      {
        itemsJson: JSON.stringify([{ id: 'o1' }, { id: 'o2' }]),
        currentItemIndex: 0,
      },
      {},
    ],
    [
      'لقّطها',
      LAQATHA_GAMEPLAY_PLUGIN,
      {
        questionsJson: JSON.stringify([
          { contentItemId: 'q1' },
          { contentItemId: 'q2' },
        ]),
        currentQuestionIndex: 1,
      },
      {},
    ],
    [
      'أول نغمة',
      FIRST_NOTE_GAMEPLAY_PLUGIN,
      {
        songsJson: JSON.stringify([{ contentItemId: 's1' }]),
        currentSongIndex: 0,
      },
      {},
    ],
    [
      'لا تحرقها',
      LA_TAHRIQHA_GAMEPLAY_PLUGIN,
      { dishesJson: JSON.stringify([{ id: 'd1' }]), currentDishIndex: 0 },
      {},
    ],
    [
      'رسالة من المسافر',
      TRAVEL_CALL_GAMEPLAY_PLUGIN,
      { placesJson: JSON.stringify([{ id: 'p1' }]), roundIndex: 0 },
      {},
    ],
    [
      'اكشفني',
      EKSHIFNI_GAMEPLAY_PLUGIN,
      {
        imagesJson: JSON.stringify([{ contentItemId: 'i1' }]),
        currentImageIndex: 0,
      },
      {},
    ],
    [
      'القطعة الدخيلة',
      ODD_PIECE_HOTSPOT_GAMEPLAY_PLUGIN,
      { puzzlesJson: JSON.stringify([{ id: 'p1' }]), currentPuzzleIndex: 0 },
      {},
    ],
    [
      'القنبلة',
      BOMB_GAMEPLAY_PLUGIN,
      {
        questionsJson: JSON.stringify([
          { id: 'q-1', items: [{ id: 'b1' }, { id: 'b2' }] },
        ]),
      },
      { questionId: 'q-1', itemIndex: 1 },
    ],
    [
      'الكومبو',
      COMBO_GAMEPLAY_PLUGIN,
      {
        questionPlanJson: JSON.stringify([
          [{ contentItemId: 'k1' }, { contentItemId: 'k2' }],
        ]),
        runIndex: 0,
        questionIndex: 1,
      },
      {},
    ],
    [
      'المرحلة',
      MARHALA_GAMEPLAY_PLUGIN,
      { questionJson: JSON.stringify({ contentItemId: 'm1' }) },
      {},
    ],
    [
      'إكس أو المتحرك',
      MOVING_XO_GAMEPLAY_PLUGIN,
      { question: { contentItemId: 'x1' } },
      {},
    ],
  ];

  it.each(CASES)('%s', (_name, plugin, runtimeState, roundState) => {
    const listed = plugin.contentItemIds!(runtimeState as never);
    const current = plugin.currentContentItemId!(
      runtimeState as never,
      roundState as never,
    );
    expect(listed.length).toBeGreaterThan(0);
    expect(current).toBeDefined();
    expect(listed).toContain(current);
  });
});
