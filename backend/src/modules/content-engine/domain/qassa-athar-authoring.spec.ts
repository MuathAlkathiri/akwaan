import { QASSA_ATHAR_COLUMNS } from '../../live-game-sessions/domain/qassa-athar-columns';
import { buildQassaAtharDataset } from '../../live-game-sessions/domain/qassa-athar-content';
import {
  QASSA_ATHAR_CANDIDATE_SCHEMA,
  QASSA_ATHAR_TASK_GUIDANCE,
  QassaAtharNeighbour,
  qassaAtharAcceptedAnswers,
  qassaAtharAnimalOfDraft,
  qassaAtharFactualClaims,
  qassaAtharPayloadOf,
  qassaAtharScreenProblems,
  readQassaAtharProposal,
} from './qassa-athar-authoring';

/** One model item for «الوشق», the way the schema asks for it. */
const proposal = (over: Record<string, unknown> = {}) =>
  readQassaAtharProposal({
    concept: 'يعرفه الناس من الوثائقيات بأذونه المدببة',
    nameAr: 'الوشق',
    nameEn: 'Eurasian lynx',
    animalId: 'eurasian-lynx',
    scopeKey: 'wild',
    aliasesAr: ['وشق', 'Lynx'],
    values: {
      class: 'mammal',
      diet: 'carnivore',
      habitat: 'forest',
      weightKg: 22,
      legs: 4,
    },
    sources: Object.fromEntries(
      QASSA_ATHAR_COLUMNS.map((c) => [
        c.key,
        `https://example.org/lynx#${c.key}`,
      ]),
    ),
    ...over,
  });

const draftOf = (p = proposal()) => ({
  prompt: { ar: p.nameAr },
  answerPayload: {
    mode: 'match',
    acceptedAnswers: qassaAtharAcceptedAnswers(p.nameAr, p.aliasesAr),
  },
  mechanicPayload: qassaAtharPayloadOf(p),
});

const published = (
  nameAr: string,
  id: string,
  values: Record<string, string | number>,
  aliasesAr: string[] = [],
): QassaAtharNeighbour => ({
  animal: { id, nameAr, aliasesAr, scopeId: 'wild', values },
  origin: 'published',
});

const codes = (
  draft: Record<string, unknown>,
  neighbours: QassaAtharNeighbour[] = [],
  proposedScopeKey = 'wild',
) =>
  qassaAtharScreenProblems({
    draft,
    proposedScopeKey,
    jobScopeKey: 'wild',
    neighbours,
  }).map((problem) => problem.code);

describe('خمّن المخفي authoring (D-138)', () => {
  it('generates the schema and the prompt vocabularies from the columns', () => {
    const item = (
      QASSA_ATHAR_CANDIDATE_SCHEMA as {
        properties: {
          candidates: {
            items: {
              properties: {
                values: {
                  properties: Record<string, { enum?: string[] }>;
                  required: string[];
                };
                sources: { required: string[] };
              };
            };
          };
        };
      }
    ).properties.candidates.items.properties;
    expect(item.values.required).toEqual(QASSA_ATHAR_COLUMNS.map((c) => c.key));
    expect(item.sources.required).toEqual(
      QASSA_ATHAR_COLUMNS.map((c) => c.key),
    );
    for (const column of QASSA_ATHAR_COLUMNS) {
      if (column.kind !== 'categorical') continue;
      const ids = (column.vocabulary ?? []).map((entry) => entry.id);
      expect(item.values.properties[column.key].enum).toEqual(ids);
      for (const id of ids)
        expect(QASSA_ATHAR_TASK_GUIDANCE).toContain(`"${id}"`);
    }
    expect(QASSA_ATHAR_TASK_GUIDANCE).toMatch(/no continent/i);
    expect(QASSA_ATHAR_TASK_GUIDANCE).toMatch(/typical adult/);
  });

  it('keeps the name first and drops names grading folds together', () => {
    expect(
      qassaAtharAcceptedAnswers('الوشق', ['وشق', 'Lynx', 'الوشق', 'lynx']),
    ).toEqual(['الوشق', 'Lynx']);
  });

  it('writes one claim per column value', () => {
    const p = proposal();
    const claims = qassaAtharFactualClaims(p, qassaAtharPayloadOf(p));
    expect(claims).toHaveLength(QASSA_ATHAR_COLUMNS.length);
    expect(claims).toEqual([
      'تصنيف الوشق (Eurasian lynx): ثدييات (mammal)',
      'الوشق (Eurasian lynx) حيوان ياكل لحم (carnivore)',
      'البيئة الرئيسية التي يعيش فيها الوشق (Eurasian lynx): غابة (forest)',
      'وزن الوشق (Eurasian lynx) البالغ النموذجي حوالي 22 كجم',
      'عدد أرجل الوشق (Eurasian lynx) البالغ 4',
    ]);
  });

  it('shapes the item the game reads', () => {
    const draft = draftOf();
    expect(draft.mechanicPayload).toEqual({
      variant: 'qassa-athar-animal',
      animalId: 'eurasian-lynx',
      values: {
        class: 'mammal',
        diet: 'carnivore',
        habitat: 'forest',
        weightKg: 22,
        legs: 4,
      },
      sources: expect.objectContaining({
        weightKg: 'https://example.org/lynx#weightKg',
      }),
    });
    // The publish-time list builder takes it as it is.
    const dataset = buildQassaAtharDataset([
      {
        contentItemId: 'item-1',
        nameAr: draft.prompt.ar,
        acceptedAnswers: draft.answerPayload.acceptedAnswers,
        scopeSlug: 'wild',
        mechanicPayload: draft.mechanicPayload,
      },
    ]);
    expect(dataset.excluded).toEqual([]);
    expect(dataset.dataset.animals[0]).toMatchObject({
      id: 'eurasian-lynx',
      nameAr: 'الوشق',
      // «وشق» folds into «الوشق» and is not kept twice.
      aliasesAr: ['Lynx'],
    });
    expect(qassaAtharAnimalOfDraft(draft, 'wild')?.aliasesAr).toEqual(['Lynx']);
  });

  describe('the screen', () => {
    it('passes a sourced animal no other one clashes with', () => {
      expect(
        codes(draftOf(), [
          published('الأسد', 'lion', {
            class: 'mammal',
            diet: 'carnivore',
            habitat: 'savanna',
            weightKg: 190,
            legs: 4,
          }),
        ]),
      ).toEqual([]);
    });

    it('blocks a value outside its list and a missing number, and never stores an unknown column', () => {
      const draft = draftOf(
        proposal({
          values: {
            class: 'cat',
            diet: 'carnivore',
            habitat: 'forest',
            legs: 4,
            continent: 'asia',
          },
        }),
      );
      expect(Object.keys(draft.mechanicPayload.values)).not.toContain(
        'continent',
      );
      const found = codes(
        draftOf(
          proposal({
            values: {
              class: 'cat',
              diet: 'carnivore',
              habitat: 'forest',
              legs: 4,
              continent: 'asia',
            },
          }),
        ),
      );
      expect(
        found.filter((c) => c === 'QASSA_ATHAR_PAYLOAD_INVALID'),
      ).toHaveLength(2);
    });

    it('blocks a value without an https source', () => {
      expect(
        codes(draftOf(proposal({ sources: { class: 'http://example.org' } }))),
      ).toContain('QASSA_ATHAR_SOURCE_MISSING');
    });

    it("blocks an animal the model placed outside the job's Scope", () => {
      expect(codes(draftOf(), [], 'marine')).toContain(
        'QASSA_ATHAR_SCOPE_MISMATCH',
      );
    });

    it('blocks a name already published in the World, folded as grading folds it', () => {
      const found = codes(draftOf(), [
        published(
          'عناق الأرض',
          'caracal',
          {
            class: 'mammal',
            diet: 'carnivore',
            habitat: 'desert',
            weightKg: 13,
            legs: 4,
          },
          ['وشق'],
        ),
      ]);
      expect(found).toContain('QASSA_ATHAR_ALREADY_IN_WORLD');
    });

    it('blocks a twin in every column and a repeated id', () => {
      const found = codes(draftOf(), [
        published('الذئب', 'gray-wolf', {
          class: 'mammal',
          diet: 'carnivore',
          habitat: 'forest',
          weightKg: 22,
          legs: 4,
        }),
        published('الوشق الأوراسي', 'eurasian-lynx', {
          class: 'mammal',
          diet: 'carnivore',
          habitat: 'forest',
          weightKg: 25,
          legs: 4,
        }),
      ]);
      expect(found).toEqual(
        expect.arrayContaining(['QASSA_ATHAR_TWIN', 'QASSA_ATHAR_CONFLICT']),
      );
    });

    it('blocks the same animal twice in one batch', () => {
      const other = qassaAtharAnimalOfDraft(draftOf(), 'wild')!;
      expect(codes(draftOf(), [{ animal: other, origin: 'batch' }])).toContain(
        'QASSA_ATHAR_DUPLICATE_IN_BATCH',
      );
    });
  });
});
