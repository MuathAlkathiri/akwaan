import { normalizeRuntimeSlider } from './start-closest-gameplay.use-case';

describe('«تقليد الصوت» recording length in play', () => {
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
