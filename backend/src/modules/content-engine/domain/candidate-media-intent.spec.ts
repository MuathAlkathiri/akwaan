import { mediaIntentOf, pictureSubjectOf } from './candidate-media-intent';

describe('mediaIntentOf — where the picture must come from', () => {
  const stored = (pictureSubject?: unknown) => ({
    mediaIntent: {
      slotKey: 'item-image',
      subject: 'M1911, Call of Duty: World at War',
      kind: 'object',
      mustNotShow: [],
      ...(pictureSubject !== undefined ? { pictureSubject } : {}),
    },
  });

  it('reads an in-game realm stamped at generation', () => {
    expect(
      mediaIntentOf(
        stored({
          realm: 'in-game',
          title: ' Call of Duty ',
          titleAr: 'كول أوف ديوتي',
        }),
        'item-image',
      )?.pictureSubject,
    ).toEqual({
      realm: 'in-game',
      title: 'Call of Duty',
      titleAr: 'كول أوف ديوتي',
    });
  });

  it('reads no realm as a real photograph, as before', () => {
    expect(mediaIntentOf(stored(), 'item-image')).not.toHaveProperty(
      'pictureSubject',
    );
  });

  it.each([
    ['an unknown realm', { realm: 'real-world', title: 'Call of Duty' }],
    ['no title', { realm: 'in-game', title: '  ' }],
    ['not an object', 'in-game'],
  ])('ignores %s', (_name, value) => {
    expect(pictureSubjectOf(value)).toBeUndefined();
    expect(mediaIntentOf(stored(value), 'item-image')).not.toHaveProperty(
      'pictureSubject',
    );
  });
});
