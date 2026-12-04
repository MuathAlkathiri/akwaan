import 'dotenv/config';
import { readFileSync } from 'fs';
import type { FcCardRecord } from '../modules/content-engine/domain/fc-card.policy';
import { FutwizCardReader } from '../modules/content-engine/infrastructure/futwiz-card.reader';

const FIELDS: Array<keyof FcCardRecord> = [
  'cardId',
  'edition',
  'rarity',
  'frameFile',
  'playerId',
  'nationId',
  'leagueId',
  'clubId',
  'name',
  'rating',
  'position',
  'altPositions',
  'stats',
  'playStyles',
  'skillMoves',
  'weakFoot',
  'foot',
  'source',
  'readAt',
];

/** Fixed seed makes a failed audit reproducible without favoring the first cards. */
export function auditSample(cards: FcCardRecord[], size = 20): FcCardRecord[] {
  if (cards.length <= size) return [...cards];
  const shuffled = [...cards];
  let state = 0x9e3779b9;
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    state = (Math.imul(state ^ (state >>> 16), 0x85ebca6b) + index) >>> 0;
    const other = state % (index + 1);
    [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
  }
  return shuffled.slice(0, size);
}

export function auditDifferences(
  expected: FcCardRecord,
  actual: Partial<FcCardRecord>,
): string[] {
  const normalized = (field: keyof FcCardRecord, value: unknown): string =>
    field === 'playStyles' && Array.isArray(value)
      ? JSON.stringify(
          [...value].sort((a, b) =>
            `${a.key}:${a.plus}`.localeCompare(`${b.key}:${b.plus}`),
          ),
        )
      : JSON.stringify(value);
  return FIELDS.flatMap((field) =>
    normalized(field, expected[field]) === normalized(field, actual[field])
      ? []
      : [
          `${expected.cardId} ${field}: stored=${JSON.stringify(expected[field])} page=${JSON.stringify(actual[field])}`,
        ],
  );
}

/** Independent read of the visible card and detail icons, not the Next Flight JSON. */
export function readRenderedPlayerPage(
  html: string,
  source: string,
  readAt: string,
): Partial<FcCardRecord> {
  const edition = /\/((?:fc26|fc27))\/player\//.exec(source)?.[1] as
    FcCardRecord['edition'] | undefined;
  const text = (className: string): string | undefined =>
    new RegExp(`class="[^"]*\\b${className}\\b[^"]*"[^>]*>([^<]*)<`, 'i')
      .exec(html)?.[1]
      ?.replace(/&amp;/g, '&')
      .replace(/&#x27;/g, "'")
      .trim();
  const imageId = (folder: string): string | undefined =>
    new RegExp(`/assets/img/${edition}/${folder}/([^/?"]+)\\.png`).exec(
      html,
    )?.[1];
  const frameFile =
    /\/assets\/img\/(fc2[67]\/items\/(?:gold-rare|1_3|12)\.png)/.exec(
      html,
    )?.[1];
  const stats = [
    ...html.matchAll(/class="fc25-card__attribute-value"[^>]*>(\d+)</g),
  ]
    .slice(0, 6)
    .map((match) => Number(match[1]));
  const stars =
    /class="fc25-card__skill-moves"[\s\S]*?<span>(\d)<\/span>[\s\S]*?<span>(\d)<\/span>/.exec(
      html,
    );
  const styles = [
    ...html.matchAll(
      /\/assets\/img\/fc25\/playstyles\/([\w-]+?)(-plus)?\.png/g,
    ),
  ].map((match) => ({ key: match[1], plus: !!match[2] }));
  const uniqueStyles = [
    ...new Map(
      styles.map((style) => [`${style.key}:${style.plus}`, style]),
    ).values(),
  ];
  const altBlock =
    /class="fc25-card__extra-positions"[\s\S]*?<\/div>\s*<\/div>/.exec(
      html,
    )?.[0] ?? '';
  const altPositions = [
    ...altBlock.matchAll(/class="fc25-card__position-tag"[^>]*>([^<]+)</g),
  ].map((match) => match[1].trim());
  const foot = /class="fc25-card__foot"[\s\S]*?<span>(Right|Left)<\/span>/.exec(
    html,
  )?.[1];
  const lineId = /\/player\/[^/]+\/(\d+)(?:[?#]|$)/.exec(source)?.[1];
  return {
    cardId: edition && lineId ? `${edition}:${lineId}` : undefined,
    edition,
    rarity: frameFile?.endsWith('/12.png')
      ? 'icon'
      : frameFile
        ? 'gold-rare'
        : undefined,
    frameFile,
    playerId: imageId('faces'),
    nationId: imageId('flags'),
    leagueId: imageId('leagues'),
    clubId: imageId('badges'),
    name: text('fc25-card__name'),
    rating: Number(text('fc25-card__rating')) || undefined,
    position: text('fc25-card__position'),
    altPositions,
    stats:
      stats.length === 6
        ? (Object.fromEntries(
            ['pac', 'sho', 'pas', 'dri', 'def', 'phy'].map((key, index) => [
              key,
              stats[index],
            ]),
          ) as FcCardRecord['stats'])
        : undefined,
    playStyles: uniqueStyles.length ? uniqueStyles : undefined,
    skillMoves: stars ? Number(stars[1]) : undefined,
    weakFoot: stars ? Number(stars[2]) : undefined,
    foot: foot === 'Right' ? 'R' : foot === 'Left' ? 'L' : undefined,
    source,
    readAt,
  };
}

/** Re-fetches each selected player page; the audit never patches the input batch. */
/**
 * Whether this audit can re-read the page a card was taken from.
 *
 * The audit fetches the source and parses futwiz markup, so it speaks for
 * futwiz pages only. A card recorded from elsewhere — fut.gg, for instance —
 * is not a mismatch and not a fetch failure: it is outside what this check
 * covers. Saying so is the point; a card silently counted as audited would
 * claim a verification that never happened.
 */
export function isAuditableSource(source: string): boolean {
  return /^https:\/\/www\.futwiz\.com\/fc2[67]\/player\//.test(source);
}

const auditableCard = (card: FcCardRecord): boolean =>
  isAuditableSource(card.source);

/** The cards this audit cannot speak for, so the caller can report them. */
export function unauditableCards(cards: FcCardRecord[]): FcCardRecord[] {
  return cards.filter((card) => !auditableCard(card));
}

export async function auditFcCards(
  cards: FcCardRecord[],
  reader: Pick<FutwizCardReader, 'playerPage'> = new FutwizCardReader(),
  size = 20,
): Promise<string[]> {
  const differences: string[] = [];
  for (const card of auditSample(cards.filter(auditableCard), size)) {
    try {
      differences.push(
        ...auditDifferences(
          card,
          readRenderedPlayerPage(
            await reader.playerPage(card.source),
            card.source,
            card.readAt,
          ),
        ),
      );
    } catch (error) {
      differences.push(
        `${card.cardId} audit fetch failed: ${(error as Error).message}`,
      );
    }
  }
  return differences;
}

async function main(): Promise<void> {
  const file = process.argv.find((arg) => arg.startsWith('--file='))?.slice(7);
  if (!file) throw new Error('need --file=<reviewed-batch.json>');
  const cards = JSON.parse(readFileSync(file, 'utf8')) as FcCardRecord[];
  if (!Array.isArray(cards)) throw new Error('audit file must be an array');
  const differences = await auditFcCards(cards);
  for (const difference of differences) console.error(difference);
  if (differences.length)
    throw new Error(`FC_CARD_AUDIT_FAILED: ${differences.length} differences`);
  console.log(
    `FC card audit passed: ${Math.min(cards.length, 20)} player pages, zero differences`,
  );
}

if (require.main === module) {
  main().catch((error) => {
    console.error((error as Error).message);
    process.exitCode = 1;
  });
}
