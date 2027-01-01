import { familyBankEntityId } from '../../content-engine/domain/family-bank';
import {
  closestSoundLengthMedia,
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

describe('the sound of a question that asks how long it is', () => {
  const sound = (url: string) => ({ type: 'audio', assets: [{ url }] });
  const read = (item: unknown) =>
    closestSoundLengthMedia(
      item as Parameters<typeof closestSoundLengthMedia>[0],
    )?.assets?.[0]?.url;
  const metadata = { entityId: familyBankEntityId('scream-length', 'k') };

  it('is the whole of it', () => {
    expect(read({ metadata, media: sound('/whole.mp3') })).toBe('/whole.mp3');
    // Published while the question played only the opening.
    expect(
      read({
        metadata,
        media: sound('/opening.mp3'),
        revealMedia: sound('/whole.mp3'),
      }),
    ).toBe('/whole.mp3');
  });

  it('changes no other question', () => {
    const item = { media: sound('/a.mp3'), revealMedia: sound('/b.mp3') };
    expect(read(item)).toBeUndefined();
    expect(
      read({
        ...item,
        metadata: { entityId: familyBankEntityId('song-duration', 'k') },
      }),
    ).toBeUndefined();
  });
});
