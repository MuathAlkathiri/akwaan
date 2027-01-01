import { drawTagsOf, songTagsOf, withDrawTags } from './draw-tags';

describe('draw tags: questions that must not meet in one challenge', () => {
  const choice = (mechanicPayload?: Record<string, unknown>) => ({
    prompt: { ar: 'وش عاصمة المغرب؟' },
    answerPayload: { mode: 'multiple_choice' },
    ...(mechanicPayload ? { mechanicPayload } : {}),
  });

  it('writes the tags of an entry on a draft of any kind', () => {
    expect(withDrawTags(choice(), ['pair:a+b'])).toEqual(
      choice({ drawTags: ['pair:a+b'] }),
    );
    const closest = {
      answerPayload: { mode: 'closest', correctValue: 7 },
      mechanicPayload: { closestSlider: { mode: 'numeric-range' } },
    };
    expect(withDrawTags(closest, ['ends:أ|ب'])).toEqual({
      ...closest,
      mechanicPayload: {
        closestSlider: { mode: 'numeric-range' },
        drawTags: ['ends:أ|ب'],
      },
    });
  });

  it('never keeps a tag the model wrote', () => {
    expect(withDrawTags(choice({ drawTags: ['x'] }), ['pair:a+b'])).toEqual(
      choice({ drawTags: ['pair:a+b'] }),
    );
    expect(withDrawTags(choice({ drawTags: ['x'] }), undefined)).toEqual(
      choice(),
    );
    expect(
      withDrawTags(choice({ drawTags: ['x'], other: 1 }), undefined),
    ).toEqual(choice({ other: 1 }));
  });

  it('leaves a draft with no tags untouched, the same object', () => {
    const draft = choice({ other: 1 });
    expect(withDrawTags(draft, undefined)).toBe(draft);
    expect(withDrawTags(draft, [])).toBe(draft);
  });

  it('reads only words', () => {
    expect(
      drawTagsOf({ drawTags: ['pair:a+b', ' ', 3, 'country:sa'] }),
    ).toEqual(['pair:a+b', 'country:sa']);
    expect(drawTagsOf({ drawTags: 'pair:a+b' })).toEqual([]);
    expect(drawTagsOf({})).toEqual([]);
    expect(drawTagsOf(undefined)).toEqual([]);
  });
});

describe('songTagsOf: one song, whichever challenge asks it', () => {
  it('names a store track and a cartoon theme the same way a tag does', () => {
    expect(songTagsOf({ metadata: { entityId: 'itunes:track:42' } })).toEqual([
      'song:42',
    ]);
    const theme = 'first-note:theme:spacetoon:conan';
    expect(songTagsOf({ metadata: { entityId: theme } })).toEqual([
      `song:${theme}`,
    ]);
    expect(
      songTagsOf({ mechanicPayload: { drawTags: [`song:${theme}`, 'x'] } }),
    ).toEqual([`song:${theme}`]);
    expect(songTagsOf({ metadata: { entityId: 'other:1' } })).toEqual([]);
  });
});
