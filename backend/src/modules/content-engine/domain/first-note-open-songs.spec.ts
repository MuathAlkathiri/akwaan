import { firstNoteSongsOf } from './first-note-songs';
import {
  openSongEntityId,
  openSongGuidance,
  pinsCoverBatch,
  usedSongLabels,
} from './first-note-open-songs';

const scope = firstNoteSongsOf('zaman-al-tayyibin')!;
const pinId = (index: number) => `itunes:track:${scope.songs[index].trackId}`;

describe('من أول نغمة open songs', () => {
  it('says the pins cover a batch while enough singers are unused', () => {
    expect(
      pinsCoverBatch(scope, {
        count: 5,
        variantKeys: [
          'icon-artist',
          'icon-era',
          'known-artist',
          'icon-artist',
          'icon-era',
        ],
      }),
    ).toBe(true);
  });

  it('says they do not once the unused pins run short', () => {
    // The staging batch of 2026-12-11: fifteen of nineteen used, five asked.
    const usedEntityIds = scope.songs.slice(0, 15).map((_, i) => pinId(i));
    expect(
      pinsCoverBatch(scope, {
        count: 5,
        variantKeys: [
          'icon-artist',
          'icon-era',
          'known-artist',
          'icon-artist',
          'icon-era',
        ],
        usedEntityIds,
      }),
    ).toBe(false);
  });

  it('counts a singer once: one song per singer in a batch', () => {
    const singers = new Set(scope.songs.map((song) => song.artist.artistId));
    expect(
      pinsCoverBatch(scope, { count: singers.size + 1, variantKeys: [] }),
    ).toBe(false);
  });

  it('gives a pinned song its pin id, however the title is spelt', () => {
    const pin = scope.songs[0];
    expect(
      openSongEntityId('zaman-al-tayyibin', scope, {
        titles: [pin.titleAr],
      }),
    ).toBe(pinId(0));
  });

  it('gives an unpinned song an id that survives spelling', () => {
    const a = openSongEntityId('zaman-al-tayyibin', scope, {
      titles: ['أغنية لا وجود لها'],
    });
    const b = openSongEntityId('zaman-al-tayyibin', scope, {
      titles: ['اغنيه لا وجود لها'],
    });
    expect(a).toBe(b);
    expect(a.startsWith('first-note:song:zaman-al-tayyibin:')).toBe(true);
  });

  it('lists what was already asked, pinned or not', () => {
    const open = openSongEntityId('zaman-al-tayyibin', scope, {
      titles: ['أغنية لا وجود لها'],
    });
    const labels = usedSongLabels(scope, [pinId(0), open, 'bomb-picture:x']);
    expect(labels).toHaveLength(2);
    expect(labels[0]).toBe(
      `${scope.songs[0].titleAr} — ${scope.songs[0].artist.nameAr}`,
    );
  });

  it('tells the model the era and what not to repeat', () => {
    const text = openSongGuidance({
      maxBidSeconds: 15,
      maxOriginalYear: 1999,
      singers: ['طلال مداح'],
      used: ['مقادير — طلال مداح'],
    });
    expect(text).toContain('1999 or earlier');
    expect(text).toContain('- مقادير — طلال مداح');
    expect(text).not.toContain('RECENT SONGS ONLY');
  });
});
