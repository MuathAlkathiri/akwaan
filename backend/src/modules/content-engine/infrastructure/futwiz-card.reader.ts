import type { DiscoveryHttpOptions } from './discovery-http';
import type {
  FcCardRecord,
  FcEdition,
  FcRarity,
} from '../domain/fc-card.policy';

const FUTWIZ_ORIGIN = 'https://www.futwiz.com';
export const FUTWIZ_READ_TIMEOUT_MS = 15_000;

export interface FutwizListing {
  urls: string[];
  total: number;
  shown: number;
}

/** The Next.js Flight stream carries the player record even when client HTML is sparse. */
export function flightPlayer(
  html: string,
): Record<string, unknown> | undefined {
  const chunks = [
    ...html.matchAll(/self\.__next_f\.push\(\[1,("(?:\\.|[^"\\])*")\]\)/g),
  ];
  for (const chunk of chunks) {
    let payload: string;
    try {
      payload = JSON.parse(chunk[1]) as string;
    } catch {
      continue;
    }
    const marker = '"player":';
    const at = payload.indexOf(marker);
    if (at < 0) continue;
    const start = payload.indexOf('{', at + marker.length);
    if (start < 0) continue;
    let depth = 0;
    let quoted = false;
    let escaped = false;
    for (let i = start; i < payload.length; i += 1) {
      const char = payload[i];
      if (escaped) {
        escaped = false;
        continue;
      }
      if (quoted && char === '\\') {
        escaped = true;
        continue;
      }
      if (char === '"') {
        quoted = !quoted;
        continue;
      }
      if (quoted) continue;
      if (char === '{') depth += 1;
      if (char === '}') depth -= 1;
      if (depth === 0) {
        try {
          return JSON.parse(payload.slice(start, i + 1)) as Record<
            string,
            unknown
          >;
        } catch {
          return undefined;
        }
      }
    }
  }
  return undefined;
}

export function parseFutwizListing(
  html: string,
  edition: FcEdition,
): FutwizListing {
  const urls = [
    ...new Set(
      [
        ...html.matchAll(
          new RegExp(`href="(\\/${edition}\\/player\\/[^"?#]+)"`, 'g'),
        ),
      ].map((match) => new URL(match[1], FUTWIZ_ORIGIN).toString()),
    ),
  ];
  const summary = /Showing\s+(\d+)\s*[-–]\s*(\d+)\s+of\s+(\d+)\s+players/i.exec(
    html,
  );
  return {
    urls,
    total: summary ? Number(summary[3]) : 0,
    shown: summary ? Number(summary[2]) - Number(summary[1]) + 1 : 0,
  };
}

const number = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) ? value : undefined;
const id = (value: unknown): string | undefined =>
  (typeof value === 'number' || typeof value === 'string') &&
  String(value).trim()
    ? String(value).trim()
    : undefined;
const csv = (value: unknown): string[] | undefined =>
  typeof value === 'string'
    ? value
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean)
    : undefined;

/** Raw records are deliberately not validated or filled in here. */
export function parseFutwizCard(
  html: string,
  source: string,
  readAt: string,
): Partial<FcCardRecord> {
  const player = flightPlayer(html);
  if (!player) return { source, readAt };
  const edition = /^https:\/\/www\.futwiz\.com\/(fc2[67])\/player\//.exec(
    source,
  )?.[1] as FcEdition | undefined;
  const art = /<img\b[^>]*class="[^"]*fc25-card__art[^"]*"[^>]*>/i.exec(
    html,
  )?.[0];
  const artUrl = art && /\ssrc="([^"]+)"/.exec(art)?.[1];
  const frameFile =
    artUrl && /\/assets\/img\/(fc2[67]\/items\/[^?"&]+\.png)/.exec(artUrl)?.[1];
  const rarity: FcRarity | undefined = frameFile?.endsWith('/12.png')
    ? 'icon'
    : frameFile && /\/(?:gold-rare|1_3)\.png$/.test(frameFile)
      ? 'gold-rare'
      : undefined;
  const ordinary = csv(player.playstyles);
  const plus = csv(player.playstyles_plus);
  const playStyles =
    ordinary &&
    plus &&
    number(player.pscount) === ordinary.length &&
    number(player.pspcount) === plus.length
      ? [
          ...ordinary.map((key) => ({ key, plus: false })),
          ...plus.map((key) => ({ key, plus: true })),
        ]
      : undefined;
  const foot =
    player.foot === 'Right' ? 'R' : player.foot === 'Left' ? 'L' : undefined;
  const altPositions = ['position2', 'position3', 'position4']
    .map((key) => player[key])
    .filter(
      (value): value is string => typeof value === 'string' && !!value.trim(),
    );
  return {
    cardId:
      edition && id(player.line_id)
        ? `${edition}:${id(player.line_id)}`
        : undefined,
    edition,
    rarity,
    frameFile,
    playerId: id(player.pid),
    nationId: id(player.nation),
    leagueId: id(player.league),
    clubId: id(player.club),
    name:
      typeof player.builder_name === 'string' ? player.builder_name : undefined,
    rating: number(player.rating),
    position: typeof player.position === 'string' ? player.position : undefined,
    altPositions,
    stats: {
      pac: number(player.att1),
      sho: number(player.att2),
      pas: number(player.att3),
      dri: number(player.att4),
      def: number(player.att5),
      phy: number(player.att6),
    } as FcCardRecord['stats'],
    playStyles,
    skillMoves: number(player.skillmoves),
    weakFoot: number(player.weakfoot),
    foot,
    source,
    readAt,
  };
}

export class FutwizCardReader {
  constructor(private readonly options: DiscoveryHttpOptions = {}) {}

  async listing(
    edition: FcEdition,
    rarity: FcRarity,
    page = 1,
  ): Promise<FutwizListing> {
    const path = edition === 'fc27' ? '/players' : `/${edition}/players`;
    const url = new URL(path, FUTWIZ_ORIGIN);
    url.searchParams.set('sort', 'rating');
    url.searchParams.set('direction', 'desc');
    url.searchParams.append('release[]', rarity === 'icon' ? '12' : 'goldrare');
    if (page > 1) url.searchParams.set('page', String(page));
    const html = await this.html(url.toString());
    const listing = parseFutwizListing(html, edition);
    if (!listing.total || listing.urls.length !== listing.shown) {
      throw new Error(
        `FUTWIZ_LISTING_INCOMPLETE: ${url} (${listing.urls.length}/${listing.shown})`,
      );
    }
    return listing;
  }

  async card(
    url: string,
    readAt = new Date().toISOString().slice(0, 10),
  ): Promise<Partial<FcCardRecord>> {
    if (!/^https:\/\/www\.futwiz\.com\/fc2[67]\/player\//.test(url)) {
      throw new Error('FUTWIZ_PLAYER_URL_INVALID');
    }
    return parseFutwizCard(await this.html(url), url, readAt);
  }

  async playerPage(url: string): Promise<string> {
    if (!/^https:\/\/www\.futwiz\.com\/fc2[67]\/player\//.test(url)) {
      throw new Error('FUTWIZ_PLAYER_URL_INVALID');
    }
    return this.html(url);
  }

  private async html(url: string): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(),
      this.options.timeoutMs ?? FUTWIZ_READ_TIMEOUT_MS,
    );
    try {
      const response = await (this.options.fetchImpl ?? fetch)(url, {
        signal: controller.signal,
        headers: {
          'user-agent':
            this.options.userAgent ??
            'Akwaan FC card importer (human-reviewed)',
          accept: 'text/html',
          ...this.options.headers,
        },
      });
      if (!response.ok)
        throw new Error(`FUTWIZ_HTTP_${response.status}: ${url}`);
      const html = await response.text();
      if (
        /Attention Required!|Just a moment\.\.\.|cf-challenge|challenge-platform/i.test(
          html,
        )
      ) {
        throw new Error(`FUTWIZ_CHALLENGE: ${url}`);
      }
      return html;
    } finally {
      clearTimeout(timer);
    }
  }
}
