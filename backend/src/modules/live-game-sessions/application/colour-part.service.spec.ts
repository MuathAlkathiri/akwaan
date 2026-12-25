import sharp from 'sharp';
import { colourPartVersion } from '../domain/colour-part';
import { ColourPartService } from './colour-part.service';

const url = '/uploads/world-content/content-items/engine-ab.png';

/** Grey, with a blue square filling its left half. */
async function halfBlue(): Promise<Buffer> {
  const blue = await sharp({
    create: { width: 50, height: 100, channels: 3, background: '#145adc' },
  })
    .png()
    .toBuffer();
  return sharp({
    create: { width: 100, height: 100, channels: 3, background: '#808080' },
  })
    .composite([{ input: blue, left: 0, top: 0 }])
    .png()
    .toBuffer();
}

const question = (paint: unknown, correctValue = 219) => ({
  media: { type: 'image', assets: [{ url }] },
  answerPayload: { mode: 'closest', correctValue },
  mechanicPayload: {
    closestSlider: { mode: 'colour-hue', min: 0, max: 360, paint },
  },
});

function setUp(item: ReturnType<typeof question> | null, bytes: Buffer | null) {
  const reads: string[] = [];
  const service = new ColourPartService(
    { findById: () => Promise.resolve(item) } as never,
    {
      readByUrl: (asked: string) => {
        reads.push(asked);
        return Promise.resolve(bytes && { bytes, mimetype: 'image/png' });
      },
    } as never,
  );
  return { service, reads };
}

describe('ColourPartService', () => {
  const approved = question({ picture: url });
  const version = colourPartVersion(approved)!;

  it('serves the picture in grey, never in colour', async () => {
    const { service } = setUp(approved, await halfBlue());
    const picture = await service.layer('q1', version, 'picture');
    const { data, info } = await sharp(picture!)
      .removeAlpha()
      .toColourspace('srgb')
      .raw()
      .toBuffer({ resolveWithObject: true });
    for (let i = 0; i < data.length; i += info.channels * 997) {
      expect(Math.abs(data[i] - data[i + 1])).toBeLessThanOrEqual(2);
      expect(Math.abs(data[i] - data[i + 2])).toBeLessThanOrEqual(2);
    }
  });

  it('opens the cover over the asked part alone', async () => {
    const { service } = setUp(approved, await halfBlue());
    const cover = await service.layer('q1', version, 'cover');
    const { data, info } = await sharp(cover!)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const alpha = (x: number, y: number) =>
      data[(y * info.width + x) * info.channels + info.channels - 1];
    const middle = Math.floor(info.height / 2);
    expect(alpha(Math.floor(info.width * 0.25), middle)).toBe(0);
    expect(alpha(Math.floor(info.width * 0.75), middle)).toBe(255);
  });

  it('works a picture out once, however many phones ask', async () => {
    const { service, reads } = setUp(approved, await halfBlue());
    await Promise.all([
      service.layer('q1', version, 'picture'),
      service.layer('q1', version, 'cover'),
      service.layer('q1', version, 'picture'),
    ]);
    expect(reads).toHaveLength(1);
  });

  it('gives nothing for an old version, an unapproved question or no question', async () => {
    const bytes = await halfBlue();
    expect(
      await setUp(approved, bytes).service.layer('q1', 'old', 'cover'),
    ).toBeNull();
    expect(
      await setUp(question(undefined), bytes).service.layer(
        'q1',
        version,
        'cover',
      ),
    ).toBeNull();
    expect(
      await setUp(null, bytes).service.layer('q1', version, 'cover'),
    ).toBeNull();
  });

  it('gives nothing when the picture has no such part', async () => {
    const { service } = setUp(question({ picture: url }, 60), await halfBlue());
    expect(await service.layer('q1', version, 'cover')).toBeNull();
  });

  it('tries again after the picture could not be read', async () => {
    const { service, reads } = setUp(approved, null);
    expect(await service.layer('q1', version, 'cover')).toBeNull();
    await service.layer('q1', version, 'cover');
    expect(reads).toHaveLength(2);
  });
});
