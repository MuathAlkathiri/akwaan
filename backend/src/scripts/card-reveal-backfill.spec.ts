import { wholeCardFor } from './card-reveal-backfill';

describe('the whole card of a question written before it was stored', () => {
  const pictures = new Map([
    ['one', { full: 'whole', ratingErased: 'erased' }],
    ['two', { ratingErased: 'erased' }],
  ]);
  const question = (key: string, more = {}) => ({
    metadata: { entityId: `family-bank:card-rating:${key}` },
    media: { assets: [{ url: 'erased' }] },
    ...more,
  });

  it('is the one of the same card', () => {
    expect(wholeCardFor(question('one'), pictures)).toEqual({ url: 'whole' });
  });

  it.each([
    ['another family', { metadata: { entityId: 'family-bank:other:one' } }],
    ['one that has it', { revealMedia: { assets: [{}] } }],
    ['a changed picture', { media: { assets: [{ url: 'edited' }] } }],
  ])('is left out for %s', (_, more) => {
    expect(wholeCardFor(question('one', more), pictures)).toHaveProperty(
      'skip',
    );
  });

  it('is left out while it is not stored', () => {
    expect(wholeCardFor(question('two'), pictures)).toHaveProperty('skip');
  });
});
