import { coverPool, coverSingerIssues, type CoverSinger } from './song-covers';
import { COVER_SINGERS } from './song-covers.data';
import { openSubjects } from './song-sound';

describe('the covers «الدخيل» plays', () => {
  it.each(COVER_SINGERS.map((singer) => [singer.nameAr, singer] as const))(
    '%s: every song has a track, an original singer and a page that says so',
    (_, singer) => {
      expect(coverSingerIssues(singer)).toEqual([]);
    },
  );

  it('make questions in every Scope they are for', () => {
    for (const scopeKey of COVER_SINGERS.flatMap((one) => one.scopeKeys))
      expect(
        openSubjects('odd-singer-out', [], {
          used: new Set(),
          seed: 'seed',
          thisYear: 2026,
          covers: coverPool(scopeKey, COVER_SINGERS),
        }).length,
      ).toBeGreaterThan(5);
    expect(coverPool('no-such-scope', COVER_SINGERS)).toEqual([]);
  });

  it('refuses a song with no proof, a repeat, and the singer’s own song', () => {
    const good = {
      trackId: 1,
      titleAr: 'أغنية',
      original: 'فنان',
      source: { name: 'صفحة', url: 'https://example.org/1' },
    };
    const issues = (songs: CoverSinger['songs']) =>
      coverSingerIssues({
        nameAr: 'صوت',
        artistId: 1,
        scopeKeys: [],
        checkedOn: '2026-12-31',
        songs,
      });
    expect(issues([good])).toEqual([]);
    expect(issues([{ ...good, source: { name: '', url: '' } }])).toHaveLength(
      1,
    );
    expect(issues([{ ...good, original: 'صوت' }])).toHaveLength(1);
    expect(issues([good, { ...good, trackId: 2 }])).toHaveLength(1);
    expect(issues([{ ...good, startSeconds: 29 }])).toHaveLength(1);
  });
});
