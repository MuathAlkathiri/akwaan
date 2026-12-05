import {
  FutwizCardReader,
  parseFutwizCard,
  parseFutwizListing,
} from './futwiz-card.reader';
import { fcCardProblems } from '../domain/fc-card.policy';

const player = {
  line_id: 120722,
  pid: 151226691,
  common_name: 'Mbappe',
  builder_name: 'Mbappe',
  rating: 92,
  att1: 97,
  att2: 92,
  att3: 81,
  att4: 93,
  att5: 30,
  att6: 77,
  club: 243,
  nation: 18,
  league: 53,
  position: 'ST',
  position2: 'LW',
  position3: null,
  position4: null,
  skillmoves: 5,
  weakfoot: 4,
  foot: 'Right',
  playstyles: 'quickstep',
  playstyles_plus: 'finesseshot',
  pscount: 1,
  pspcount: 1,
};
const html = (edition: string, frame: string) =>
  `<html><img class="fc25-card__art" src="https://cdn.futwiz.com/cdn-cgi/image/width=3840/assets/img/${edition}/items/${frame}.png?v=1"><script>self.__next_f.push([1,${JSON.stringify(`51:["$",null,{"player":${JSON.stringify(player)}}]`)}])</script></html>`;

describe('Futwiz card reader', () => {
  it('reads FC26 gold and FC27 gold frames from the actual image URL', () => {
    for (const [edition, frame] of [
      ['fc26', 'gold-rare'],
      ['fc27', '1_3'],
    ] as const) {
      const card = parseFutwizCard(
        html(edition, frame),
        `https://www.futwiz.com/${edition}/player/mbappe/120722`,
        '2026-12-03',
      );
      expect(card.frameFile).toBe(`${edition}/items/${frame}.png`);
      expect(fcCardProblems(card)).toEqual([]);
    }
  });

  it('does not infer frame from face id and blocks a missing player payload', () => {
    expect(
      parseFutwizCard(
        '<html></html>',
        'https://www.futwiz.com/fc27/player/x/1',
        '2026-12-03',
      ),
    ).toEqual({
      source: 'https://www.futwiz.com/fc27/player/x/1',
      readAt: '2026-12-03',
    });
  });

  it('parses the listing without mistaking another edition for this one', () => {
    const listing = parseFutwizListing(
      'Showing 1-1 of 1 players <a href="/fc26/player/a/1"></a><a href="/fc27/player/b/2"></a>',
      'fc27',
    );
    expect(listing.urls).toEqual(['https://www.futwiz.com/fc27/player/b/2']);
    expect(listing.shown).toBe(1);
  });

  it('rejects a result count with missing player links', async () => {
    const reader = new FutwizCardReader({
      fetchImpl: jest.fn().mockResolvedValue({
        ok: true,
        text: async () =>
          'Showing 1-40 of 136 players <a href="/fc27/player/a/1"></a>',
      }),
    });
    await expect(reader.listing('fc27', 'icon')).rejects.toThrow(
      'FUTWIZ_LISTING_INCOMPLETE',
    );
  });

  it('fails loudly on an empty challenge page', async () => {
    const reader = new FutwizCardReader({
      fetchImpl: jest.fn().mockResolvedValue({
        ok: true,
        text: async () => '<html>Attention Required!</html>',
      }),
    });
    await expect(reader.listing('fc27', 'icon')).rejects.toThrow(
      'FUTWIZ_CHALLENGE',
    );
  });
});
