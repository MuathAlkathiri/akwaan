import { ConfigService } from '@nestjs/config';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import { AnswerLibraryEntry } from '../../world-content/domain/answer-autocomplete.policy';
import {
  ChallengeAnswerMode,
  WorldChallengeSlotKey,
} from '../../world-content/domain/world-content.constants';
import { MatchChallengeLaunchContext } from './challenge-launcher.registry';
import {
  LA_TAHRIQHA_TYPED_PLAY_ENABLED,
  LaTahriqhaChallengeLauncher,
  laTahriqhaPantryOf,
} from './la-tahriqha-challenge.launcher';

const WORLD = 'world-food';
const k = (value: string) => normalizeAnswer(value);

const LIBRARY: AnswerLibraryEntry[] = [
  { canonicalKey: k('رز'), forms: ['rice', 'رز', 'أرز'], kind: 'ingredient' },
  { canonicalKey: k('زبيب'), forms: ['زبيب', 'حبهان'], kind: 'ingredient' },
  { canonicalKey: k('بطاطس'), forms: ['بطاطس'], kind: 'ingredient' },
  {
    canonicalKey: k('لومي'),
    forms: ['لومي', 'ليمون اسود'],
    kind: 'ingredient',
  },
  { canonicalKey: k('طماطم'), forms: ['طماطم', 'بندورة'], kind: 'ingredient' },
  { canonicalKey: k('دجاج'), forms: ['دجاج'], kind: 'ingredient' },
  { canonicalKey: k('ملح'), forms: ['ملح'], kind: 'ingredient' },
  { canonicalKey: 'saffron', forms: ['saffron'], kind: 'ingredient' },
  // Not ingredients: never in the pantry.
  { canonicalKey: k('كبسة'), forms: ['كبسة'], kind: 'dish' },
  { canonicalKey: k('مندي'), forms: ['مندي'] },
];

const FIVE = ['رز', 'زبيب', 'بطاطس', 'لومي', 'طماطم'].map(k);

const typed = (overrides: Record<string, unknown> = {}) => ({
  variant: 'la-tahriqha',
  inputMode: 'typed',
  dishName: { ar: 'كبسة دجاج' },
  ingredients: [],
  ingredientKeys: FIVE,
  nameKeys: [k('دجاج')],
  ...overrides,
});

const cards = () => ({
  variant: 'la-tahriqha',
  dishName: { ar: 'مندي' },
  ingredients: Array.from({ length: 8 }, (_, index) => ({
    localId: `i${index}`,
    label: { ar: `مكون ${index}` },
    correct: index < 5,
  })),
});

function harness(
  options: {
    enabled?: string;
    payloads?: Record<string, unknown>[];
    library?: AnswerLibraryEntry[] | undefined;
  } = {},
) {
  const started: Array<Record<string, unknown>> = [];
  const libraryReads: string[] = [];
  const itemReads: string[] = [];
  const payloads = options.payloads ?? [typed(), typed(), typed()];
  const library = 'library' in options ? options.library : LIBRARY;
  const launcher = new LaTahriqhaChallengeLauncher(
    { register: () => undefined } as never,
    {
      execute: (input: Record<string, unknown>) => {
        started.push(input);
        return Promise.resolve(undefined);
      },
    } as never,
    {
      findBySessionId: () => Promise.resolve({ id: 'runtime-1' }),
    } as never,
    new ConfigService(
      options.enabled === undefined
        ? {}
        : { [LA_TAHRIQHA_TYPED_PLAY_ENABLED]: options.enabled },
    ),
    {
      autocompleteLibrary: (worldId: string) => {
        libraryReads.push(worldId);
        return Promise.resolve(library);
      },
    } as never,
    {
      findById: (id: string) => {
        itemReads.push(id);
        const index = Number(id.replace('item-', ''));
        return Promise.resolve({
          _id: id,
          mechanicPayload: payloads[index],
        });
      },
    } as never,
  );
  const context: MatchChallengeLaunchContext = {
    sessionId: 'session-1',
    actorId: 'host',
    matchId: 'match-1',
    occurrenceIndex: 0,
    worldId: WORLD,
    slotKey: WorldChallengeSlotKey.SLOT_2,
    challengeTypeId: 'type-la-tahriqha',
    challengeTypeSlug: 'la-tahriqha',
    contentItemIds: ['item-0', 'item-1', 'item-2'],
  };
  return { launcher, context, started, libraryReads, itemReads };
}

const selectable = (laTahriqhaInputMode?: 'cards' | 'typed') => ({
  id: 'x',
  worldId: WORLD,
  scopeId: 's',
  answerMode: ChallengeAnswerMode.LA_TAHRIQHA,
  ...(laTahriqhaInputMode ? { laTahriqhaInputMode } : {}),
});

describe('LaTahriqhaChallengeLauncher — typed play switch', () => {
  it('isPlayableItem accepts only cards items when the switch is off', () => {
    for (const enabled of [undefined, '', 'false', 'no']) {
      const playable = harness({ enabled }).launcher.launchRequirements
        .isPlayableItem!;
      expect(playable(selectable())).toBe(true);
      expect(playable(selectable('cards'))).toBe(true);
      expect(playable(selectable('typed'))).toBe(false);
    }
  });

  it('isPlayableItem accepts only typed items when the switch is on', () => {
    for (const enabled of ['true', ' TRUE ', '1']) {
      const playable = harness({ enabled }).launcher.launchRequirements
        .isPlayableItem!;
      expect(playable(selectable('typed'))).toBe(true);
      expect(playable(selectable('cards'))).toBe(false);
    }
    const playable = harness({ enabled: 'true' }).launcher.launchRequirements
      .isPlayableItem!;
    expect(playable(selectable('typed'))).toBe(true);
    expect(playable(selectable('cards'))).toBe(false);
    expect(playable(selectable())).toBe(false);
    expect(
      playable({
        ...selectable('typed'),
        answerMode: ChallengeAnswerMode.MULTIPLE_CHOICE,
      }),
    ).toBe(false);
  });

  it('typed launch passes the World ingredient entries as pantry', async () => {
    const { launcher, context, started, libraryReads } = harness({
      enabled: 'true',
    });
    await launcher.validateLaunch(context);
    await launcher.launch(context);

    expect(started).toHaveLength(1);
    expect(started[0].pantry).toEqual([
      { key: k('رز'), label: 'رز', forms: ['rice', 'رز', 'أرز'] },
      { key: k('زبيب'), label: 'زبيب', forms: ['زبيب', 'حبهان'] },
      { key: k('بطاطس'), label: 'بطاطس', forms: ['بطاطس'] },
      { key: k('لومي'), label: 'لومي', forms: ['لومي', 'ليمون اسود'] },
      { key: k('طماطم'), label: 'طماطم', forms: ['طماطم', 'بندورة'] },
      { key: k('دجاج'), label: 'دجاج', forms: ['دجاج'] },
      { key: k('ملح'), label: 'ملح', forms: ['ملح'] },
      { key: 'saffron', label: 'saffron', forms: ['saffron'] },
    ]);
    // Read once per launch, across validateLaunch and launch.
    expect(libraryReads).toEqual([WORLD]);
  });

  it('a cards launch reads neither the library nor the items and passes no pantry', async () => {
    const { launcher, context, started, libraryReads, itemReads } = harness({
      payloads: [cards(), cards(), cards()],
    });
    await launcher.validateLaunch(context);
    await launcher.launch(context);

    expect(started).toHaveLength(1);
    expect(started[0]).not.toHaveProperty('pantry');
    expect(libraryReads).toEqual([]);
    expect(itemReads).toEqual([]);
  });

  it('validateLaunch accepts a typed dish with more than five keys and refuses four', async () => {
    const SIX = [...FIVE, 'saffron'];
    const ok = harness({
      enabled: 'true',
      payloads: [typed({ ingredientKeys: SIX }), typed(), typed()],
    });
    await expect(
      ok.launcher.validateLaunch(ok.context),
    ).resolves.toBeUndefined();
    await ok.launcher.launch(ok.context);
    expect(ok.started).toHaveLength(1);
    const four = harness({
      enabled: 'true',
      payloads: [typed({ ingredientKeys: FIVE.slice(0, 4) }), typed(), typed()],
    });
    await expect(
      four.launcher.validateLaunch(four.context),
    ).rejects.toMatchObject({
      response: { code: 'LA_TAHRIQHA_TYPED_KEY_COUNT_INVALID' },
    });
  });

  it('validateLaunch refuses a typed item whose key is missing from the pantry', async () => {
    // A key deleted from the World library after the item was approved.
    const { launcher, context, started } = harness({
      enabled: 'true',
      library: LIBRARY.filter((entry) => entry.canonicalKey !== k('لومي')),
    });
    await expect(launcher.validateLaunch(context)).rejects.toMatchObject({
      response: { code: 'LA_TAHRIQHA_TYPED_KEY_UNKNOWN' },
    });
    expect(started).toHaveLength(0);
  });

  it('validateLaunch refuses a name key missing from the pantry (misspelled)', async () => {
    const { launcher, context, started } = harness({
      enabled: 'true',
      payloads: [typed(), typed({ nameKeys: [k('دجاجة')] }), typed()],
    });
    await expect(launcher.validateLaunch(context)).rejects.toMatchObject({
      response: { code: 'LA_TAHRIQHA_TYPED_NAME_KEY_UNKNOWN' },
    });
    expect(started).toHaveLength(0);
  });

  it('validateLaunch refuses a staple or a name key among the dish keys', async () => {
    await expect(
      harness({
        enabled: 'true',
        payloads: [
          typed(),
          typed({ ingredientKeys: [...FIVE.slice(0, 4), k('ملح')] }),
          typed(),
        ],
      }).launcher.validateLaunch(harness().context),
    ).rejects.toMatchObject({
      response: { code: 'LA_TAHRIQHA_TYPED_STAPLE_KEY' },
    });
    await expect(
      harness({
        enabled: 'true',
        payloads: [
          typed(),
          typed(),
          typed({ ingredientKeys: [...FIVE.slice(0, 4), k('دجاج')] }),
        ],
      }).launcher.validateLaunch(harness().context),
    ).rejects.toMatchObject({
      response: { code: 'LA_TAHRIQHA_TYPED_NAME_KEY_OVERLAP' },
    });
  });

  it('validateLaunch refuses a cards item while the switch is on (never mixes)', async () => {
    const { launcher, context } = harness({
      enabled: 'true',
      payloads: [typed(), cards(), typed()],
    });
    await expect(launcher.validateLaunch(context)).rejects.toMatchObject({
      response: { code: 'LA_TAHRIQHA_INPUT_MODE_MISMATCH' },
    });
  });

  it('validateLaunch refuses when the pantry cannot be read', async () => {
    const { launcher, context } = harness({
      enabled: 'true',
      library: undefined,
    });
    await expect(launcher.validateLaunch(context)).rejects.toMatchObject({
      response: { code: 'LA_TAHRIQHA_PANTRY_UNAVAILABLE' },
    });
  });
});

describe('laTahriqhaPantryOf', () => {
  it('keeps ingredient entries only, labels with the first Arabic form, drops duplicate or unnormalized keys', () => {
    expect(
      laTahriqhaPantryOf([
        { canonicalKey: 'x', forms: ['eng', 'عربي'], kind: 'ingredient' },
        { canonicalKey: 'x', forms: ['again'], kind: 'ingredient' },
        { canonicalKey: 'Not Normal', forms: ['n'], kind: 'ingredient' },
        { canonicalKey: 'y', forms: [], kind: 'ingredient' },
        { canonicalKey: 'z', forms: ['z'], kind: 'character' },
      ]),
    ).toEqual([
      { key: 'x', label: 'عربي', forms: ['eng', 'عربي'] },
      { key: 'y', label: 'y', forms: [] },
    ]);
  });
});
