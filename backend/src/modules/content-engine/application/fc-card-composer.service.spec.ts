import {
  FcCardComposer,
  FcCardCompositionError,
  type FcCardLayers,
} from './fc-card-composer.service';
import {
  FC_PILL_STYLE,
  FC_PILLS,
  FC_CARD_BOX,
  FC_STAT_ORDER,
  FC_MASK_SETS,
} from '../domain/fc-card-layout';
import type { FcCardRecord } from '../domain/fc-card.policy';
import { SvgRasterizer } from '../infrastructure/svg-rasterizer';

const bytes = (seed: number): Buffer => Buffer.from([seed, seed, seed, seed]);

const layers: FcCardLayers = {
  frame: bytes(1),
  face: bytes(2),
  flag: bytes(3),
  league: bytes(4),
  club: bytes(5),
  playStyles: [bytes(6)],
};

const card: FcCardRecord = {
  cardId: 'fc27:231747',
  edition: 'fc27',
  rarity: 'gold-rare',
  frameFile: 'fc27/items/1_3.png',
  playerId: '231747',
  nationId: '18',
  leagueId: '53',
  clubId: '243',
  name: 'Mbappe',
  rating: 91,
  position: 'ST',
  altPositions: ['LW'],
  stats: { pac: 96, sho: 91, pas: 80, dri: 92, def: 29, phy: 76 },
  playStyles: [{ key: 'quickstep', plus: true }],
  skillMoves: 5,
  weakFoot: 4,
  foot: 'R',
  source: 'https://www.futwiz.com/en/fc27/players',
  readAt: '2026-12-04',
};

const composer = new FcCardComposer(new SvgRasterizer());
const svg = (hide?: Parameters<typeof composer.buildSvg>[0]['hide']) =>
  composer.buildSvg({ card, layers, hide });

describe('FcCardComposer', () => {
  it('draws the whole card when nothing is hidden', () => {
    const out = svg();
    expect(out).toContain('Mbappe');
    expect(out).toContain('>91<');
    expect(out).toContain('>ST<');
    for (const key of FC_STAT_ORDER) {
      expect(out).toContain(`>${key.toUpperCase()}<`);
      expect(out).toContain(`>${card.stats[key]}<`);
    }
    // five images: frame, face, flag, league, club, plus one playstyle
    expect(out.match(/<image /g)).toHaveLength(6);
  });

  it('sizes the box to EA’s own card and contains the frame rather than stretching it', () => {
    const out = svg();
    expect(out).toContain(`viewBox="0 0 ${FC_CARD_BOX.w} ${FC_CARD_BOX.h}"`);
    // contained art is narrower than the box, so it cannot start at x="0"
    expect(out).not.toMatch(/<image x="0" y="0"/);
  });

  it('leaves a hidden slot EMPTY rather than substituting anything (D-113)', () => {
    const out = svg(['face', 'name']);
    expect(out).not.toContain('Mbappe');
    // one image fewer, and nothing drawn in its place
    expect(out.match(/<image /g)).toHaveLength(5);
    expect(out).not.toMatch(/silhouette|placeholder|\?|blur|filter=/i);
    // the rest of the card is untouched
    expect(out).toContain('>91<');
    expect(out).toContain('>ST<');
  });

  it('hides a stat with its label, and no other column', () => {
    const out = svg(['pac']);
    expect(out).not.toContain('>PAC<');
    expect(out).not.toContain('>96<');
    expect(out).toContain('>SHO<');
    expect(out).toContain('>91<');
  });

  it('drops each badge independently', () => {
    expect(svg(['clubBadge']).match(/<image /g)).toHaveLength(5);
    expect(
      svg(['clubBadge', 'leagueLogo', 'nationFlag']).match(/<image /g),
    ).toHaveLength(3);
  });

  it('keeps the flag as the only badge that moves a who-is-the-player band', () => {
    // frame + PlayStyle+ always; the flag only where the band keeps it.
    const counts = (['easy', 'medium', 'hard'] as const).map(
      (band) =>
        svg(FC_MASK_SETS['who-is-the-player'][band]).match(/<image /g)!.length,
    );
    expect(counts).toEqual([3, 2, 3]);
    for (const band of ['easy', 'medium', 'hard'] as const) {
      const out = svg(FC_MASK_SETS['who-is-the-player'][band]);
      expect(out).not.toContain('Mbappe');
      expect(out).toContain('>PAC<');
    }
  });

  it('draws the walkout with badges, rating and position only', () => {
    const out = svg(FC_MASK_SETS.walkout);
    expect(out.match(/<image /g)).toHaveLength(4); // frame, flag, league, club
    expect(out).toContain('>91<');
    expect(out).toContain('>ST<');
    expect(out).not.toContain('>PAC<');
    expect(out).not.toContain('SM 5');
    expect(out).not.toContain('>LW<');
  });

  it('refuses to compose without a frame', () => {
    expect(() =>
      composer.buildSvg({
        card,
        layers: { ...layers, frame: Buffer.alloc(0) },
      }),
    ).toThrow(FcCardCompositionError);
  });

  it('omits a layer it was never given instead of drawing a gap', () => {
    const out = composer.buildSvg({
      card,
      layers: { frame: layers.frame },
    });
    expect(out.match(/<image /g)).toHaveLength(1);
    expect(out).toContain('Mbappe');
  });

  it('escapes a name so it cannot break the document', () => {
    const out = composer.buildSvg({
      card: { ...card, name: 'A & B <script>' },
      layers,
    });
    expect(out).toContain('A &amp; B &lt;script&gt;');
    expect(out).not.toContain('<script>');
  });

  it('scales every element together', () => {
    const one = composer.buildSvg({ card, layers, scale: 1 });
    const two = composer.buildSvg({ card, layers, scale: 2 });
    expect(two).toContain(
      `viewBox="0 0 ${FC_CARD_BOX.w * 2} ${FC_CARD_BOX.h * 2}"`,
    );
    const size = (s: string) => Number(/font-size="([\d.]+)"/.exec(s)![1]);
    expect(size(two) / size(one)).toBeCloseTo(2, 6);
  });

  it('draws our three pills, and drops the one a question hides', () => {
    const out = svg();
    expect(out).toContain(`fill="${FC_PILL_STYLE.fill}"`);
    expect(out).toContain('>LW<');
    expect(out).toContain('>Right<');
    expect(out).toContain(`>SM ${card.skillMoves}<`);
    expect(out).toContain(`>WF ${card.weakFoot}<`);

    // D-113: a hidden slot is left empty, pill and all.
    const hidden = svg(['skillWeakFoot']);
    expect(hidden).not.toContain(`>SM ${card.skillMoves}<`);
    expect(hidden).not.toContain(`>WF ${card.weakFoot}<`);
    expect(hidden).toContain('>Right<'); // the foot line stays
  });

  it('draws every alternate position, a third pill included', () => {
    const out = composer.buildSvg({
      card: { ...card, altPositions: ['CB', 'CDM', 'CM'] },
      layers,
    });
    for (const position of ['CB', 'CDM', 'CM'])
      expect(out).toContain(`>${position}<`);
  });

  it('fits five alternate-position pills above the skills panel (Bellingham, Raphinha)', () => {
    const tag = FC_PILLS.altPosition;
    expect(tag.y + 5 * tag.h).toBeLessThanOrEqual(FC_PILLS.statsPanel.y);
    const out = composer.buildSvg({
      card: { ...card, altPositions: ['CDM', 'CM', 'LM', 'ST', 'LW'] },
      layers,
    });
    for (const position of ['CDM', 'CM', 'LM', 'ST', 'LW'])
      expect(out).toContain(`>${position}<`);
  });

  it('embeds a WebP layer as PNG, so a Gold frame is drawn rather than dropped', async () => {
    const sharp = (await import('sharp')).default;
    const webp = await sharp({
      create: { width: 4, height: 4, channels: 4, background: '#c9a227' },
    })
      .webp()
      .toBuffer();
    const rasterizer = new SvgRasterizer();
    const png = await rasterizer.rasterToPng(webp);
    expect(png.subarray(1, 4).toString('latin1')).toBe('PNG');
    const seen: string[] = [];
    const spy = {
      rasterToPng: (bytes: Buffer) => rasterizer.rasterToPng(bytes),
      toPng: async (svgText: string) => {
        seen.push(svgText);
        return Buffer.from('out');
      },
    };
    await new FcCardComposer(spy as never).compose({
      card,
      layers: { ...layers, frame: webp },
    });
    expect(seen[0]).toContain(png.toString('base64'));
    expect(seen[0]).not.toContain(webp.toString('base64'));
  });
});
