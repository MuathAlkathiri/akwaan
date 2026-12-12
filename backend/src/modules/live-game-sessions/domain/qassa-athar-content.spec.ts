import { validateQassaAtharDataset } from './qassa-athar-clues';
import { QASSA_ATHAR_COLUMNS } from './qassa-athar-columns';
import {
  buildQassaAtharDataset,
  parseQassaAtharDataset,
  QASSA_ATHAR_PAYLOAD_VARIANT,
  qassaAtharConflicts,
  qassaAtharPayloadProblems,
  QassaAtharContentRecord,
  serializeQassaAtharDataset,
} from './qassa-athar-content';
import {
  QASSA_ATHAR_FIXTURE_DATASET,
  qassaAtharFixtureRecords,
} from './qassa-athar.fixture';

const payload = (values: Record<string, unknown> = {}) => ({
  variant: QASSA_ATHAR_PAYLOAD_VARIANT,
  animalId: 'sand-cat',
  values: {
    class: 'mammal',
    diet: 'carnivore',
    habitat: 'desert',
    weightKg: 2.5,
    legs: 4,
    ...values,
  },
});

const record = (
  over: Partial<QassaAtharContentRecord> & { values?: Record<string, unknown> },
): QassaAtharContentRecord => ({
  contentItemId: 'item-sand-cat',
  nameAr: 'قط الرمال',
  acceptedAnswers: ['قط الرمال'],
  scopeSlug: 'desert',
  mechanicPayload: payload(over.values),
  ...over,
});

describe('the خمّن المخفي columns', () => {
  it('are the five of D-136, weight and legs as numbers', () => {
    expect(
      QASSA_ATHAR_COLUMNS.map((column) => [
        column.key,
        column.kind,
        column.unit,
      ]),
    ).toEqual([
      ['class', 'categorical', undefined],
      ['diet', 'categorical', undefined],
      ['habitat', 'categorical', undefined],
      ['weightKg', 'numeric', 'kg'],
      ['legs', 'numeric', 'count'],
    ]);
  });

  it('make a playable table out of the test animals', () => {
    expect(validateQassaAtharDataset(QASSA_ATHAR_FIXTURE_DATASET)).toEqual([]);
  });
});

describe('an animal payload', () => {
  it('passes with one value per column', () => {
    expect(qassaAtharPayloadProblems(payload())).toEqual([]);
  });

  it('names each broken column', () => {
    const paths = (raw: unknown) =>
      qassaAtharPayloadProblems(raw).map((problem) => problem.path);
    expect(paths(payload({ diet: 'grass', weightKg: -1 }))).toEqual([
      'mechanicPayload.values.diet',
      'mechanicPayload.values.weightKg',
    ]);
    expect(paths(payload({ legs: '4' }))).toEqual([
      'mechanicPayload.values.legs',
    ]);
    expect(paths(payload({ continent: 'africa' }))).toEqual([
      'mechanicPayload.values.continent',
    ]);
    expect(paths({ ...payload(), animalId: 'Sand Cat' })).toEqual([
      'mechanicPayload.animalId',
    ]);
    expect(paths(undefined)).toEqual(
      expect.arrayContaining([
        'mechanicPayload.variant',
        'mechanicPayload.animalId',
      ]),
    );
  });
});

describe('the list built from published items', () => {
  it('keeps every sound item, with its other names and its Scope', () => {
    const built = buildQassaAtharDataset(qassaAtharFixtureRecords());
    expect(built.excluded).toEqual([]);
    expect(built.dataset).toEqual(QASSA_ATHAR_FIXTURE_DATASET);
    expect(built.contentItemIdByAnimalId.cheetah).toBe('item-cheetah');
  });

  it('leaves out a broken item and plays on', () => {
    const built = buildQassaAtharDataset([
      ...qassaAtharFixtureRecords(),
      record({ values: { habitat: 'moon' } }),
    ]);
    expect(built.dataset.animals).toHaveLength(11);
    expect(built.excluded).toEqual([
      expect.objectContaining({ contentItemId: 'item-sand-cat' }),
    ]);
  });

  it('leaves out both twins that read the same in every column', () => {
    const twin = record({
      contentItemId: 'item-lion-twin',
      nameAr: 'أسد آخر',
      acceptedAnswers: ['أسد آخر'],
      mechanicPayload: {
        ...payload({ habitat: 'savanna', weightKg: 199 }),
        animalId: 'lion-twin',
      },
    });
    const built = buildQassaAtharDataset([...qassaAtharFixtureRecords(), twin]);
    expect(built.dataset.animals.map((animal) => animal.id)).not.toContain(
      'lion',
    );
    expect(built.excluded.map((entry) => entry.contentItemId).sort()).toEqual([
      'item-lion',
      'item-lion-twin',
    ]);
  });

  it('keeps the first of two items that share an id or a name', () => {
    const sameName = record({
      contentItemId: 'item-other',
      nameAr: 'الفهد',
      acceptedAnswers: ['الفهد'],
    });
    const sameAlias = record({
      contentItemId: 'item-alias',
      acceptedAnswers: ['قط الرمال', 'الزيبرا'],
      mechanicPayload: { ...payload(), animalId: 'sand-cat-2' },
      nameAr: 'قط الرمال ٢',
    });
    const built = buildQassaAtharDataset([
      ...qassaAtharFixtureRecords(),
      sameName,
      sameAlias,
    ]);
    expect(built.excluded.map((entry) => entry.contentItemId)).toEqual([
      'item-other',
      'item-alias',
    ]);
    expect(built.contentItemIdByAnimalId.cheetah).toBe('item-cheetah');
  });

  it('survives the runtime snapshot unchanged', () => {
    const { dataset } = buildQassaAtharDataset(qassaAtharFixtureRecords());
    expect(parseQassaAtharDataset(serializeQassaAtharDataset(dataset))).toEqual(
      dataset,
    );
    expect(parseQassaAtharDataset('nope')).toBeUndefined();
    expect(parseQassaAtharDataset(undefined)).toBeUndefined();
  });
});

describe('an animal against the published list', () => {
  const others = QASSA_ATHAR_FIXTURE_DATASET.animals;
  const animal = (over: Record<string, unknown> = {}) => ({
    id: 'sand-cat',
    nameAr: 'قط الرمال',
    scopeId: 'desert',
    values: payload().values as Record<string, string | number>,
    ...over,
  });

  it('fits when nothing clashes', () => {
    expect(qassaAtharConflicts(animal(), others)).toEqual([]);
  });

  it('names the twin, the shared name and the repeated id', () => {
    expect(
      qassaAtharConflicts(animal({ values: { ...others[0].values } }), others),
    ).toEqual([expect.stringContaining('«الأسد»')]);
    expect(
      qassaAtharConflicts(animal({ aliasesAr: ['الشيتا'] }), others),
    ).toEqual([expect.stringContaining('«الشيتا»')]);
    expect(qassaAtharConflicts(animal({ id: 'lion' }), others)).toEqual([
      expect.stringContaining('"lion"'),
    ]);
  });

  it('refuses a weight the table would print like another one', () => {
    expect(
      qassaAtharConflicts(
        animal({ values: { ...animal().values, weightKg: 199.01 } }),
        others,
      ),
    ).toEqual([expect.stringContaining('«199 كجم»')]);
  });
});
