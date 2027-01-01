import type { ConfigService } from '@nestjs/config';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import { matchSpokenAnswer } from '../../../common/utils/spoken-answer-matching.util';
import {
  rivalNamesOf,
  spokenRivalsOf,
} from '../../../common/utils/spoken-rivals.util';
import { bombDeck } from '../../akwaan-bomb/domain/bomb-deck';
import {
  namePeopleBy,
  readPlayers,
} from '../../match/persistence/draw-people.reader';
import { drawPeopleOf } from '../../world-content/domain/draw-people';
import { SongSingers } from '../domain/song-singers';
import {
  picturesOf,
  readOptions,
  standInLayers,
} from '../../../scripts/build-fifa-old-cards';
import { parseFamilyBlock } from '../domain/canonical-families';
import { mediaIntentOf } from '../domain/candidate-media-intent';
import {
  compareContentIdentities,
  extractContentIdentity,
} from '../domain/content-identity.policy';
import {
  familyBankEntityId,
  parseFamilyBank,
  type FamilyBankEntry,
} from '../domain/family-bank';
import { evaluateFamilyCompliance } from '../domain/family-compliance.policy';
import {
  OLD_CARD_EDITIONS,
  oldCardRatingBox,
  oldCardSvg,
  type OldCardRow,
} from '../domain/fifa-old-card';
import { SvgRasterizer } from '../infrastructure/svg-rasterizer';
import type { ResolvedAuthoringContext } from './authoring-context.service';
import { CandidateGeneratorService } from './candidate-generator.service';
import { DeterministicScreenService } from './deterministic-screen.service';
import { GenerationPlannerService } from './generation-planner.service';

/**
 * Old Ultimate Team cards (owner, 2026-12-31): «البطاقة من أي جزء؟» for
 * اقرأ خصمك and القنبلة, and «كم كان تقييمه؟» for مين الأقرب.
 */
const ROOT = resolve(__dirname, '../../../../..');
const KNOWLEDGE =
  'ai/.opencode/skills/worlds/video-games/scopes/fifa/KNOWLEDGE.md';
const read = (path: string) => readFileSync(resolve(ROOT, path), 'utf8');

type Row = OldCardRow & {
  player: string;
  family: string | null;
  pictures: { full?: string; ratingErased?: string } | null;
  sources: { source: string; url: string; quote: string }[];
};
const data = JSON.parse(
  read('content-sources/video-games/fifa/old-cards.json'),
) as {
  players: { key: string; id: number }[];
  rows: Row[];
  withheld: { player: string; edition: string; reason: string }[];
};
type EventRow = Row & { event: string; options?: string[] };
const events = JSON.parse(
  read('content-sources/video-games/fifa/event-cards.json'),
) as {
  printedEvents: Record<string, string[]>;
  eventsOfEdition: Record<string, string[]>;
  playerNames: Record<string, string[]>;
  players: { key: string; id: number }[];
  rows: EventRow[];
};
const catalog = parseFamilyBlock(read(KNOWLEDGE), KNOWLEDGE, {
  worldKey: 'video-games',
  scopeKey: 'fifa',
});
const HOMES = {
  'card-rating': 'closest',
  'card-edition': 'read-your-opponent',
  'card-edition-quick': 'bomb',
} as const;
/** TOTY, TOTS, FUT Birthday … (owner, 2027-01-01). */
const EVENT_HOMES = {
  'event-card-player': 'bomb',
  'event-card-name-quick': 'bomb',
  'event-card-name': 'read-your-opponent',
  'event-card-rating': 'closest',
} as const;
type Key = keyof typeof HOMES;
type EventKey = keyof typeof EVENT_HOMES;
const KEYS = Object.keys(HOMES) as Key[];
const EVENT_KEYS = Object.keys(EVENT_HOMES) as EventKey[];
const homeOf = (key: Key | EventKey) => ({ ...HOMES, ...EVENT_HOMES })[key];
const familyOf = (key: Key | EventKey) =>
  catalog.find((family) => family.familyKey === key)!;
const rowOf = new Map(data.rows.map((row) => [row.key, row]));

describe('the rows and the three families', () => {
  it.each(KEYS)('%s is open, with one home', (key) => {
    const family = familyOf(key);
    expect(family.status).toBe('active');
    expect(family.capacity).toBe(family.bank!.length);
    for (const [mechanic, fit] of Object.entries(family.mechanicFit ?? {}))
      expect(fit).toBe(mechanic === HOMES[key] ? 'EXCELLENT' : 'DO_NOT_FORCE');
    expect(family.bank!.map((entry) => entry.key).sort()).toEqual(
      data.rows
        .filter((row) => row.family === key)
        .map((row) => row.key)
        .sort(),
    );
  });

  it('shows every card its own stored picture, and a rating card the whole one only after the answer', () => {
    const addresses = KEYS.flatMap((key) =>
      familyOf(key).bank!.map((entry) => {
        const kind = key === 'card-rating' ? 'ratingErased' : 'full';
        expect(rowOf.get(entry.key)!.pictures).toEqual({
          [kind]: entry.picture?.url,
          ...(kind === 'full' ? {} : { full: entry.wholePicture?.url }),
        });
        // The full card would give the rating, so it is its own file.
        expect(Boolean(entry.wholePicture)).toBe(kind !== 'full');
        expect(entry.wholePicture?.url).not.toBe(entry.picture?.url);
        // The address says nothing of the player or the edition.
        expect(entry.picture?.url).toMatch(
          /^https:\/\/media\.playakwaan\.com\/world-content\/content-items\/content-item-\d+-[0-9a-f]+\.webp$/,
        );
        return entry.picture!.url;
      }),
    );
    expect(addresses).toHaveLength(221);
    expect(new Set(addresses).size).toBe(221);
  });

  it('asks each card once, in these families and in «قبل لا يصير نجم»', () => {
    const cards = [...KEYS, 'before-the-fame'].flatMap((key) =>
      catalog
        .find((family) => family.familyKey === key)!
        .bank!.map((entry) => entry.key),
    );
    expect(new Set(cards).size).toBe(cards.length);
  });

  it('takes every rating from two sources that state it', () => {
    for (const row of data.rows) {
      expect(
        new Set(row.sources.map(({ url }) => new URL(url).host)).size,
      ).toBe(2);
      for (const { quote } of row.sources)
        expect(quote).toMatch(new RegExp(`\\b${row.rating}\\b`));
      expect(row.sources[0].quote).toContain(row.edition);
    }
    for (const held of data.withheld)
      expect(
        data.rows.some(
          (row) => row.player === held.player && row.edition === held.edition,
        ),
      ).toBe(false);
  });

  it('asks in one short sentence and never of a price', () => {
    for (const key of KEYS)
      for (const { prompt } of familyOf(key).bank!) {
        expect(prompt!.split(' ').length).toBeLessThanOrEqual(9);
        expect(prompt).not.toMatch(/سعر|كوينز|[!٠-٩]/);
      }
  });

  it('gives the right number and edition of each card', () => {
    for (const entry of familyOf('card-rating').bank!) {
      const row = rowOf.get(entry.key)!;
      expect(entry.correctValue).toBe(row.rating);
      expect(entry.prompt).toContain(row.edition);
      expect(entry.prompt).not.toContain(String(row.rating));
    }
    for (const entry of familyOf('card-edition').bank!) {
      const row = rowOf.get(entry.key)!;
      const own = data.rows
        .filter(({ player }) => player === row.player)
        .map(({ edition }) => edition as string);
      expect(entry.options![0]).toBe(row.edition);
      expect(new Set(entry.options).size).toBe(4);
      for (const option of entry.options!) expect(own).toContain(option);
    }
    for (const entry of familyOf('card-edition-quick').bank!)
      expect(entry.accepted![0]).toBe(rowOf.get(entry.key)!.edition);
  });

  it('never asks the edition of a card that has it printed on it', () => {
    // «FUT 18» and «FUT 19» are part of those two designs.
    for (const key of ['card-edition', 'card-edition-quick'] as const)
      for (const entry of familyOf(key).bank!)
        expect(rowOf.get(entry.key)!.edition).not.toMatch(/18|19/);
  });

  it('hears an edition said any natural way, and never as another one', () => {
    const accepted = new Map(
      familyOf('card-edition-quick').bank!.map((entry) => [
        entry.accepted![0],
        entry.accepted!,
      ]),
    );
    expect([...accepted.keys()].sort()).toEqual([
      'FIFA 15',
      'FIFA 16',
      'FIFA 17',
      'FIFA 22',
    ]);
    const wrong: string[] = [];
    for (const [asked, answers] of accepted) {
      expect(answers.length).toBeLessThanOrEqual(10);
      const otherAnswers = [...accepted]
        .filter(([edition]) => edition !== asked)
        .flatMap(([, others]) => others);
      for (const [said, forms] of accepted)
        for (const form of forms)
          if (
            Boolean(matchSpokenAnswer([form], answers, { otherAnswers })) !==
            (said === asked)
          )
            wrong.push(`${form} for ${asked}`);
    }
    expect(wrong).toEqual([]);
  });
});

it('brings the whole gold card back in «قنبلة أكوان» after the answer', () => {
  const partial = bombDeck.filter(({ kind }) =>
    ['games/fifa/owner', 'games/fifa/rating'].includes(kind),
  );
  expect(partial.length).toBeGreaterThan(0);
  for (const { source, picture, reveal } of partial) {
    const row =
      rowOf.get(source!) ?? events.rows.find(({ key }) => key === source)!;
    expect(reveal).toBe(row.pictures!.full);
    expect(reveal).not.toBe(picture);
  }
});

describe('the event cards', () => {
  const eventRow = new Map(events.rows.map((row) => [row.key, row]));
  const deckRows = events.rows.filter(({ family }) =>
    family!.startsWith('deck-'),
  );
  const inDeck = new Map(
    bombDeck.map((question) => [question.source, question]),
  );

  it.each(EVENT_KEYS)('%s is open, with one home and one wording', (key) => {
    const family = familyOf(key);
    expect(family.status).toBe('active');
    for (const [mechanic, fit] of Object.entries(family.mechanicFit ?? {}))
      expect(fit).toBe(
        mechanic === EVENT_HOMES[key] ? 'EXCELLENT' : 'DO_NOT_FORCE',
      );
    expect(family.bank!.map((entry) => entry.key)).toEqual(
      events.rows.filter((row) => row.family === key).map((row) => row.key),
    );
    expect([...new Set(family.bank!.map(({ prompt }) => prompt))]).toEqual([
      {
        'event-card-player': 'مين اللاعب؟',
        'event-card-name-quick': 'وش اسم الحدث؟',
        'event-card-name': 'وش اسم الحدث؟',
        'event-card-rating': 'كم ريت هالبطاقة؟',
      }[key],
    ]);
  });

  it('asks each card once, in the match and in «قنبلة أكوان» together', () => {
    const asked = [
      ...EVENT_KEYS.flatMap((key) => familyOf(key).bank!.map(({ key }) => key)),
      ...deckRows.map(({ key }) => key),
    ];
    expect(asked).toHaveLength(events.rows.length);
    expect(new Set(asked).size).toBe(asked.length);
    expect(data.rows.some(({ key }) => eventRow.has(key))).toBe(false);
    for (const key of asked.slice(0, asked.length - deckRows.length))
      expect(inDeck.has(key)).toBe(false);
  });

  it('shows each question its own stored picture, drawn without the answer', () => {
    const shown = new Map(
      EVENT_KEYS.flatMap((key) => familyOf(key).bank!).map((entry) => [
        entry.key,
        [entry.picture?.url, entry.wholePicture?.url],
      ]),
    );
    for (const { key } of deckRows)
      shown.set(key, [inDeck.get(key)?.picture, inDeck.get(key)?.reveal]);
    const addresses: string[] = [];
    for (const row of events.rows) {
      const [kind, whole] = picturesOf(row.family);
      const [asked, after] = shown.get(row.key)!;
      expect(after === undefined).toBe(whole === undefined);
      expect(row.pictures).toEqual({
        [kind]: asked,
        ...(whole ? { [whole]: after } : {}),
      });
      addresses.push(...Object.values(row.pictures!));
    }
    for (const address of addresses)
      expect(address).toMatch(
        /^https:\/\/media\.playakwaan\.com\/world-content\/content-items\/content-item-\d+-[0-9a-f]+\.webp$/,
      );
    expect(new Set(addresses).size).toBe(addresses.length);
  });

  it('shows no player on more than two cards', () => {
    const cards = events.rows.map(({ player }) => player);
    for (const player of new Set(cards))
      expect(cards.filter((one) => one === player).length).toBeLessThanOrEqual(
        2,
      );
  });

  it('never asks the event of a card that has its name printed on it', () => {
    for (const row of events.rows)
      if (
        ['event-card-name', 'event-card-name-quick', 'deck-event'].includes(
          row.family!,
        )
      )
        expect(events.printedEvents[row.event] ?? []).not.toContain(
          row.edition,
        );
  });

  it('offers four events of that edition, the right one first', () => {
    for (const row of events.rows.filter(({ family }) =>
      ['event-card-name', 'deck-event'].includes(family!),
    )) {
      expect(row.options![0]).toBe(row.event);
      expect(new Set(row.options).size).toBe(4);
      for (const option of row.options!)
        expect(events.eventsOfEdition[row.edition]).toContain(option);
    }
    for (const entry of familyOf('event-card-name').bank!)
      expect(entry.options).toEqual(eventRow.get(entry.key)!.options);
  });

  it('asks few ratings, spread over the line, and states each from its page', () => {
    const ratings = familyOf('event-card-rating').bank!;
    for (const key of EVENT_KEYS)
      expect(familyOf(key).bank!.length).toBeGreaterThanOrEqual(ratings.length);
    for (const entry of ratings) {
      expect(entry.correctValue).toBe(eventRow.get(entry.key)!.rating);
      expect(entry.slider).toMatchObject({ min: 75, max: 99, step: 1 });
    }
    const values = ratings.map(({ correctValue }) => correctValue!);
    expect(new Set(values).size).toBe(values.length);
    expect(values.filter((value) => value < 87).length).toBeGreaterThanOrEqual(
      4,
    );
    for (const row of events.rows)
      expect(row.sources[0].quote).toMatch(new RegExp(`\\b${row.rating}\\b`));
  });

  it('is known by its player in a match, beside the gold, launch and FC cards', async () => {
    const name = namePeopleBy(new SongSingers([]), await readPlayers());
    // The gold cards' key wherever the player has one, and no second spelling.
    const ids = [...data.players, ...events.players].map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const key of EVENT_KEYS)
      for (const entry of familyOf(key).bank!) {
        const { player } = eventRow.get(entry.key)!;
        const { id } = [...data.players, ...events.players].find(
          (one) => one.key === player,
        )!;
        const people = (item: object) => name(drawPeopleOf(item));
        expect(people({ mechanicPayload: { drawTags: entry.tags } })).toEqual([
          `player:${player}`,
        ]);
        expect(
          people({ metadata: { entityId: `composed:fc:stats:fc27:${id}` } }),
        ).toEqual([`player:${player}`]);
      }
    const launch = catalog.find(
      ({ familyKey }) => familyKey === 'before-the-fame',
    )!;
    const keyOf = new Map(
      [...data.players, ...events.players].map(({ id, key }) => [id, key]),
    );
    for (const entry of launch.bank!) {
      const id = /fut\.gg\/players\/(\d+)-/.exec(JSON.stringify(entry))?.[1];
      const known = keyOf.get(Number(id));
      if (known) expect(entry.key.replace(/-fifa-\d+$/, '')).toBe(known);
    }
  });

  it('keeps one player, and one event, to one question of a challenge', () => {
    for (const key of EVENT_KEYS)
      for (const entry of familyOf(key).bank!) {
        const { player, event } = eventRow.get(entry.key)!;
        expect(entry.tags).toContain(`old-card-${player}`);
        if (key.startsWith('event-card-name'))
          expect(entry.tags).toContain(
            `event-card-${event.toLowerCase().replaceAll(' ', '-')}`,
          );
      }
  });

  it.each(['event-card-player', 'event-card-name-quick'] as const)(
    '%s: hears every accepted name, and never as another answer',
    (key) => {
      const accepted = new Map(
        familyOf(key).bank!.map((entry) => {
          const { player, event } = eventRow.get(entry.key)!;
          return [
            key === 'event-card-player' ? player : event,
            entry.accepted!,
          ];
        }),
      );
      const wrong: string[] = [];
      for (const [asked, answers] of accepted) {
        expect(answers.length).toBeLessThanOrEqual(10);
        // Two spellings that read the same are refused when a bomb is built.
        expect(new Set(answers.map(normalizeAnswer)).size).toBe(answers.length);
        const rivalNames = rivalNamesOf(spokenRivalsOf(answers, ['any']));
        const otherAnswers = [...accepted]
          .filter(([one]) => one !== asked)
          .flatMap(([, others]) => others);
        for (const [said, forms] of accepted)
          for (const form of forms)
            if (
              Boolean(
                matchSpokenAnswer([form], answers, {
                  otherAnswers,
                  rivalNames,
                }),
              ) !==
              (said === asked)
            )
              wrong.push(`${form} for ${asked}`);
      }
      expect(wrong).toEqual([]);
    },
  );

  it('does not hear another event, though no other is in that bomb', () => {
    const wrong: string[] = [];
    for (const { accepted, tags } of familyOf('event-card-name-quick').bank!) {
      // As the running game judges it: nothing else in the run to compare with.
      const rivalNames = rivalNamesOf(spokenRivalsOf(accepted!, tags));
      expect(rivalNames).toEqual(expect.arrayContaining(accepted!));
      for (const name of [...rivalNames, 'Flashback', 'FUTTIES', 'Headliners'])
        if (
          Boolean(matchSpokenAnswer([name], accepted!, { rivalNames })) !==
          accepted!.includes(name)
        )
          wrong.push(`${name} for ${accepted![0]}`);
    }
    expect(wrong).toEqual([]);
  });

  it('is in «قنبلة أكوان» as written here', () => {
    const asks = {
      'deck-player': ['games/fifa/owner', 'مين اللاعب؟'],
      'deck-event': ['games/fifa/event', 'وش اسم الحدث؟'],
      'deck-rating': ['games/fifa/rating', 'كم الريت؟'],
    } as Record<string, string[]>;
    for (const row of deckRows) {
      const question = inDeck.get(row.key)!;
      expect([question.kind, question.prompt]).toEqual(asks[row.family!]);
      expect(question.options).toEqual(row.options);
      if (row.family === 'deck-rating')
        expect(question.options[0]).toBe(String(row.rating));
    }
  });
});

describe('the picture of a bank entry', () => {
  const entry = {
    key: 'one',
    brief: 'x',
    picture: {
      url: 'https://media.example.test/a.png',
      pageUrl: 'https://example.test/',
      licence: 'unknown',
    },
  };
  it('is kept as written, and refused when it is not complete', () => {
    const family = { variantKeys: [] };
    expect(parseFamilyBank([entry], family)).toEqual({ entries: [entry] });
    expect(
      parseFamilyBank(
        [{ ...entry, picture: { ...entry.picture, url: 'http://x.test/a' } }],
        family,
      ),
    ).toHaveProperty('error');
  });
});

describe('the drawn card', () => {
  const rasterizer = new SvgRasterizer();
  const samples = OLD_CARD_EDITIONS.map((edition) =>
    [...data.rows, ...events.rows].find((row) => row.edition === edition)!,
  );

  it('has no rating in it once erased: any rating gives the same picture', async () => {
    const layers = await standInLayers(rasterizer);
    for (const card of samples) {
      const erased = oldCardSvg({ card, layers, eraseRating: true });
      expect(oldCardSvg({ card, layers })).toContain(`>${card.rating}</text>`);
      expect(erased).not.toContain(`>${card.rating}</text>`);
      expect(erased).toBe(
        oldCardSvg({
          card: { ...card, rating: 11 },
          layers,
          eraseRating: true,
        }),
      );
      // Nor the player, once the face and the name are off.
      const nobody = oldCardSvg({ card, layers, erasePlayer: true });
      expect(nobody).toBe(
        oldCardSvg({
          card: { ...card, cardName: 'SOMEONE' },
          layers: { ...layers, face: layers.club },
          erasePlayer: true,
        }),
      );
      expect(nobody.match(/<image /g)).toHaveLength(3);
      // Nothing drawn says which edition it is.
      expect(erased.replace(/href="[^"]*"/g, '')).not.toMatch(/FIFA|20[12]\d/);
    }
  });

  it('changes only where the rating was written', async () => {
    const layers = await standInLayers(rasterizer);
    const sharp = (await import('sharp')).default;
    const [card] = samples;
    const pixels = async (eraseRating: boolean) =>
      sharp(await rasterizer.toPng(oldCardSvg({ card, layers, eraseRating })))
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
    const [full, erased] = [await pixels(false), await pixels(true)];
    const box = oldCardRatingBox(card.edition);
    let changed = 0;
    let outside = 0;
    for (let at = 0; at < full.data.length; at += 4) {
      if (full.data.readUInt32LE(at) === erased.data.readUInt32LE(at)) continue;
      changed += 1;
      const x = (at / 4) % full.info.width;
      const y = Math.floor(at / 4 / full.info.width);
      if (x < box.left || x > box.right || y < box.top || y > box.bottom)
        outside += 1;
    }
    expect(changed).toBeGreaterThan(100);
    expect(outside).toBe(0);
  }, 30000);

  it('needs every layer, and an open choice before anything is downloaded', async () => {
    const layers = await standInLayers(rasterizer);
    expect(() =>
      oldCardSvg({
        card: samples[0],
        layers: { ...layers, face: Buffer.alloc(0) },
      }),
    ).toThrow('face');
    expect(() => readOptions([])).toThrow('Choose one');
    expect(readOptions(['--stand-in', '--limit', '3'])).toEqual({
      standIn: true,
      events: false,
      only: [],
      limit: 3,
    });
  });
});

describe('a batch of them', () => {
  const run = async (key: Key | EventKey, withPictures: boolean) => {
    const mechanicKey = homeOf(key);
    const bank: FamilyBankEntry[] = familyOf(key)
      // Eight cards of four editions: some answers of القنبلة repeat.
      .bank!.slice(0, 8)
      .map((entry) =>
        withPictures ? entry : { ...entry, picture: undefined },
      );
    const family = { ...familyOf(key), status: 'active' as const, bank };
    const config = { get: () => undefined } as unknown as ConfigService;
    const updateOne = jest.fn(() => ({
      exec: async () => ({ matchedCount: 1 }),
    }));
    const reserve = jest.fn();
    const generateText = jest.fn().mockRejectedValue(new Error('asked'));
    const generator = new CandidateGeneratorService(
      { updateOne } as never,
      { holdsLease: async () => true } as never,
      { reserve, settle: jest.fn() } as never,
      config,
      { generateText } as never,
    );
    await generator.generate({
      jobId: '6b1ee54083296ae0accb548',
      leaseEpoch: 1,
      attempt: 1,
      count: bank.length,
      context: {
        mechanicKey,
        worldKey: 'video-games',
        scopeKey: 'fifa',
        global: 'G',
        mechanic: 'M',
        world: 'W',
        scope: 'S',
        knowledge: 'K',
        exemplars: '',
        historicalExemplars: '',
        exemplarDiagnostics: [],
        sources: {},
        canonicalFamilies: {
          families: [family],
          pictureSubject: { realm: 'in-game', title: 'EA Sports FC' },
        },
        contextHash: 'a'.repeat(64),
        effectiveRules: {
          version: 1,
          digest: 'b'.repeat(64),
          rules: [],
          resolved: [],
          conflicts: [],
          structuredSources: [],
        },
      } as unknown as ResolvedAuthoringContext,
      generationPlan: {
        ...new GenerationPlannerService().plan({
          worldKey: 'video-games',
          scopeKey: 'fifa',
          mechanicKey,
          count: bank.length,
        }),
        slots: bank.map((_, slotIndex) => ({
          slotIndex,
          familyKey: key,
          familyNameAr: family.name,
          familyModality: 'image',
          evidenceType: 'image',
          imageAcquisition: 'retrieve',
          ...(key.endsWith('card-rating')
            ? { closestSliderMode: 'numeric-range' }
            : {}),
          mode: 'exploitation',
          difficulty: 'medium',
          cognitiveTask: 't',
          creativeAngle: 'a',
          mechanicFit: 'EXCELLENT',
          selectionReason: 'r',
        })),
      } as never,
    } as never);
    const stored = (
      updateOne.mock.calls as unknown as [
        unknown,
        { $set?: object; $setOnInsert?: object },
      ][]
    ).map(([, update]) => ({ ...update.$setOnInsert, ...update.$set })) as {
      draft: Record<string, unknown> & {
        metadata: { entityId: string };
        prompt: { ar: string };
      };
      authoring: Record<string, unknown>;
    }[];
    return { bank, stored, reserve, generateText, config, mechanicKey };
  };

  it.each([...KEYS, ...EVENT_KEYS])(
    '%s is written from its bank with its own picture: no model, no spend',
    async (key) => {
      const { bank, stored, reserve, generateText, config, mechanicKey } =
        await run(key, true);
      expect(generateText).not.toHaveBeenCalled();
      expect(reserve).not.toHaveBeenCalled();
      expect(stored).toHaveLength(bank.length);
      const screen = new DeterministicScreenService(config);
      screen.beginBatch();
      stored.forEach((row, index) => {
        const entry = bank.find(
          (one) =>
            familyBankEntityId(key, one.key) === row.draft.metadata.entityId,
        )!;
        const intent = mediaIntentOf(row.authoring, 'item-image')!;
        expect(intent.pinned).toEqual(entry.picture);
        // «رونالدو» in the library is another photograph: it is not asked.
        expect(intent.exactPicture).toBe(true);
        // A caption reaches the players' phones.
        expect(intent.altText).toBeUndefined();
        expect(row.draft.prompt.ar).toBe(entry.prompt);
        // What a match reads to ask about each player once.
        expect(drawPeopleOf(row.draft)).toHaveLength(1);
        // The whole card waits beside the question, for after the answer.
        const { revealMedia, ...asked } = row.draft as Record<string, unknown>;
        expect(revealMedia).toEqual(
          entry.wholePicture
            ? { type: 'image', assets: [{ url: entry.wholePicture.url }] }
            : undefined,
        );
        // Nothing else carries an address or a source page.
        expect(JSON.stringify(asked)).not.toMatch(/https?:|fut\.gg/i);
        expect(row.authoring.bankDirect).toBe(true);
        const blocking = screen
          .screen(
            row.draft as never,
            {
              ...row.authoring,
              familyCompliance: evaluateFamilyCompliance({
                assignedFamilyKey: key,
                draft: row.draft as never,
                authoring: row.authoring,
              }),
            },
            {
              candidateId: `c${index}`,
              worldKey: 'video-games',
              scopeKey: 'fifa',
              mechanicKey,
            },
          )
          .findings.filter(({ severity }) => severity === 'blocking')
          .map(({ code }) => code);
        expect(blocking).toEqual([]);
      });
    },
    30000,
  );

  it('does not write one whose picture is missing', async () => {
    for (const key of [...KEYS, ...EVENT_KEYS])
      await expect(run(key, false)).rejects.toThrow();
  }, 30000);

  it.each(['card-edition', 'card-edition-quick', ...EVENT_KEYS] as const)(
    '%s: the same words over another card are another question',
    async (key) => {
      const { stored, mechanicKey } = await run(key, true);
      const identities = stored.map((row) =>
        extractContentIdentity({
          ...row.draft,
          scopeKey: 'fifa',
          mechanicKey,
        } as never),
      );
      identities.forEach((one, i) =>
        identities.forEach((other, j) => {
          if (i !== j)
            expect(compareContentIdentities(one, other).result).toBe(
              'DISTINCT',
            );
        }),
      );
    },
    30000,
  );
});
