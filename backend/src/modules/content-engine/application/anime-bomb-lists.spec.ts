import { readFileSync } from 'fs';
import { join } from 'path';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import {
  BOMB_PICTURE_ANSWER_NOT_LISTED,
  bombPictureAnswers,
  readBombPictureFile,
} from '../domain/bomb-pictures';
import {
  mediaIntentOf,
  unpicturableKindOf,
} from '../domain/candidate-media-intent';
import { resolveCanonicalFamilies } from '../domain/canonical-families';
import {
  compareContentIdentities,
  extractContentIdentity,
} from '../domain/content-identity.policy';
import { applyDuplicateRule } from '../domain/duplicate-rule';
import { BombPictureService } from './bomb-picture.service';
import { GenerationPlannerService } from './generation-planner.service';

/** القنبلة's four new anime families (owner, 2026-12-31): hair, moves, marks, things. */
const LISTED: Record<string, Record<string, number>> = {
  naruto: {
    'hair-colour': 14,
    'technique-name': 11,
    'whose-symbol': 8,
    'what-is-this': 10,
  },
  'one-piece': {
    'hair-colour': 12,
    'technique-name': 9,
    'whose-symbol': 11,
    'what-is-this': 9,
  },
  bleach: { 'hair-colour': 12, 'technique-name': 6, 'what-is-this': 6 },
  'demon-slayer': { 'technique-name': 8, 'what-is-this': 8 },
  'dragon-ball': { 'technique-name': 10 },
  'jujutsu-kaisen': { 'technique-name': 6 },
};
const NAMES = ['character-frame', 'whose-eyes'];
const root = join(__dirname, '../../../../..');
const catalogOf = (scope: string) => {
  const source = join(
    root,
    `ai/.opencode/skills/worlds/anime/scopes/${scope}/KNOWLEDGE.md`,
  );
  return resolveCanonicalFamilies(
    [{ slot: 'knowledge', source, text: readFileSync(source, 'utf8') }],
    { worldKey: 'anime', scopeKey: scope },
  );
};
const fileOf = (scope: string) =>
  JSON.parse(
    readFileSync(
      join(root, `content-sources/anime/${scope}/bomb-pictures.json`),
      'utf8',
    ),
  ) as { subjects: Array<Record<string, string>> };
const service = new BombPictureService();
const planOne = (scope: string, familyKey: string, jobId = 'job') =>
  service
    .planBatch({
      jobId,
      worldKey: 'anime',
      scopeKey: scope,
      mechanicKey: 'bomb',
      slots: Array.from({ length: LISTED[scope][familyKey] }, () => ({
        familyKey,
      })),
    })
    .plans.values();
const built = (scope: string, familyKey: string) =>
  [...planOne(scope, familyKey)].map((plan) => ({
    plan,
    ...service.build({
      plan,
      draft: { metadata: {} },
      authoring: {
        mediaIntent: {
          slotKey: 'item-image',
          subject: 'what the model wrote',
          altText: 'ناروتو بشعره الأصفر',
          mustNotShow: ['yellow hair'],
        },
      },
    }),
  }));

describe.each(Object.keys(LISTED))('the picture list of %s', (scope) => {
  const catalog = catalogOf(scope);
  const file = fileOf(scope);
  const records = readBombPictureFile(file);

  it('holds what its catalog says, every subject with its source', () => {
    expect(records).toHaveLength(file.subjects.length);
    const counted: Record<string, number> = {};
    for (const { familyKey } of records)
      counted[familyKey] = (counted[familyKey] ?? 0) + 1;
    expect(counted).toEqual(LISTED[scope]);
    for (const [familyKey, count] of Object.entries(counted)) {
      const family = catalog.families.find(
        (one) => one.familyKey === familyKey,
      )!;
      expect([familyKey, family.capacity]).toEqual([familyKey, count]);
      for (const variant of family.variants!) {
        const own = records.filter(
          (one) => one.familyKey === familyKey && one.variant === variant.key,
        );
        expect([variant.key, own.length]).toEqual([
          variant.key,
          variant.capacity,
        ]);
        for (const { prompt } of own) expect(prompt).toBe(variant.prompt);
      }
    }
    for (const subject of file.subjects)
      expect(subject.source).toMatch(/^https:\/\/[a-z-]+\.fandom\.com\/wiki\//);
  });

  it('takes Arabic and English, and no name answers two of one question', () => {
    const askers = new Map<string, string>();
    for (const record of records) {
      const answers = bombPictureAnswers(record);
      expect(answers.some((one) => /\p{Script=Arabic}/u.test(one))).toBe(true);
      expect(answers.some((one) => /[a-z]/i.test(one))).toBe(true);
      expect(record.prompt.split(' ').length).toBeLessThanOrEqual(7);
      if (record.familyKey === 'hair-colour') continue;
      for (const answer of answers) {
        const key = `${record.familyKey}:${normalizeAnswer(answer)}`;
        expect([key, askers.get(key) ?? record.key]).toEqual([key, record.key]);
        askers.set(key, record.key);
      }
    }
  });

  it('names nothing its Scope has no usable picture for', () => {
    for (const familyKey of Object.keys(LISTED[scope]))
      for (const { authoring, draft } of built(scope, familyKey)) {
        const intent = mediaIntentOf(
          {
            mediaIntent: {
              ...(authoring.mediaIntent as object),
              pictureSubject: catalog.pictureSubject,
            },
          },
          'item-image',
        );
        expect(
          unpicturableKindOf(intent, (draft.prompt as { ar: string }).ar),
        ).toBeUndefined();
      }
  });

  it.each([5, 10, 15])('asks two names in five at most of %i', (count) => {
    for (let seed = 0; seed < 12; seed += 1) {
      const { slots = [] } = new GenerationPlannerService().plan({
        worldKey: 'anime',
        scopeKey: scope,
        mechanicKey: 'bomb',
        count,
        catalog,
        seed: `s-${seed}`,
      });
      expect(slots).toHaveLength(count);
      expect(
        slots.filter(({ familyKey }) => NAMES.includes(familyKey)).length,
      ).toBeLessThanOrEqual(Math.floor(count * 0.4));
      expect(slots.some(({ familyKey }) => familyKey === 'missing-part')).toBe(
        false,
      );
    }
  });
});

describe('«وش لون شعره؟»', () => {
  const items = built('naruto', 'hair-colour');
  const naruto = items.find(
    ({ plan }) => plan.record.key === 'hair-naruto-uzumaki',
  )!;

  it('pictures the character and answers with the colour', () => {
    expect(naruto.draft).toMatchObject({
      prompt: { ar: 'وش لون شعره؟' },
      answerPayload: { mode: 'match' },
    });
    expect(
      (naruto.draft.answerPayload as { acceptedAnswers: string[] })
        .acceptedAnswers,
    ).toEqual(expect.arrayContaining(['أصفر', 'أشقر', 'Yellow']));
    const intent = mediaIntentOf(naruto.authoring, 'item-image')!;
    expect(intent).toMatchObject({
      subject: 'Naruto Uzumaki',
      subjectAr: 'ناروتو',
      kind: 'person',
      answerNotSubject: true,
    });
    // Neither the model's words nor the colour reach the picture's search.
    expect(JSON.stringify(intent)).not.toMatch(/yellow hair|الأصفر/);
    expect(intent.webPhrase).toBe(intent.mustShow);
  });

  it('leaves out black hair, which a black and white picture gives away', () => {
    for (const scope of ['naruto', 'one-piece', 'bleach'])
      for (const { plan } of built(scope, 'hair-colour'))
        expect(['أسود', 'بني']).not.toContain(plan.record.nameAr);
  });

  it('is shown in black and white by its catalog', () => {
    for (const scope of ['naruto', 'one-piece', 'bleach'])
      expect(
        catalogOf(scope).families.find(
          ({ familyKey }) => familyKey === 'hair-colour',
        )?.subjectPresentation,
      ).toBe('black-and-white');
  });

  it('holds two characters of one colour to be two questions', () => {
    const identities = items
      .filter(({ plan }) => plan.record.nameAr === 'أصفر')
      .map(({ draft }) =>
        extractContentIdentity({
          ...draft,
          worldKey: 'anime',
          scopeKey: 'naruto',
          mechanicPayload: { subjectPresentation: 'black-and-white' },
        } as never),
      );
    expect(identities.length).toBeGreaterThan(2);
    const [first, ...others] = identities;
    const verdict = (other: typeof first) =>
      applyDuplicateRule(
        'bomb',
        first,
        other,
        compareContentIdentities(first, other),
      ).result;
    for (const other of others) expect(verdict(other)).toBe('DISTINCT');
    expect(verdict(first)).toBe('DUPLICATE');
  });

  it('refuses an open item: a colour alone says nobody’s name', () => {
    const reviewed = service.reviewOpen({
      worldKey: 'anime',
      scopeKey: 'naruto',
      mechanicKey: 'bomb',
      familyKey: 'hair-colour',
      draft: { answerPayload: { mode: 'match', acceptedAnswers: ['أصفر'] } },
      authoring: { mediaIntent: { subject: 'Naruto Uzumaki' } },
    });
    expect(reviewed?.stamp).toEqual({ status: 'unlisted' });
    expect(BOMB_PICTURE_ANSWER_NOT_LISTED).toBeTruthy();
  });
});

it('bars the written name of a move, never the move', () => {
  const rasengan = built('naruto', 'technique-name').find(
    ({ plan }) => plan.record.nameEn === 'Rasengan',
  )!;
  const intent = mediaIntentOf(rasengan.authoring, 'item-image')!;
  expect(intent.mustNotShow).toEqual([
    'the written word "Rasengan"',
    'the written word "راسينغان"',
  ]);
  expect(intent.altText).toBeUndefined();
});
