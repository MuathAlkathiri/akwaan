import {
  refusedAdditions,
  TRAVEL_CALL_ADDED_KINDS,
  TRAVEL_CALL_SOURCE_CHECK_SCHEMA,
  TRAVEL_CALL_TASK_GUIDANCE,
  travelCallSourceCheckPrompt,
} from './travel-call-writing';

/**
 * The six clues the first real batch refused (production, 2026-12-23). A test
 * cannot ask the model; it holds what each kind of addition is worth, with
 * what the clue adds to its quote named the way the prompt defines it.
 */
describe('what a clue may add to its quote', () => {
  it.each([
    ['Rijal Almaa', [{ detail: 'colours', kind: 'scene' }], 0],
    ['Raouche Rock', [{ detail: 'souvenir photos', kind: 'scene' }], 0],
    [
      'Kingdom Centre',
      [
        { detail: 'the building is tall', kind: 'follows' },
        { detail: 'people walk there', kind: 'scene' },
      ],
      0,
    ],
    [
      'Burj Khalifa',
      [{ detail: 'in the middle of the Arabian Gulf', kind: 'location' }],
      1,
    ],
    [
      'Giza',
      [
        { detail: 'vast', kind: 'scene' },
        { detail: 'sand all around', kind: 'scene' },
      ],
      0,
    ],
    ['Samarra', [{ detail: 'a very old land', kind: 'follows' }], 0],
  ])('%s', (_place, added, refused) =>
    expect(refusedAdditions(added)).toHaveLength(refused),
  );

  it.each(
    TRAVEL_CALL_ADDED_KINDS.filter(
      (kind) => kind !== 'scene' && kind !== 'follows',
    ),
  )('refuses an added %s, whatever else is ordinary', (kind) =>
    expect(
      refusedAdditions([
        { detail: 'people', kind: 'scene' },
        { detail: 'x', kind },
      ]),
    ).toEqual([{ detail: 'x', kind }]),
  );

  it('refuses an addition of a kind it does not know', () => {
    expect(refusedAdditions([{ detail: 'x', kind: 'odd' }])).toHaveLength(1);
    expect(refusedAdditions([null])).toHaveLength(1);
  });

  it('says nothing of a verdict that never listed them', () => {
    expect(refusedAdditions(undefined)).toBeNull();
    expect(refusedAdditions('none')).toBeNull();
  });
});

describe('the source check', () => {
  const prompt = travelCallSourceCheckPrompt([
    { place: 'Giza', text: 'رمل حولي', quote: 'the edge of the desert' },
  ]);

  it('defines every kind it asks for', () => {
    for (const kind of TRAVEL_CALL_ADDED_KINDS)
      expect(prompt).toContain(`"${kind}"`);
    const { added } =
      TRAVEL_CALL_SOURCE_CHECK_SCHEMA.properties.clues.items.properties;
    expect(added.items.properties.kind.enum).toEqual(TRAVEL_CALL_ADDED_KINDS);
  });

  it('still sends the clue with its quote', () => {
    expect(prompt).toContain('CLUE 1 (Giza): رمل حولي');
    expect(prompt).toContain('QUOTE 1: the edge of the desert');
  });
});

describe('the writing guidance', () => {
  it('names the wording the owner turned down', () => {
    for (const said of ['أنا واقف', 'السحرة', 'أحس إني في بلد بعيد'])
      expect(TRAVEL_CALL_TASK_GUIDANCE).toContain(said);
  });

  it('keeps the ban on naming Israel', () => {
    expect(TRAVEL_CALL_TASK_GUIDANCE).toContain('Never mention Israel');
  });
});
