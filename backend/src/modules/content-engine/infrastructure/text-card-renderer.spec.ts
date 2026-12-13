import { SvgRasterizer } from './svg-rasterizer';
import { measureTextRuns, renderTextCard } from './text-card-renderer';
import { readTextCard } from '../domain/bomb-text-card';
import { TEXT_CARD_SAMPLES } from '../domain/bomb-text-card.fixtures';

/**
 * The Bomb text card (D-140) drawn for real, by the renderer that draws every
 * composed picture: each length tier of a lyric and of a question comes out
 * as a PNG of the card, with its Arabic shaped and measured.
 */
describe('the Bomb text card, rendered (D-140)', () => {
  const rasterizer = new SvgRasterizer();
  const toPng = (svg: string) => rasterizer.toPng(svg);
  const sizeOf = async (png: Buffer) => {
    const sharp = (
      (await import('sharp')) as unknown as {
        default: (input: Buffer) => {
          metadata: () => Promise<{
            width?: number;
            height?: number;
            format?: string;
          }>;
        };
      }
    ).default;
    return sharp(png).metadata();
  };

  it('measures Arabic as the renderer shapes it', async () => {
    const runs = [
      { text: 'ماجد', size: 64, weight: 800 },
      // The same letters kept apart by a zero-width non-joiner.
      { text: 'م\u200cا\u200cج\u200cد', size: 64, weight: 800 },
      { text: 'أنا وأخي', size: 64, weight: 800 },
      { text: 'أنا', size: 64, weight: 800 },
    ];
    const widths = await measureTextRuns(runs, toPng);
    const width = (text: string) => widths.get(`800|64|${text}`)!;
    for (const run of runs) expect(width(run.text)).toBeGreaterThan(0);
    // The renderer joins Arabic: the word and its letters held apart are
    // two different drawings, so the layout measures what it will draw.
    expect(width('ماجد')).not.toBe(width('م\u200cا\u200cج\u200cد'));
    expect(width('أنا وأخي')).toBeGreaterThan(width('أنا'));
  }, 30000);

  it.each(TEXT_CARD_SAMPLES.map((sample) => [sample.name, sample] as const))(
    'draws %s as a PNG in its tier',
    async (_name, sample) => {
      const { png, drawing } = await renderTextCard(
        readTextCard(sample.text),
        toPng,
      );
      expect(drawing.size).toBe(sample.size);
      expect(drawing.lines).toBeGreaterThanOrEqual(1);
      expect(drawing.lines).toBeLessThanOrEqual(6);
      const meta = await sizeOf(png);
      expect(meta.format).toBe('png');
      expect([meta.width, meta.height]).toEqual([
        drawing.width,
        drawing.height,
      ]);
      // The lyric's box and ask line are drawn only for a lyric.
      expect(drawing.svg.includes('stroke-dasharray')).toBe(
        sample.kind === 'lyric',
      );
    },
    30000,
  );
});
