import {
  closestRevealSound,
  normalizeRuntimeSlider,
} from './start-closest-gameplay.use-case';

describe('«تقليد الصوت» recording length in play', () => {
  it('keeps the approved colour part out of the slider a player is sent', () => {
    const slider = normalizeRuntimeSlider({
      mode: 'colour-hue',
      min: 0,
      max: 360,
      paint: { picture: '/uploads/a.png' },
    });
    expect(slider).toEqual({ mode: 'colour-hue', min: 0, max: 360 });
  });

  const recordSeconds = (maxRecordSeconds?: number) => {
    const slider = normalizeRuntimeSlider({
      mode: 'voice-mimic',
      min: 0,
      max: 100,
      clipKind: 'speech',
      ...(maxRecordSeconds === undefined ? {} : { maxRecordSeconds }),
    } as Parameters<typeof normalizeRuntimeSlider>[0]) as {
      maxRecordSeconds?: number;
    };
    return slider.maxRecordSeconds;
  };

  it.each([
    [undefined, 4],
    [3, 3],
    [4, 4],
    [8, 4],
    [10, 4],
  ])('an item that says %s records for %i s', (authored, played) => {
    expect(recordSeconds(authored)).toBe(played);
  });
});

describe('the sound a reveal plays', () => {
  const full = (over: Record<string, unknown> = {}, type = 'audio') => ({
    media: { type: 'audio', assets: [{ url: '/uploads/start.mp3' }] },
    revealMedia: {
      type,
      assets: [{ url: '/uploads/full.mp3', durationMs: 12_400, ...over }],
    },
  });
  const read = (item: unknown) =>
    closestRevealSound(item as Parameters<typeof closestRevealSound>[0]);

  it('is the item’s reveal audio, with its length', () => {
    expect(read(full())).toEqual({ url: '/uploads/full.mp3', seconds: 12.4 });
  });

  it.each([
    ['no length', full({ durationMs: undefined })],
    ['too long', full({ durationMs: 61_000 })],
    [
      'the clip the question already played',
      full({ url: '/uploads/start.mp3' }),
    ],
    ['a picture', full({}, 'image')],
    ['nothing', { media: null }],
  ])('is not taken from %s', (_, item) => {
    expect(read(item)).toBeUndefined();
  });
});
