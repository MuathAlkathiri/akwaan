import type { FactRecipe } from './fact-recipe';
import {
  type Candidate,
  isWorthReading,
  merged,
  pickSubjects,
  placeOf,
} from './subject-pool';

const one = (arabic: string, over: Partial<Candidate> = {}): Candidate => ({
  arabic,
  english: '',
  kind: 'toy',
  searches: ['a'],
  sites: ['x.example'],
  ownLine: false,
  inList: false,
  ...over,
});
const names = (list: Candidate[]) => list.map(({ arabic }) => arabic);

describe('the order things are read about in', () => {
  it('what a page calls a trend first, then what several sites name', () => {
    const { now } = pickSubjects([
      one('وحيد'),
      one('مشهور', { sites: ['x.example', 'y.example'] }),
      one('ترند', { ownLine: true }),
    ]);
    expect(names(now)).toEqual(['ترند', 'مشهور', 'وحيد']);
  });

  it('one search, or one form, never takes the whole round', () => {
    const many = (search: string, kind: string) =>
      Array.from({ length: 9 }, (_x, at) =>
        one(`${search}${at}`, { searches: [search], kind }),
      );
    const bySearch = pickSubjects(many('a', ''));
    expect(bySearch.now).toHaveLength(5);
    expect(bySearch.later).toHaveLength(4);
    const byForm = pickSubjects([...many('a', 'song'), ...many('b', 'song')]);
    expect(byForm.now).toHaveLength(4);
    expect(byForm.later).toHaveLength(14);
  });

  it('two searches that name one thing are one thing with both', () => {
    const [both, ...rest] = merged([
      one('ترند الثمانينيات'),
      one('الثمانينات', {
        searches: ['b'],
        sites: ['y.example'],
        ownLine: true,
      }),
    ]);
    expect(rest).toEqual([]);
    expect(both).toMatchObject({
      searches: ['a', 'b'],
      sites: ['x.example', 'y.example'],
      ownLine: true,
    });
  });
});

describe('what is worth reading about', () => {
  const recipe = {
    leaveOut: ['product category'],
    mustSpread: true,
    ownLine: ['song'],
  } as FactRecipe;
  const worth = (over: Partial<Candidate>) =>
    isWorthReading(one('زوزو', over), recipe);

  it('leaves out categories, plain chart songs, and what one site only mentions', () => {
    expect(worth({ kind: 'product category', ownLine: true })).toBe(false);
    expect(
      worth({ kind: 'song', inList: true, sites: ['a.com', 'b.com'] }),
    ).toBe(false);
    expect(worth({})).toBe(false);
    expect(worth({ kind: 'song', ownLine: true })).toBe(true);
    expect(worth({ inList: true })).toBe(true);
    expect(worth({ sites: ['a.com', 'b.com'] })).toBe(true);
  });

  it('a recipe without these rules keeps everything', () => {
    expect(isWorthReading(one('زوزو'), {} as FactRecipe)).toBe(true);
  });

  it('knows a page’s own line from the title of a list', () => {
    const list = {
      url: 'https://list.example/x',
      title: 'أشهر ترندات 2026',
      text: 'زوزو\nصار كيكو ترند هالسنة',
    };
    expect(placeOf(['زوزو'], [], [list])).toEqual({
      sites: ['list.example'],
      ownLine: false,
      inList: true,
    });
    expect(placeOf(['كيكو'], [], [list]).ownLine).toBe(true);
  });
});
