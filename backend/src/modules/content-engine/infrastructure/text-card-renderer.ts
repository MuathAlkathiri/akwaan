import {
  TEXT_CARD_FONT,
  TextCardContent,
  TextCardDirection,
  TextCardDrawing,
  TextCardRun,
  runKey,
  textCardDirection,
  textCardRuns,
  textCardSvg,
} from '../domain/bomb-text-card';

/** Turns an SVG into PNG bytes: the same renderer must draw and measure. */
export type SvgToPng = (svg: string) => Promise<Buffer>;

type SharpImage = {
  extract: (region: {
    left: number;
    top: number;
    width: number;
    height: number;
  }) => SharpImage;
  trim: (options?: { threshold?: number }) => SharpImage;
  toBuffer: (options: {
    resolveWithObject: true;
  }) => Promise<{ data: Buffer; info: { width: number; height: number } }>;
};
type SharpFactory = (input: Buffer) => SharpImage;

let sharpFactory: SharpFactory | undefined;
const sharp = async (): Promise<SharpFactory> => {
  if (!sharpFactory) {
    const loaded = (await import('sharp')) as unknown as {
      default?: SharpFactory;
    } & SharpFactory;
    sharpFactory = loaded.default ?? loaded;
  }
  return sharpFactory;
};

/** Measured at this many pixels per CSS pixel, then divided back. */
const MEASURE_SCALE = 2;

const escapeXml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Measures every run by drawing it, each on a row of its own in one SVG,
 * and reading the width of the ink on that row. One render for the card.
 */
export async function measureTextRuns(
  runs: readonly TextCardRun[],
  toPng: SvgToPng,
  direction: TextCardDirection = 'rtl',
): Promise<Map<string, number>> {
  const rowHeight = (run: TextCardRun) => Math.ceil(run.size * 2.4);
  const width = Math.ceil(
    Math.max(...runs.map((run) => run.size * (run.text.length + 4))),
  );
  let y = 0;
  const rows = runs.map((run) => {
    const top = y;
    y += rowHeight(run);
    return { run, top, height: rowHeight(run) };
  });
  const height = y;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width * MEASURE_SCALE}" height="${height * MEASURE_SCALE}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="#FFFFFF"/>${rows
    .map(
      ({ run, top, height: h }) =>
        `<text x="${width / 2}" y="${top + h * 0.62}" text-anchor="middle" direction="${direction}" font-family="${TEXT_CARD_FONT}" font-weight="${run.weight}" font-size="${run.size}" fill="#000000">${escapeXml(run.text)}</text>`,
    )
    .join('')}</svg>`;
  const png = await toPng(svg);
  const image = await sharp();
  const widths = new Map<string, number>();
  for (const { run, top, height: h } of rows) {
    // Cut out the row first, then trim it: in one pipeline the library
    // trims the whole image before it cuts.
    const row = await image(png)
      .extract({
        left: 0,
        top: top * MEASURE_SCALE,
        width: width * MEASURE_SCALE,
        height: h * MEASURE_SCALE,
      })
      .toBuffer({ resolveWithObject: true });
    const band = await image(row.data)
      .trim({ threshold: 40 })
      .toBuffer({ resolveWithObject: true })
      .catch(() => null);
    // A row with no ink (an unknown glyph drawn as nothing) trims to the
    // whole band: read that as a word of no width rather than a full line.
    const inked =
      band && band.info.width < width * MEASURE_SCALE ? band.info.width : 0;
    widths.set(runKey(run), inked / MEASURE_SCALE);
  }
  return widths;
}

/** Lays the card out with measured widths and draws it. */
export async function renderTextCard(
  content: TextCardContent,
  toPng: SvgToPng,
): Promise<{ png: Buffer; drawing: TextCardDrawing }> {
  const widths = await measureTextRuns(
    textCardRuns(content),
    toPng,
    textCardDirection(content),
  );
  const drawing = textCardSvg(content, (run) => {
    const width = widths.get(runKey(run));
    // Every run the layout asks for was listed by `textCardRuns`.
    if (width === undefined) {
      throw new Error(`TEXT_CARD_RUN_NOT_MEASURED: ${run.text}`);
    }
    return width;
  });
  return { png: await toPng(drawing.svg), drawing };
}
