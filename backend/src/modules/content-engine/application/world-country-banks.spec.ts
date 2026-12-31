import { ConfigService } from '@nestjs/config';
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import {
  isTextCardPayload,
  readBombItem,
} from '../../world-content/domain/bomb-content.policy';
import { drawTagsOf } from '../../world-content/domain/draw-tags';
import type { CandidateMediaSlot } from '../domain/candidate-media-plan';
import { planCandidateMedia } from '../domain/candidate-media-planning';
import { BOMB_VARIANTS } from '../domain/composed-bomb';
import {
  composeCountryFlag,
  countryFlagEntityId,
} from '../domain/composed-country-flags';
import {
  compareContentIdentities,
  extractContentIdentity,
} from '../domain/content-identity.policy';
import { COUNTRY_FLAG_CARDS } from '../domain/country-flag-cards.data';
import { CreativePlannerError } from '../domain/creative-plan.types';
import { allocateCreativeSlots } from '../domain/creative-slot-allocator';
import { applyDuplicateRule } from '../domain/duplicate-rule';
import {
  familyBankEntityId,
  isClosestBankDirectEntry,
  isRyoBankDirectEntry,
  type FamilyBankEntry,
} from '../domain/family-bank';
import { evaluateFamilyCompliance } from '../domain/family-compliance.policy';
import {
  familyImageAcquisitionOf,
  familyModalityOf,
} from '../domain/media-requirements';
import { SvgRasterizer } from '../infrastructure/svg-rasterizer';
import { AuthoringContextService } from './authoring-context.service';
import { CandidateGeneratorService } from './candidate-generator.service';
import { CandidateMediaEnrichmentService } from './candidate-media-enrichment.service';
import { ComposedVisualService } from './composed-visual.service';
import { DeterministicScreenService } from './deterministic-screen.service';
import { GenerationPlannerService } from './generation-planner.service';
import {
  hexToChromaticHue,
  MediaVisualCheckService,
} from './media-visual-check.service';

/**
 * The nine question families of «عالم الدول» (2026-12-24), read from the
 * catalogs of its first five Scopes as the engine reads them. Their questions
 * were approved word for word, so each bank is held to its list in
 * `content-sources/world/` here, on GitHub too: the script that writes the
 * catalogs has its own tests, which only run by hand.
 */
const ROOT = resolve(__dirname, '../../../../..');
const MANIFEST = resolve(ROOT, 'ai/.opencode/authoring-manifest.json');
const describeIf = existsSync(MANIFEST) ? describe : describe.skip;
const WORLD = 'world';
const SCOPES = [
  'arab-countries',
  'western-europe',
  'east-asia',
  'central-south-asia',
  'north-america',
];
const RYO = 'read-your-opponent';

/** family -> [challenge, its list, questions in each Scope of `SCOPES`]. */
const LISTED: Record<string, [string, string, number[]]> = {
  'country-capital': [RYO, 'capitals', [8, 10, 7, 10, 8]],
  'country-borders': [RYO, 'borders', [9, 10, 6, 9, 7]],
  'country-phrase': [RYO, 'phrases', [7, 7, 7, 4, 3]],
  'landmark-place': [RYO, 'landmarks', [16, 16, 15, 13, 14]],
  // The owner's new families (2026-12-26); 0: the Scope has none.
  'word-meaning': [RYO, 'meanings', [24, 8, 8, 9, 6]],
  'own-name': [RYO, 'own-names', [0, 7, 4, 4, 0]],
  ride: [RYO, 'rides', [5, 6, 7, 5, 3]],
  'what-year': ['closest', 'years', [11, 10, 8, 6, 10]],
  'country-numbers': ['closest', 'numbers', [10, 8, 9, 6, 8]],
  'country-line': ['closest', 'line', [10, 7, 7, 6, 7]],
  'country-colour-recall': ['closest', 'colour', [8, 9, 8, 5, 8]],
};
const CURRENCY = 'country-currency';
const CURRENCY_COUNTS = [21, 18, 13, 15, 6];
const FLAG = 'country-flag';
const FLAG_COUNTS = [17, 18, 11, 11, 6];
const LANDMARK = 'landmark-place';
const COLOUR = 'country-colour-recall';
const PHOTO = [LANDMARK, COLOUR];
/** Kept out of every photo, beside what its own list keeps out. */
const SAUDI_FLAG = 'the flag of Saudi Arabia';
const TEXT = [...Object.keys(LISTED), CURRENCY].filter(
  (key) => !PHOTO.includes(key),
);
/** Hard flags the reviewer found fair; every other hard one stays out. */
const FAIR_HARD =
  'قبرص، بوتان، كمبوديا، كازاخستان، أوغندا، المالديف، سنغافورة، فيتنام، كوبا، بنما، غانا، الكاميرون، فنلندا، أيرلندا، آيسلندا، تشيلي، فنزويلا، كوريا الشمالية'.split(
    '، ',
  );

interface Reading {
  source: string;
  url: string;
  quote: string;
}
interface ListRow {
  key: string;
  variant: string;
  difficulty: string;
  brief: string;
  subject: string[];
  prompt: string;
  options?: string[];
  reasons?: string[];
  readings: Reading[];
  correctValue?: number;
  answerLabel?: string;
  slider?: Record<string, unknown>;
  colourTargetPart?: string;
  photo?: { mustShow: string; mustNotShow: string };
}
interface CurrencyRow {
  scope: string;
  iso2: string;
  country_ar: string;
  currency_ar: string;
  currency_full_ar: string;
  accepted: string[];
  level: string;
  usable: boolean;
  readings: Reading[];
}
interface CurrencyCard {
  key: string;
  scope: string;
  card_text: string;
  prompt: string;
  currency_ar: string;
  accepted: string[];
  level: string;
  readings: Reading[];
}
interface FlagRow {
  iso2: string;
  country_ar: string;
  scope: string;
  accepted: string[];
  level: string;
  usable: boolean;
}

const listOf = <T>(name: string): T =>
  JSON.parse(
    readFileSync(resolve(ROOT, `content-sources/world/${name}.json`), 'utf8'),
  ) as T;
const asked = (row: { level: string; usable: boolean }) =>
  row.usable && row.level !== 'hard';

/** What the engine must read for a row of a Scope's own list. */
const listedEntry = (row: ListRow): FamilyBankEntry =>
  ({
    key: row.key,
    variant: row.variant,
    difficulty: row.difficulty,
    brief: [
      row.brief,
      ...(row.colourTargetPart
        ? [`الجزء اللي ينقاس لونه (colourTargetPart): ${row.colourTargetPart}`]
        : row.photo
          ? [
              `لازم يبان في الصورة: ${row.photo.mustShow}؛ وما يبان: ${row.photo.mustNotShow}`,
            ]
          : []),
    ].join(' '),
    subject: row.subject,
    readings: row.readings,
    prompt: row.prompt,
    ...(row.options ? { options: row.options, reasons: row.reasons } : {}),
    ...(row.slider
      ? {
          correctValue: row.correctValue,
          slider: {
            ...row.slider,
            ...(row.answerLabel ? { answerLabel: row.answerLabel } : {}),
          },
        }
      : {}),
    ...(row.photo
      ? {
          pictureShows: row.photo.mustShow,
          pictureHides: [row.photo.mustNotShow, SAUDI_FLAG],
        }
      : {}),
    ...(row.colourTargetPart ? { colourTargetPart: row.colourTargetPart } : {}),
  }) as FamilyBankEntry;

const withoutTags = (entry: FamilyBankEntry) => ({
  ...entry,
  tags: undefined,
});

describeIf('عالم الدول question families', () => {
  const service = new AuthoringContextService({
    get: (key: string) => (key === 'ENGINE_AUTHORING_ROOT' ? ROOT : undefined),
  } as unknown as ConfigService);
  const catalogs = new Map(
    SCOPES.map((scopeKey) => [
      scopeKey,
      service.resolveCanonicalFamiliesForScope({ worldKey: WORLD, scopeKey }),
    ]),
  );
  const familyOf = (scopeKey: string, familyKey: string) => {
    const family = catalogs
      .get(scopeKey)!
      .families.find((one) => one.familyKey === familyKey);
    if (!family) throw new Error(`${scopeKey} has no ${familyKey}`);
    return family;
  };
  const has = (scopeKey: string, familyKey: string) =>
    !(familyKey in LISTED) ||
    LISTED[familyKey][2][SCOPES.indexOf(scopeKey)] > 0;
  const bankOf = (scopeKey: string, familyKey: string) =>
    has(scopeKey, familyKey) ? (familyOf(scopeKey, familyKey).bank ?? []) : [];
  /** The Scope's catalog with these families alone. */
  const only = (scopeKey: string, familyKeys: string[]) => {
    const catalog = catalogs.get(scopeKey)!;
    return {
      ...catalog,
      families: catalog.families.filter(({ familyKey }) =>
        familyKeys.includes(familyKey),
      ),
    };
  };
  const plan = (
    scopeKey: string,
    mechanicKey: string,
    familyKeys: string[],
    count: number,
  ) =>
    allocateCreativeSlots({
      worldKey: WORLD,
      scopeKey,
      mechanicKey,
      count,
      difficultyQuotas: { medium: count },
      catalog: only(scopeKey, familyKeys),
      // A whole bank is written at once here, more than one batch may ask.
      scopeConstraints:
        count ===
        familyKeys.reduce(
          (sum, key) => sum + familyOf(scopeKey, key).capacity!,
          0,
        )
          ? {
              exactFamilyDistribution: Object.fromEntries(
                familyKeys.map((key) => [
                  key,
                  familyOf(scopeKey, key).capacity!,
                ]),
              ),
            }
          : { allowedFamilyKeys: familyKeys },
      seed: `${scopeKey}-${mechanicKey}`,
    }).slots;

  /** A stored candidate: only what is read below. */
  type Row = {
    draft: {
      prompt: { ar: string };
      answerPayload: {
        options?: Array<{ id: string; label: { ar: string } }>;
        correctOptionId?: string;
        acceptedAnswers?: string[];
        correctValue?: number;
      };
      mechanicPayload?: { bombTextCard?: object; closestSlider?: object };
      metadata?: { entityId?: string; notes?: string };
    };
    authoring: {
      assignedSlot: { familyKey: string };
      familyBankEntry?: string;
      distractorRationale?: Array<{ optionId: string; why: string }>;
      mediaIntent?: object;
      colourTargetPart?: string;
    };
  };

  /** What each option is: the answer, or why it tempts. */
  const optionsOf = ({ draft, authoring }: Row) => {
    const { options, correctOptionId } = draft.answerPayload;
    const why = new Map(
      authoring.distractorRationale!.map((one) => [one.optionId, one.why]),
    );
    return Object.fromEntries(
      options!.map(({ id, label }) => [
        label.ar,
        id === correctOptionId ? 'correct' : why.get(id),
      ]),
    );
  };
  const listedOptions = ({ options, reasons }: FamilyBankEntry) =>
    Object.fromEntries(
      options!.map((option, index) => [
        option,
        index === 0 ? 'correct' : reasons![index - 1],
      ]),
    );

  /** One batch through the real generator, with a writer that is counted. */
  async function generate(input: {
    scopeKey: string;
    mechanicKey: string;
    slots: ReturnType<typeof plan>;
    writes?: (entryKey: string, slotIndex: number) => object;
  }) {
    const { scopeKey, mechanicKey, slots } = input;
    const config = { get: () => undefined } as unknown as ConfigService;
    const updateOne = jest.fn(() => ({
      exec: async () => ({ matchedCount: 1 }),
    }));
    const reserve = jest.fn(async () => ({ reservedMicros: 1000 }));
    const settle = jest.fn(async () => ({ actualMicros: 800 }));
    const generateText = jest.fn(async (request: unknown) => {
      const keys = [
        ...JSON.stringify(request).matchAll(/bank entry «([^»]+)»/g),
      ].map(([, key]) => key);
      return {
        text: JSON.stringify({
          candidates: keys.map((key, index) => input.writes!(key, index)),
        }),
        usage: { promptTokens: 50, completionTokens: 100 },
      };
    });
    const ingestBytes = jest.fn(async () => ({
      status: 'resolved',
      asset: {
        url: '/uploads/card.png',
        mimetype: 'image/png',
        width: 1684,
        height: 655,
        sha256: 'a',
      },
      provenance: { acquisition: 'generate' },
    }));
    const generator = new CandidateGeneratorService(
      { updateOne } as never,
      { holdsLease: async () => true } as never,
      { reserve, settle } as never,
      config,
      { generateText } as never,
      new ComposedVisualService(new SvgRasterizer(), { ingestBytes } as never),
    );
    const count = slots.length;
    const error = await generator
      .generate({
        jobId: '6b1ee54083296ae0accb550',
        leaseEpoch: 1,
        attempt: 1,
        count,
        context: {
          mechanicKey,
          worldKey: WORLD,
          scopeKey,
          global: 'G',
          mechanic: 'M',
          world: 'W',
          scope: 'S',
          knowledge: 'K',
          exemplars: '',
          historicalExemplars: '',
          exemplarDiagnostics: [],
          sources: {},
          canonicalFamilies: catalogs.get(scopeKey),
          contextHash: 'a'.repeat(64),
          effectiveRules: {
            version: 1,
            digest: 'b'.repeat(64),
            rules: [],
            resolved: [],
            conflicts: [],
            structuredSources: [],
          },
        },
        generationPlan: {
          ...new GenerationPlannerService().plan({
            worldKey: WORLD,
            scopeKey,
            mechanicKey,
            count,
          }),
          slots,
        },
      } as never)
      .then(
        () => null,
        (thrown: Error) => thrown,
      );
    const stored = (
      updateOne.mock.calls as unknown as Array<
        [unknown, { $set?: object; $setOnInsert?: object }]
      >
    ).map(([, update]) => ({
      ...update.$setOnInsert,
      ...update.$set,
    })) as Row[];
    return { stored, error, generateText, reserve, settle, ingestBytes };
  }

  /** What the automatic check would refuse, as the orchestrator asks it. */
  const refusals = (scopeKey: string, mechanicKey: string, rows: Row[]) => {
    const screen = new DeterministicScreenService({
      get: () => undefined,
    } as unknown as ConfigService);
    screen.beginBatch();
    return rows.flatMap((row, index) => {
      const authoring = {
        ...row.authoring,
        familyCompliance: evaluateFamilyCompliance({
          assignedFamilyKey: row.authoring.assignedSlot.familyKey,
          draft: row.draft,
          authoring: row.authoring,
        }),
      };
      return screen
        .screen(row.draft, authoring, {
          candidateId: `c${index}`,
          scopeKey,
          worldKey: WORLD,
          mechanicKey,
        })
        .findings.filter(({ severity }) => severity === 'blocking')
        .map(({ code }) => [row.authoring.familyBankEntry, code]);
    });
  };

  const LIST_CASES = Object.entries(LISTED).flatMap(
    ([familyKey, [, list, counts]]) =>
      SCOPES.map(
        (scopeKey, index) =>
          [scopeKey, familyKey, list, counts[index]] as const,
      ).filter(([, , , count]) => count > 0),
  );

  it.each(LIST_CASES)(
    '%s / %s is its list %s.json word for word (%i questions)',
    (scopeKey, familyKey, list, count) => {
      const rows = listOf<ListRow[]>(`${scopeKey}/${list}`);
      expect(rows).toHaveLength(count);
      const bank = bankOf(scopeKey, familyKey);
      expect(bank.map(withoutTags)).toEqual(rows.map(listedEntry));
      // Two lines between the same two ends never meet in one challenge.
      if (list === 'line')
        rows.forEach(({ slider }, index) =>
          expect(bank[index].tags).toContain(
            `ends:${slider!.leftAnchor as string}|${slider!.rightAnchor as string}`,
          ),
        );
    },
  );

  it.each(SCOPES.map((scopeKey, i) => [scopeKey, CURRENCY_COUNTS[i]] as const))(
    '%s / country-currency is its rows and cards word for word (%i questions)',
    (scopeKey, count) => {
      const rows = listOf<{ rows: CurrencyRow[] }>('currencies').rows.filter(
        (row) => row.scope === scopeKey && asked(row),
      );
      const cards = listOf<{ rows: CurrencyCard[] }>(
        'currency-cards',
      ).rows.filter((card) => card.scope === scopeKey);
      const bank = bankOf(scopeKey, CURRENCY);
      expect(bank).toHaveLength(count);
      expect(bank).toEqual([
        ...rows.map((row) => ({
          key: `cur-${row.iso2.toLowerCase()}`,
          variant: 'currency-of-country',
          difficulty: row.level,
          brief: `عملة ${row.country_ar}: ${row.currency_full_ar}.`,
          subject: [row.country_ar],
          readings: row.readings,
          cardText: row.country_ar,
          accepted: row.accepted,
          tags: [
            `currency:${row.currency_ar}`,
            `country:${row.iso2.toLowerCase()}`,
          ],
        })),
        ...cards.map((card) => ({
          key: card.key,
          variant: 'country-of-currency',
          difficulty: card.level,
          brief: `دولة عملتها «${card.card_text}».`,
          subject: [card.card_text],
          readings: card.readings,
          cardText: card.card_text,
          accepted: card.accepted,
          tags: [`currency:${card.currency_ar}`],
        })),
      ]);
      // The question above a card is the template's, one for each kind.
      const { variants } = familyOf(scopeKey, CURRENCY);
      expect(
        Object.fromEntries(variants!.map(({ key, prompt }) => [key, prompt])),
      ).toEqual({
        'currency-of-country': 'وش عملتهم؟',
        'country-of-currency': 'عملة أي دولة؟',
      });
      for (const { prompt } of cards) expect(prompt).toBe('عملة أي دولة؟');
    },
  );

  it('draws the flags of the list, with their names and nothing else', () => {
    const rows = listOf<{ rows: FlagRow[] }>('flags').rows.filter(
      (row) =>
        row.usable &&
        (row.level !== 'hard' || FAIR_HARD.includes(row.country_ar)),
    );
    expect(COUNTRY_FLAG_CARDS).toEqual(
      rows.map((row) => ({
        iso2: row.iso2.toLowerCase(),
        scope: row.scope,
        name: row.country_ar,
        accepted: row.accepted,
        level: row.level,
        tags: [`country:${row.iso2.toLowerCase()}`],
      })),
    );
    SCOPES.forEach((scopeKey, index) => {
      const family = familyOf(scopeKey, FLAG);
      expect(family.capacity).toBe(FLAG_COUNTS[index]);
      expect(family.bank).toBeUndefined();
      expect(
        COUNTRY_FLAG_CARDS.filter(({ scope }) => scope === scopeKey),
      ).toHaveLength(FLAG_COUNTS[index]);
      // The catalog's question is the drawing's: the screen compares them.
      expect(family.variants!.map(({ key }) => key)).toEqual([
        ...BOMB_VARIANTS[FLAG],
      ]);
      expect(family.variants![0].prompt).toBe(
        composeCountryFlag('seed', scopeKey)!.prompt,
      );
    });
  });

  it('every currency card passes readBombItem', () => {
    for (const scopeKey of SCOPES)
      for (const entry of bankOf(scopeKey, CURRENCY)) {
        const { value, problems } = readBombItem(
          {
            prompt: { ar: 'وش عملتهم؟' },
            status: 'ready',
            answerPayload: { mode: 'match', acceptedAnswers: entry.accepted },
            textCard: isTextCardPayload({
              bombTextCard: { text: entry.cardText },
            }),
            media: {
              type: 'image',
              assets: [{ url: '/card.png', altText: 'بطاقة' }],
            },
          } as never,
          1,
        );
        expect([entry.key, problems]).toEqual([entry.key, []]);
        expect(value!.acceptedAnswers).toEqual(entry.accepted);
      }
  });

  it('every text entry is free', () => {
    const paid = SCOPES.flatMap((scopeKey) =>
      TEXT.flatMap((familyKey) =>
        bankOf(scopeKey, familyKey)
          .filter((entry) =>
            familyKey === CURRENCY
              ? !(
                  entry.cardText &&
                  entry.accepted?.length &&
                  entry.subject?.length &&
                  (entry.readings?.length ?? 0) >= 2
                )
              : LISTED[familyKey][0] === RYO
                ? !isRyoBankDirectEntry(entry)
                : !isClosestBankDirectEntry(entry),
          )
          .map(({ key }) => [scopeKey, key]),
      ),
    );
    expect(paid).toEqual([]);
  });

  const FREE_BATCHES = SCOPES.flatMap((scopeKey) => [
    [scopeKey, RYO, ['country-capital', 'country-borders', 'country-phrase']],
    [
      scopeKey,
      RYO,
      ['word-meaning', 'own-name', 'ride'].filter((key) => has(scopeKey, key)),
    ],
    [scopeKey, 'closest', ['country-numbers', 'country-line']],
    [scopeKey, 'closest', ['what-year']],
    [scopeKey, 'bomb', [CURRENCY, FLAG]],
  ]) as Array<[string, string, string[]]>;

  it.each(FREE_BATCHES)(
    '%s / %s writes its whole text bank with no call, and the check refuses none of it',
    async (scopeKey, mechanicKey, familyKeys) => {
      const count = familyKeys.reduce(
        (sum, key) => sum + familyOf(scopeKey, key).capacity!,
        0,
      );
      const batch = await generate({
        scopeKey,
        mechanicKey,
        slots: plan(scopeKey, mechanicKey, familyKeys, count),
      });
      expect(batch.error).toBeNull();
      expect(batch.generateText).not.toHaveBeenCalled();
      expect(batch.reserve).not.toHaveBeenCalled();
      expect(batch.settle).not.toHaveBeenCalled();
      expect(batch.stored).toHaveLength(count);

      // Each question once, as its list words it, with what keeps it apart.
      const entries = new Map(
        familyKeys.flatMap((key) =>
          bankOf(scopeKey, key).map((entry) => [entry.key, entry] as const),
        ),
      );
      const written = batch.stored.filter(
        ({ authoring }) => authoring.familyBankEntry,
      );
      expect(
        written.map(({ authoring }) => authoring.familyBankEntry).sort(),
      ).toEqual([...entries.keys()].sort());
      for (const { draft, authoring } of written) {
        const entry = entries.get(authoring.familyBankEntry!)!;
        expect(drawTagsOf(draft.mechanicPayload)).toEqual(entry.tags ?? []);
        if (entry.prompt) expect(draft.prompt.ar).toBe(entry.prompt);
        // Wherever the options were moved to, the answer is still the list's
        // first, and each wrong one keeps its own reason.
        if (entry.options)
          expect(optionsOf({ draft, authoring })).toEqual(listedOptions(entry));
        if (entry.cardText) {
          expect(draft.mechanicPayload!.bombTextCard).toEqual({
            text: entry.cardText,
          });
          expect(draft.answerPayload.acceptedAnswers).toEqual(entry.accepted);
        }
        if (entry.slider) {
          expect(draft.answerPayload.correctValue).toBe(entry.correctValue);
          expect(draft.mechanicPayload!.closestSlider).toMatchObject({
            mode: 'numeric-range',
            ...entry.slider,
          });
        }
      }
      const flags = batch.stored.filter(
        ({ authoring }) => authoring.assignedSlot.familyKey === FLAG,
      );
      expect(flags).toHaveLength(count - written.length);
      expect(
        new Set(flags.map(({ draft }) => draft.metadata!.entityId)).size,
      ).toBe(flags.length);
      for (const { draft } of flags)
        expect(drawTagsOf(draft.mechanicPayload)).toEqual([
          expect.stringMatching(/^country:[a-z]{2}$/),
        ]);
      expect(refusals(scopeKey, mechanicKey, batch.stored)).toEqual([]);
    },
    120_000,
  );

  const WRITER = {
    subject: 'A subject in the writer’s words',
    part: 'a part the writer thought of',
  };
  /** What a writer answers for a photo slot, all of it in its own words. */
  const photoDraft =
    (scopeKey: string, familyKey: string) =>
    (entryKey: string, slotIndex: number) => ({
      slotIndex,
      concept: bankOf(scopeKey, familyKey).find(({ key }) => key === entryKey)!
        .subject![0],
      prompt: 'سؤال من الكاتب؟',
      factualClaims: ['كلام من الكاتب'],
      imageSubject: WRITER.subject,
      imageSubjectAr: '',
      imageKind: 'place',
      imageMustNotShow: ['something the writer thought of'],
      imageAltText: 'صورة من الكاتب',
      imageParts: [],
      imageAssemblyInstruction: '',
      ...(familyKey === LANDMARK
        ? {
            options: ['أول', 'ثاني', 'ثالث', 'رابع'].map((label, i) => ({
              id: 'abcd'[i],
              label,
            })),
            correctOptionId: 'b',
            distractorRationale: ['a', 'c', 'd'].map((optionId) => ({
              optionId,
              why: 'سبب من الكاتب',
            })),
            estimatedConfidence: { band: 'even', why: 'رأي الكاتب' },
          }
        : {
            answerBasis: 'knowledge-anchored',
            playerReasoningStrategy: 'تتذكر اللون',
            domainDescription: 'لون من الكاتب',
            sliderMode: 'colour-hue',
            correctValue: 200,
            colourTargetPart: WRITER.part,
          }),
    });
  /** A Scope's whole photo family as it is stored, before any photo. */
  const written = new Map<string, ReturnType<typeof generate>>();
  const photoBatch = async (scopeKey: string, familyKey: string) => {
    const at = `${scopeKey}/${familyKey}`;
    const [mechanicKey] = LISTED[familyKey];
    if (!written.has(at))
      written.set(
        at,
        generate({
          scopeKey,
          mechanicKey,
          slots: plan(
            scopeKey,
            mechanicKey,
            [familyKey],
            familyOf(scopeKey, familyKey).capacity!,
          ),
          writes: photoDraft(scopeKey, familyKey),
        }),
      );
    const { stored, error } = await written.get(at)!;
    expect(error).toBeNull();
    const questions = stored.map((row) => ({
      row,
      entry: bankOf(scopeKey, familyKey).find(
        ({ key }) => key === row.authoring.familyBankEntry,
      )!,
    }));
    expect(new Set(questions.map(({ entry }) => entry.key)).size).toBe(
      bankOf(scopeKey, familyKey).length,
    );
    return questions;
  };

  /** A photo on offer, as somebody who looks at it would tell it. */
  interface Photo {
    name: string;
    /** What it is of, in the words of the list that asks for it. */
    of: string;
    /** Something else in it, that a list may not want. */
    withA?: string;
    /** The colour of each part of it. */
    colours?: Record<string, string>;
  }

  /**
   * One stored question through the real picture step and the real check.
   * The photos are made up, and so is the model that looks at them: it answers
   * what the check asks, from the photo, and says nothing it was not asked.
   */
  async function photograph(
    scopeKey: string,
    row: Row,
    offered: {
      found?: Photo[];
      library?: Record<string, Photo>;
      /** The library's photos were approved for another real-photo question. */
      approved?: boolean;
    },
  ) {
    const { found = [], library = {} } = offered;
    const [mechanicKey] = LISTED[row.authoring.assignedSlot.familyKey];
    const urlOf = ({ name }: Photo) => `https://img.example/${name}.jpg`;
    const photos = new Map(
      [...found, ...Object.values(library)].map((one) => [urlOf(one), one]),
    );
    const assetAt = (url: string) => ({
      url,
      mimetype: 'image/jpeg',
      width: 1280,
      height: 960,
      sha256: url,
    });
    const model = jest.fn(
      async (request: {
        prompt: string;
        images: string[];
        responseSchema: { required: string[] };
      }) => {
        const { prompt, images, responseSchema } = request;
        const photo = photos.get(images[0])!;
        const part = /Look at "([^"]+)"/.exec(prompt)?.[1] ?? '';
        const seen: Record<string, unknown> = {
          readableText: '',
          leaks: Boolean(photo.withA && prompt.includes(photo.withA)),
          depictsSubject: prompt.includes(photo.of),
          overlaidText: false,
          claimedFraming: 'unstated',
          shownFraming: 'whole',
          medium: 'photograph',
          placeInFrame: 'main',
          descriptionMatches: true,
          // Nearly everything photographed here is built, worn or driven.
          sceneProblems: ['human-made-object'],
          targetColourHex: photo.colours?.[part] ?? '',
          reason: 'as seen',
        };
        return {
          text: JSON.stringify(
            Object.fromEntries(
              responseSchema.required.map((field) => [field, seen[field]]),
            ),
          ),
          usage: { promptTokens: 1, completionTokens: 1 },
        };
      },
    );
    const switches: Record<string, string> = {
      CONTENT_ENGINE_ENABLED: 'true',
      ENGINE_MEDIA_ENRICHMENT_ENABLED: 'true',
      ENGINE_MEDIA_VISION_CHECK_ENABLED: 'true',
      ENGINE_QUALITY_MODEL: 'test/vision',
    };
    const discover = jest.fn(async () => ({
      candidates: found.map((photo) => ({
        provider: 'wikimedia-commons',
        rank: 0,
        matchedPhrase: photo.name,
        // A file's name says it is the right place; the photo may not be.
        title: `${WRITER.subject} ${photo.name}.jpg`,
        downloadUrl: urlOf(photo),
        width: 1280,
        height: 960,
        originalUrl: urlOf(photo),
        pageUrl: urlOf(photo),
        originalMimetype: 'image/jpeg',
        licence: { name: 'CC BY 4.0', url: null, attributionRequired: true },
        author: 'Someone',
        credit: null,
      })),
      reports: [],
    }));
    const ingestRemote = jest.fn(async ({ url }: { url: string }) => ({
      status: 'resolved',
      asset: assetAt(url),
      provenance: { acquisition: 'retrieve', sourceUrl: url },
      rights: { status: 'UNKNOWN', source: 'unrecorded' },
    }));
    const findAll = jest.fn(async (names: Array<string | undefined>) => {
      const name = names.find((one) => one && library[one]);
      return name
        ? [
            {
              id: name,
              name,
              asset: assetAt(urlOf(library[name])),
              ...(offered.approved
                ? {
                    visualCheck: { status: 'clear', extractedHue: 10 },
                    approval: {
                      subject: name,
                      context: {
                        purpose: 'gameplay',
                        realm: null,
                        framing: null,
                        photographOnly: true,
                      },
                    },
                  }
                : {}),
            },
          ]
        : [];
    });
    const enrichment = new CandidateMediaEnrichmentService(
      { discover, isAvailable: () => true, hasFallback: () => false } as never,
      { ingestRemote } as never,
      new MediaVisualCheckService(
        { reserve: async () => ({}), settle: async () => ({}) } as never,
        { get: (key: string) => switches[key] } as never,
        { generateText: model } as never,
      ),
      { findAll } as never,
    );
    const { mediaPlan } = planCandidateMedia({
      mechanicKey,
      scopeKey,
      familyModality: familyModalityOf(row.authoring),
      imageAcquisition: familyImageAcquisitionOf(row.authoring),
      mediaPlan: null,
      flags: { enrichment: true } as never,
      acquisitionHeld: false,
    });
    expect(mediaPlan).toHaveLength(1);
    const { set } = await enrichment.enrich({
      mechanicKey,
      scopeKey,
      authoring: row.authoring,
      mediaPlan,
      mediaReviewRevision: null,
      check: {
        jobId: 'job-1',
        candidateId: 'cand-1',
        question: row.draft.prompt.ar,
        // Neither kind has typed answers to tell the check of, so the list's
        // own words are all it has to go by.
        acceptedAnswers: [],
      },
    } as never);
    const media = set['draft.media'] as
      { assets: Array<{ url: string }> } | undefined;
    const [slot] = set.mediaPlan as CandidateMediaSlot[];
    return {
      shown: media && photos.get(media.assets[0].url)?.name,
      failureReason: slot.failureReason,
      correctValue: set['draft.answerPayload.correctValue'],
      searches: discover.mock.calls.length,
      looks: model.mock.calls.length,
      downloads: ingestRemote.mock.calls.length,
      askedLibraryFor: findAll.mock.calls[0][0],
    };
  }

  it.each(SCOPES)(
    '%s keeps the approved landmark prompt and options whatever the model writes',
    async (scopeKey) => {
      const questions = await photoBatch(scopeKey, LANDMARK);
      for (const { row, entry } of questions) {
        expect(row.draft.prompt.ar).toBe(entry.prompt);
        expect(optionsOf(row)).toEqual(listedOptions(entry));
      }
      const rows = questions.map(({ row }) => row);
      expect(refusals(scopeKey, RYO, rows)).toEqual([]);
    },
  );

  it.each(SCOPES)(
    '%s writes the colour slider and measures the part its list names',
    async (scopeKey) => {
      const questions = await photoBatch(scopeKey, COLOUR);
      for (const { row, entry } of questions) {
        expect(row.draft.prompt.ar).toBe(entry.prompt);
        expect(row.draft.mechanicPayload!.closestSlider).toEqual({
          mode: 'colour-hue',
          min: 0,
          max: 360,
          step: 1,
          revealSeconds: 3,
        });
        expect(entry.colourTargetPart).toBeTruthy();
        // The reviewer, and the duplicate rule, read the part from here.
        expect(row.draft.metadata!.notes).toBe(
          `Colour target: ${entry.colourTargetPart}`,
        );
        const { shown, correctValue } = await photograph(scopeKey, row, {
          found: [
            {
              name: 'photo',
              of: entry.pictureShows!,
              colours: {
                [entry.colourTargetPart!]: '#1e5fbf',
                [WRITER.part]: '#c0392b',
              },
            },
          ],
        });
        expect([entry.key, shown, correctValue]).toEqual([
          entry.key,
          'photo',
          hexToChromaticHue('#1e5fbf')!.hue,
        ]);
      }
      const rows = questions.map(({ row }) => row);
      expect(refusals(scopeKey, 'closest', rows)).toEqual([]);
    },
  );

  it('asks the library for the landmark by its own names first', async () => {
    const scopeKey = 'western-europe';
    const { row, entry } = (await photoBatch(scopeKey, LANDMARK)).find(
      (one) => one.entry.key === 'lan-pisa-tower',
    )!;
    const { shown, searches, askedLibraryFor } = await photograph(
      scopeKey,
      row,
      {
        library: {
          [WRITER.subject]: { name: 'other', of: 'another place' },
          'Leaning Tower of Pisa': { name: 'tower', of: entry.pictureShows! },
        },
      },
    );
    expect(askedLibraryFor.slice(0, 3)).toEqual([
      'برج بيزا',
      'Leaning Tower of Pisa',
      WRITER.subject,
    ]);
    expect(shown).toBe('tower');
    expect(searches).toBe(0);
  });

  // شفشاون is a landmark question and a colour question: a photo the library
  // holds from one of them was never looked at for the other's words.
  it.each([
    [LANDMARK, 'lan-chefchaouen'],
    [COLOUR, 'col-ma-chefchaouen'],
  ])(
    'looks at a library photo again for its own list (%s)',
    async (familyKey, key) => {
      const scopeKey = 'arab-countries';
      const { row, entry } = (await photoBatch(scopeKey, familyKey)).find(
        (one) => one.entry.key === key,
      )!;
      const photo = (withA?: string): Photo => ({
        name: 'held',
        of: entry.pictureShows!,
        ...(withA ? { withA } : {}),
        ...(entry.colourTargetPart
          ? { colours: { [entry.colourTargetPart]: '#1e5fbf' } }
          : {}),
      });
      for (const approved of [true, false]) {
        const from = (held: Photo) =>
          photograph(scopeKey, row, { library: { شفشاون: held }, approved });
        const spoiled = await from(photo(entry.pictureHides![0]));
        expect([approved, spoiled.shown]).toEqual([approved, undefined]);
        const clean = await from(photo());
        expect([approved, clean.shown, clean.looks]).toEqual([
          approved,
          'held',
          1,
        ]);
      }
    },
  );

  const PHOTO_CASES = SCOPES.flatMap((scopeKey) =>
    PHOTO.map((familyKey) => [scopeKey, familyKey] as const),
  );

  // A landmark is a building more often than not, and the rules for the
  // Animals' photos refuse a picture with any building in it.
  it.each(PHOTO_CASES)(
    '%s / %s tells the picture check what must not be visible, and takes the first photo without it',
    async (scopeKey, familyKey) => {
      for (const { row, entry } of await photoBatch(scopeKey, familyKey)) {
        const photo = (name: string, withA?: string): Photo => ({
          name,
          of: entry.pictureShows!,
          ...(withA ? { withA } : {}),
          ...(entry.colourTargetPart
            ? { colours: { [entry.colourTargetPart]: '#1e5fbf' } }
            : {}),
        });
        const { shown } = await photograph(scopeKey, row, {
          found: [
            photo('spoiled', entry.pictureHides![0]),
            photo('flag', SAUDI_FLAG),
            photo('clean'),
          ],
        });
        expect([entry.key, shown]).toEqual([entry.key, 'clean']);
      }
    },
  );

  it.each(SCOPES)(
    '%s leaves a landmark whose photo is refused with no picture, never with another place’s',
    async (scopeKey) => {
      const questions = await photoBatch(scopeKey, LANDMARK);
      for (const [index, { row, entry }] of questions.entries()) {
        const other = questions[(index + 1) % questions.length].entry;
        const { shown, failureReason, looks, downloads } = await photograph(
          scopeKey,
          row,
          { found: [{ name: 'other', of: other.pictureShows! }] },
        );
        expect([entry.key, shown, failureReason, looks, downloads]).toEqual([
          entry.key,
          undefined,
          'MEDIA_DISCOVERY_NO_CONFIDENT_MATCH',
          1,
          0,
        ]);
      }
    },
  );

  // Two Scopes may ask alike (سوريا and تركيا both have a ليرة): the engine
  // notes that beside the question and refuses neither.
  it.each(SCOPES)('no two entries of %s are the same question', (scopeKey) => {
    const identity = (
      familyKey: string,
      draft: Record<string, unknown>,
      entityId: string,
      colourTargetPart?: string,
    ) =>
      extractContentIdentity({
        worldKey: WORLD,
        scopeKey,
        ...draft,
        metadata: {
          familyKey,
          entityId,
          ...(colourTargetPart
            ? { notes: `Colour target: ${colourTargetPart}` }
            : {}),
        },
      } as never);
    const items = [
      ...Object.entries(LISTED).flatMap(([familyKey, [mechanicKey]]) =>
        bankOf(scopeKey, familyKey).map((entry) => ({
          mechanicKey,
          key: entry.key,
          identity: identity(
            familyKey,
            {
              prompt: { ar: entry.prompt },
              ...(entry.options
                ? {
                    answerPayload: {
                      mode: 'multiple_choice',
                      options: entry.options.map((label, i) => ({
                        id: 'abcd'[i],
                        label: { ar: label },
                      })),
                      correctOptionId: 'a',
                    },
                  }
                : {
                    answerPayload: {
                      mode: 'closest',
                      correctValue: entry.correctValue ?? 0,
                    },
                    mechanicPayload: {
                      closestSlider: entry.slider ?? {
                        mode: 'colour-hue',
                        min: 0,
                        max: 360,
                        step: 1,
                      },
                    },
                  }),
            },
            familyBankEntityId(familyKey, entry.key),
            entry.colourTargetPart,
          ),
        })),
      ),
      ...bankOf(scopeKey, CURRENCY).map((entry) => ({
        mechanicKey: 'bomb',
        key: entry.key,
        identity: identity(
          CURRENCY,
          {
            prompt: {
              ar:
                entry.variant === 'currency-of-country'
                  ? 'وش عملتهم؟'
                  : 'عملة أي دولة؟',
            },
            answerPayload: { mode: 'match', acceptedAnswers: entry.accepted },
            mechanicPayload: { bombTextCard: { text: entry.cardText } },
          },
          familyBankEntityId(CURRENCY, entry.key),
        ),
      })),
      ...COUNTRY_FLAG_CARDS.filter(({ scope }) => scope === scopeKey).map(
        (card) => ({
          mechanicKey: 'bomb',
          key: `flag-${card.iso2}`,
          identity: identity(
            FLAG,
            {
              prompt: { ar: 'علم أي دولة؟' },
              answerPayload: { mode: 'match', acceptedAnswers: card.accepted },
            },
            countryFlagEntityId(card),
          ),
        }),
      ),
    ];
    const same = [RYO, 'closest', 'bomb'].flatMap((mechanicKey) => {
      const own = items.filter((item) => item.mechanicKey === mechanicKey);
      return own.flatMap((one, index) =>
        own.slice(index + 1).flatMap((other) => {
          const { result, reasonCode } = applyDuplicateRule(
            mechanicKey,
            one.identity,
            other.identity,
            compareContentIdentities(one.identity, other.identity),
          );
          return result === 'DISTINCT'
            ? []
            : [[one.key, other.key, result, reasonCode]];
        }),
      );
    });
    expect(same).toEqual([]);
  });

  it('a batch larger than the bank is refused before any spend', async () => {
    const scopeKey = 'north-america';
    const { capacity } = familyOf(scopeKey, 'country-phrase');
    expect(capacity).toBe(3);
    // The planner says how many fit, before a job exists.
    expect(() =>
      plan(scopeKey, RYO, ['country-phrase'], capacity! + 1),
    ).toThrow(CreativePlannerError);
    // A plan that asks for more anyway is refused by the generator, never
    // topped up with a question the writer makes.
    const slots = plan(scopeKey, RYO, ['country-phrase'], capacity!);
    const batch = await generate({
      scopeKey,
      mechanicKey: RYO,
      slots: [...slots, { ...slots[0], slotIndex: slots.length }],
    });
    expect(batch.error).toMatchObject({ code: 'FAMILY_BANK_EXHAUSTED' });
    expect(batch.generateText).not.toHaveBeenCalled();
    expect(batch.reserve).not.toHaveBeenCalled();
    expect(batch.stored).toEqual([]);
  });

  it('keeps a country’s flag and its currency out of one challenge', () => {
    for (const scopeKey of SCOPES)
      for (const { iso2, tags } of COUNTRY_FLAG_CARDS.filter(
        ({ scope }) => scope === scopeKey,
      )) {
        const card = bankOf(scopeKey, CURRENCY).find(
          ({ key }) => key === `cur-${iso2}`,
        );
        if (card) expect(card.tags).toEqual(expect.arrayContaining(tags));
      }
  });
});
