import type { ConfigService } from '@nestjs/config';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { matchSpokenAnswer } from '../../../common/utils/spoken-answer-matching.util';
import {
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
  rows: Row[];
  withheld: { player: string; edition: string; reason: string }[];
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
type Key = keyof typeof HOMES;
const KEYS = Object.keys(HOMES) as Key[];
const familyOf = (key: Key) =>
  catalog.find((family) => family.familyKey === key)!;
const rowOf = new Map(data.rows.map((row) => [row.key, row]));

describe('the rows and the three families', () => {
  it.each(KEYS)('%s waits, paused, with one home', (key) => {
    const family = familyOf(key);
    expect(family.status).toBe('paused');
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

  it('shows every card its own stored picture, and a rating card only the one without it', () => {
    const addresses = KEYS.flatMap((key) =>
      familyOf(key).bank!.map((entry) => {
        const kind = key === 'card-rating' ? 'ratingErased' : 'full';
        // Nothing else is stored for it: a full card would give the rating.
        expect(rowOf.get(entry.key)!.pictures).toEqual({
          [kind]: entry.picture?.url,
        });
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
    data.rows.find((row) => row.edition === edition)!,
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
      only: [],
      limit: 3,
    });
  });
});

describe('a batch of them', () => {
  const run = async (key: Key, withPictures: boolean) => {
    const mechanicKey = HOMES[key];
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
          ...(key === 'card-rating'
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

  it.each(KEYS)(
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
        // The question and its reveal carry no address and no source page.
        expect(JSON.stringify(row.draft)).not.toMatch(/https?:|fut\.gg/i);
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
    for (const key of KEYS) await expect(run(key, false)).rejects.toThrow();
  }, 30000);

  it.each(['card-edition', 'card-edition-quick'] as const)(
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
