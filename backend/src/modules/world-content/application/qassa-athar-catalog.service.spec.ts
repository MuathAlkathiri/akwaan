import { qassaAtharFixtureRecords } from '../../live-game-sessions/domain/qassa-athar.fixture';
import { QassaAtharCatalogService } from './qassa-athar-catalog.service';

/** The fixture animals as the database returns them. */
const documents = () =>
  qassaAtharFixtureRecords().map((record) => ({
    _id: record.contentItemId,
    scopeId: `scope-${record.scopeSlug}`,
    prompt: { ar: record.nameAr },
    answerPayload: { mode: 'match', acceptedAnswers: record.acceptedAnswers },
    mechanicPayload: record.mechanicPayload,
  }));

function service(found = documents(), mechanic: unknown = { _id: 'qassa' }) {
  const items = {
    listReadyForChallengeType: jest.fn().mockResolvedValue(found),
  };
  const subject = new QassaAtharCatalogService(
    { findBySlug: jest.fn().mockResolvedValue(mechanic) } as never,
    items as never,
    {
      findByIds: jest.fn((ids: string[]) =>
        Promise.resolve(
          ids.map((id) => ({ _id: id, slug: id.replace('scope-', '') })),
        ),
      ),
    } as never,
  );
  return { subject, items };
}

describe('QassaAtharCatalogService', () => {
  it('builds the World’s list from its ready items, with Scope slugs', async () => {
    const { subject, items } = service();
    const catalog = await subject.load({ worldId: 'w' });
    expect(items.listReadyForChallengeType).toHaveBeenCalledWith(
      expect.objectContaining({ challengeTypeId: 'qassa', worldId: 'w' }),
    );
    expect(catalog.dataset.animals).toHaveLength(11);
    expect(
      catalog.dataset.animals.find((animal) => animal.id === 'ostrich')
        ?.scopeId,
    ).toBe('birds');
    expect(
      catalog.dataset.animals.find((animal) => animal.id === 'cheetah')
        ?.aliasesAr,
    ).toEqual(['الشيتا']);
  });

  it('is empty when the mechanic does not exist', async () => {
    const { subject } = service(documents(), null);
    expect((await subject.load()).dataset.animals).toEqual([]);
  });

  it('names what stops a new animal joining the published list', async () => {
    const { subject } = service();
    const twinOfLion = {
      contentItemId: 'new',
      nameAr: 'أسد آخر',
      acceptedAnswers: ['أسد آخر'],
      scopeSlug: 'wild',
      mechanicPayload: {
        variant: 'qassa-athar-animal',
        animalId: 'other-lion',
        values: {
          class: 'mammal',
          diet: 'carnivore',
          habitat: 'savanna',
          weightKg: 199,
          legs: 4,
        },
      },
    };
    expect(await subject.conflictsFor(twinOfLion, 'w')).toEqual([
      expect.stringContaining('«الأسد»'),
    ]);
    // Re-saving a published animal is not a clash with itself.
    const lion = qassaAtharFixtureRecords()[0];
    expect(await subject.conflictsFor(lion, 'w')).toEqual([]);
  });
});
