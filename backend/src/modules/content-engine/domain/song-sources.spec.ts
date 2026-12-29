import { FIRST_NOTE_SONG_REGISTRY } from './first-note-songs.data';
import {
  SONG_SOURCE_READERS,
  SONG_SOURCE_RECIPES,
  songFameScore,
  sourceSingersOf,
  trendOnlyCheck,
  viralPartIssue,
} from './song-sources';

describe('the ways songs are found', () => {
  it('are sound data', () => {
    const keys = SONG_SOURCE_RECIPES.map(({ key }) => key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const recipe of SONG_SOURCE_RECIPES) {
      expect(SONG_SOURCE_READERS).toContain(recipe.reader);
      expect(recipe.nameAr).toMatch(/[\u0600-\u06ff]/);
    }
  });

  it('have checked singers in every Scope that finds songs', () => {
    const count = (scopeKey: string) =>
      sourceSingersOf(scopeKey, 'today', FIRST_NOTE_SONG_REGISTRY).length +
      sourceSingersOf(scopeKey, 'classic', FIRST_NOTE_SONG_REGISTRY).length;
    for (const scopeKey of ['saudi-music', 'iraqi-music', 'zaman-al-tayyibin'])
      expect(count(scopeKey)).toBeGreaterThan(5);
    expect(count('spacetoon-anime')).toBe(0);
  });

  it('list a singer once, with every store id', () => {
    const [ayed, ...rest] = sourceSingersOf('saudi-music', 'today', {}, [
      { nameAr: 'فلان', nameLatin: 'X', artistIds: [1], names: ['X'] },
      { nameAr: 'فلان', nameLatin: 'X', artistIds: [2], names: ['XX'] },
    ]).filter(({ nameLatin }) => nameLatin === 'X');
    expect(ayed.artistIds).toEqual([1, 2]);
    expect(rest).toEqual([]);
  });

  it('puts the longest in the chart first', () => {
    const chart = (days: number) =>
      songFameScore({ source: 'saudi-chart', days, peak: 1 });
    const views = songFameScore({
      source: 'youtube-views',
      views: 9e8,
      url: '',
      readOn: '',
    });
    expect(chart(900)).toBeGreaterThan(chart(40));
    expect(chart(40)).toBeGreaterThan(views);
    expect(views).toBeGreaterThan(
      songFameScore({ source: 'store-rank', rank: 2 }),
    );
  });
});

describe('songs known only as a trend', () => {
  const named = (title: string, singer: string) => ({
    trackId: 5,
    titles: [title],
    singers: [singer],
  });

  it('are the owner’s three, and only إليانا’s «غزالي»', () => {
    const isTrend = trendOnlyCheck();
    expect(isTrend(named('كوتو موتو', 'أي أحد'))).toBe(true);
    expect(isTrend(named('كتكاتي', 'أي أحد'))).toBe(true);
    expect(isTrend(named('Ghazali', 'Elyanna'))).toBe(true);
    expect(isTrend(named('غزالي', 'سعد لمجرد'))).toBe(false);
    expect(isTrend(named('عفتني', 'صباح محمود'))).toBe(false);
  });

  it('are those flagged in the library, by track or by title and singer', () => {
    const isTrend = trendOnlyCheck([
      {
        trackId: 9,
        titleAr: 'عفتني',
        titleStore: 'Eftny',
        singerAr: 'صباح محمود',
        singerLatin: 'Sabah Mahmod',
      },
    ]);
    expect(isTrend({ trackId: 9, titles: [], singers: [] })).toBe(true);
    expect(isTrend(named('عفتني', 'صباح محمود'))).toBe(true);
    expect(isTrend(named('عفتني', 'غيره'))).toBe(false);
  });

  it('keep the exact part, from its source', () => {
    const part = { sourceUrl: 'https://a.b/c', startSeconds: 3, endSeconds: 9 };
    expect(viralPartIssue(part)).toBeNull();
    expect(viralPartIssue({ ...part, endSeconds: 3 })).toContain('end');
    expect(viralPartIssue({ ...part, sourceUrl: 'x' })).toContain('source');
  });
});
