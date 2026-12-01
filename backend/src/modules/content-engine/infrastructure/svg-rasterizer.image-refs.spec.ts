import { SvgRasterizer } from './svg-rasterizer';

/**
 * What a drawing may reference, settled by running the rasteriser.
 *
 * This exists because the lineup board shipped drawing its faces from asset
 * URLs, and nobody could see it was wrong: the library held no faces, so no
 * face was ever drawn. The failure is silent — the rasteriser raises nothing,
 * returns a valid PNG, and simply leaves the picture out. Eleven empty
 * circles, and no error to explain them.
 *
 * So the rule is pinned here rather than written in a comment: a composer
 * inlines bytes, never an address.
 */
describe('what the rasteriser will draw a picture from', () => {
  const rasterizer = new SvgRasterizer();

  /** A 16×16 red square, as bytes. */
  const redSquare = async (): Promise<Buffer> => {
    const sharp = (await import('sharp')).default;
    return sharp({
      create: {
        width: 16,
        height: 16,
        channels: 3,
        background: { r: 255, g: 0, b: 0 },
      },
    })
      .png()
      .toBuffer();
  };

  const drawing = (href: string) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40">` +
    `<rect width="40" height="40" fill="#ffffff"/>` +
    `<image href="${href}" x="4" y="4" width="32" height="32"/>` +
    `</svg>`;

  /** How much of the drawing the referenced picture actually covered. */
  const redPixels = async (svg: string): Promise<number> => {
    const sharp = (await import('sharp')).default;
    const png = await rasterizer.toPng(svg);
    const { data, info } = await sharp(png)
      .raw()
      .toBuffer({ resolveWithObject: true });
    let red = 0;
    for (let i = 0; i < data.length; i += info.channels) {
      if (data[i] > 200 && data[i + 1] < 60 && data[i + 2] < 60) red += 1;
    }
    return red;
  };

  it('draws a picture inlined as a data URI', async () => {
    const bytes = await redSquare();
    const href = `data:image/png;base64,${bytes.toString('base64')}`;
    expect(await redPixels(drawing(href))).toBe(32 * 32);
  });

  it('draws NOTHING from an https address, and raises nothing either', async () => {
    // The silence is the hazard: a valid PNG comes back with the picture
    // missing, so the only symptom is a board that looks broken in play.
    expect(
      await redPixels(drawing('https://cdn.example.test/face.png')),
    ).toBe(0);
  });

  it('draws NOTHING from an asset path, and raises nothing either', async () => {
    expect(
      await redPixels(drawing('/uploads/world-content/content-items/face.png')),
    ).toBe(0);
  });
});
