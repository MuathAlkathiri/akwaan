import { careerPathSvg } from './composed-football';

const crest = (club: string) =>
  `https://cdn.example/${encodeURIComponent(club)}.svg`;
const all = (club: string) => crest(club);
const none = () => null;
const stops = ['ليفربول', 'ريال مدريد', 'بايرن ميونخ'];

describe('a career path drawn as crests', () => {
  it('draws one crest per stop, and a question mark after them', () => {
    const svg = careerPathSvg(stops, all)!;
    expect(svg).not.toBeNull();
    expect((svg.match(/<image /g) ?? []).length).toBe(stops.length);
    for (const club of stops) expect(svg).toContain(crest(club));
    expect(svg).toContain('؟');
  });

  /**
   * Two badges and a written name reads as a picture that failed to load.
   * The card is better off as the text question it has always been.
   */
  it('draws nothing at all when one crest is missing', () => {
    const allButOne = (club: string) =>
      club === 'ريال مدريد' ? null : crest(club);
    expect(careerPathSvg(stops, allButOne)).toBeNull();
    expect(careerPathSvg(stops, none)).toBeNull();
  });

  it('refuses a path too short to be a path, or too long to read', () => {
    expect(careerPathSvg(['ليفربول'], all)).toBeNull();
    expect(careerPathSvg([], all)).toBeNull();
    expect(careerPathSvg(['a', 'b', 'c', 'd', 'e', 'f'], all)).toBeNull();
  });

  /**
   * A crest is not a face. A round mask cuts the top off a shield, and a
   * frame behind one fights the crest's own outline — owner, 2026-12-01.
   */
  it('fits each crest whole, with no mask and no frame behind it', () => {
    const svg = careerPathSvg(stops, all)!;
    expect(svg).toContain('preserveAspectRatio="xMidYMid meet"');
    expect(svg).not.toContain('slice');
    expect(svg).not.toContain('clip-path');
  });

  it('gives every stop the same room, so the row stays even', () => {
    const svg = careerPathSvg(stops, all)!;
    const sizes = [
      ...svg.matchAll(/<image [^>]*width="(\d+)" height="(\d+)"/g),
    ];
    expect(sizes).toHaveLength(stops.length);
    expect(new Set(sizes.map((m) => `${m[1]}x${m[2]}`)).size).toBe(1);
  });

  it('reads right to left: the first stop sits rightmost', () => {
    const svg = careerPathSvg(stops, all)!;
    const xs = [...svg.matchAll(/<image href="([^"]+)" x="([-\d.]+)"/g)].map(
      (m) => ({ href: m[1], x: Number(m[2]) }),
    );
    expect(xs).toHaveLength(3);
    expect(xs[0].x).toBeGreaterThan(xs[1].x);
    expect(xs[1].x).toBeGreaterThan(xs[2].x);
    expect(xs[0].href).toBe(crest('ليفربول'));
  });

  it('widens with the number of stops rather than cramming them', () => {
    const three = careerPathSvg(stops, all)!;
    const four = careerPathSvg([...stops, 'يوفنتوس'], all)!;
    const widthOf = (svg: string) => Number(/width="(\d+)"/.exec(svg)![1]);
    expect(widthOf(four)).toBeGreaterThan(widthOf(three));
  });

  it('escapes a crest URL rather than letting it close the attribute', () => {
    const nasty = () => 'https://x/a"onerror="alert(1)';
    const svg = careerPathSvg(['أ', 'ب'], nasty)!;
    expect(svg).not.toContain('onerror="alert');
    expect(svg).toContain('&quot;');
  });
});
