import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import {
  LA_TAHRIQHA_DEFAULT_DISH_SECONDS,
  LA_TAHRIQHA_GAMEPLAY_PLUGIN,
  LA_TAHRIQHA_MODE_KEY,
  LaTahriqhaPantryEntry,
  LaTahriqhaRuntimeDish,
} from '../domain/la-tahriqha-gameplay.plugin';
import { StartLaTahriqhaGameplay } from './start-la-tahriqha-gameplay.use-case';

// Literals rather than World Content imports: this spec stays off the
// world-content boundary (world-content.architecture.spec). The typed window
// is the product's 60 seconds (World Content's LA_TAHRIQHA_TYPED_DISH_SECONDS).
const TYPED_DISH_SECONDS = 60;

const WORLD = 'world-food';
const MECHANIC = 'mechanic-la-tahriqha';
const k = (value: string) => normalizeAnswer(value);

const PANTRY: LaTahriqhaPantryEntry[] = [
  'دجاج',
  'رز',
  'لوز',
  'بطاطس',
  'لومي',
  'طماطم',
  'جزر',
  'زبيب',
  'كاجو',
].map((label) => ({ key: k(label), label, forms: [label] }));

function typedPayload(overrides: Record<string, unknown> = {}) {
  return {
    variant: 'la-tahriqha',
    inputMode: 'typed',
    dishName: { ar: 'كبسة دجاج' },
    ingredients: [],
    ingredientKeys: ['رز', 'لوز', 'بطاطس', 'لومي', 'طماطم'].map(k),
    nameKeys: [k('دجاج')],
    extraKeys: [k('كاجو')],
    ...overrides,
  };
}

function cardsPayload() {
  return {
    variant: 'la-tahriqha',
    dishName: { ar: 'مندي' },
    ingredients: Array.from({ length: 8 }, (_, index) => ({
      localId: `i${index}`,
      label: { ar: `مكون ${index}` },
      correct: index < 5,
    })),
  };
}

function harness(payloads: Record<string, unknown>[]) {
  const created: Array<Record<string, unknown>> = [];
  const runtime = {
    revision: 1,
    serialize: () => ({ activeRound: { id: 'round-1' } }),
  };
  const session = {
    controllerActorId: 'host',
    revision: 1,
    serialize: () => ({
      status: 'active',
      teams: [
        { id: 'team-a', active: true },
        { id: 'team-b', active: true },
      ],
      participants: [
        { id: 'p1', role: 'team-player', teamId: 'team-a', connected: true },
        { id: 'p2', role: 'team-player', teamId: 'team-b', connected: true },
      ],
    }),
  };
  const ok = { execute: () => Promise.resolve(undefined) };
  const useCase = new StartLaTahriqhaGameplay(
    { findById: () => Promise.resolve(session) } as never,
    { findBySessionId: () => Promise.resolve(runtime) } as never,
    {
      findById: (id: string) => {
        const index = Number(id.replace('item-', ''));
        return Promise.resolve({
          _id: id,
          status: 'ready',
          worldId: WORLD,
          compatibleChallengeTypeIds: [MECHANIC],
          mechanicPayload: payloads[index],
          media: null,
        });
      },
    } as never,
    {
      findById: () =>
        Promise.resolve({ _id: MECHANIC, slug: LA_TAHRIQHA_MODE_KEY }),
    } as never,
    {
      findByWorldAndSlot: () => Promise.resolve({ challengeTypeId: MECHANIC }),
    } as never,
    {
      execute: (input: { initialState: Record<string, unknown> }) => {
        created.push(input.initialState);
        return Promise.resolve(undefined);
      },
    } as never,
    ok as never,
    ok as never,
    ok as never,
    ok as never,
  );
  const execute = (pantry?: LaTahriqhaPantryEntry[]) =>
    useCase.execute({
      sessionId: 'session-1',
      actorId: 'host',
      worldId: WORLD,
      slotKey: 'slot_2' as never,
      contentItemIds: ['item-0', 'item-1', 'item-2'],
      ...(pantry ? { pantry } : {}),
    });
  return { execute, created };
}

const dishesOf = (state: Record<string, unknown>) =>
  JSON.parse(String(state.dishesJson)) as LaTahriqhaRuntimeDish[];

describe('StartLaTahriqhaGameplay — typed', () => {
  it('builds typed dishes from the pantry with timer 60 unless timerSeconds is authored', async () => {
    const { execute, created } = harness([
      typedPayload(),
      typedPayload({ timerSeconds: 60 }),
      typedPayload(),
    ]);
    await execute(PANTRY);

    const [state] = created;
    const dishes = dishesOf(state);
    expect(dishes.map((dish) => dish.timerSeconds)).toEqual([
      TYPED_DISH_SECONDS,
      60,
      TYPED_DISH_SECONDS,
    ]);
    expect(dishes[0]).toMatchObject({
      id: 'item-0',
      dishName: 'كبسة دجاج',
      inputMode: 'typed',
      nameKeys: [k('دجاج')],
      extraKeys: [k('كاجو')],
    });
    expect(dishes[0].ingredients).toEqual(
      ['رز', 'لوز', 'بطاطس', 'لومي', 'طماطم'].map((label) => ({
        localId: k(label),
        label,
        correct: true,
      })),
    );
    expect(JSON.parse(String(state.pantryJson))).toEqual(PANTRY);
    // The runtime plugin accepts exactly what the launch built.
    expect(() =>
      LA_TAHRIQHA_GAMEPLAY_PLUGIN.createInitialRuntimeState({
        initialState: state,
      } as never),
    ).not.toThrow();
  });

  it('carries every key of a dish with more than five (seven) into the runtime', async () => {
    const SEVEN = ['رز', 'لوز', 'بطاطس', 'لومي', 'طماطم', 'جزر', 'زبيب'];
    const { execute, created } = harness([
      typedPayload({ ingredientKeys: SEVEN.map(k) }),
      typedPayload(),
      typedPayload(),
    ]);
    await execute(PANTRY);

    const [state] = created;
    expect(dishesOf(state)[0].ingredients).toEqual(
      SEVEN.map((label) => ({ localId: k(label), label, correct: true })),
    );
    expect(() =>
      LA_TAHRIQHA_GAMEPLAY_PLUGIN.createInitialRuntimeState({
        initialState: state,
      } as never),
    ).not.toThrow();
  });

  it('refuses a typed dish whose key is missing from the pantry', async () => {
    const { execute, created } = harness([
      typedPayload(),
      typedPayload({
        ingredientKeys: ['رز', 'لوز', 'بطاطس', 'لومي', 'خيار'].map(k),
      }),
      typedPayload(),
    ]);
    await expect(execute(PANTRY)).rejects.toMatchObject({
      code: 'LA_TAHRIQHA_CONTENT_INVALID',
    });
    expect(created).toHaveLength(0);
  });

  it('never mixes: a cards dish in a typed launch is refused', async () => {
    const { execute, created } = harness([
      typedPayload(),
      cardsPayload(),
      typedPayload(),
    ]);
    await expect(execute(PANTRY)).rejects.toMatchObject({
      code: 'LA_TAHRIQHA_CONTENT_INVALID',
    });
    expect(created).toHaveLength(0);
  });

  it('never mixes: a typed dish in a cards launch (no pantry) is refused', async () => {
    const { execute, created } = harness([
      cardsPayload(),
      typedPayload(),
      cardsPayload(),
    ]);
    await expect(execute()).rejects.toMatchObject({
      code: 'LA_TAHRIQHA_CONTENT_INVALID',
    });
    expect(created).toHaveLength(0);
  });

  it('leaves a cards launch exactly as before: no pantry, default window', async () => {
    const { execute, created } = harness([
      cardsPayload(),
      cardsPayload(),
      cardsPayload(),
    ]);
    await execute();
    const [state] = created;
    expect(state.pantryJson).toBeUndefined();
    const dishes = dishesOf(state);
    expect(dishes.every((dish) => dish.inputMode === undefined)).toBe(true);
    expect(dishes.every((dish) => dish.ingredients.length === 8)).toBe(true);
    expect(
      dishes.every(
        (dish) => dish.timerSeconds === LA_TAHRIQHA_DEFAULT_DISH_SECONDS,
      ),
    ).toBe(true);
  });
});
