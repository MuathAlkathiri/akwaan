import { ConfigService } from '@nestjs/config';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { resolve } from 'path';
import { QASSA_ATHAR_COLUMNS } from '../../live-game-sessions/domain/qassa-athar-columns';
import { ContentItemCompatibilityPolicy } from '../../world-content/domain/content-item-compatibility.policy';
import {
  ChallengeAnswerMode,
  ChallengeFamily,
  ContentItemStatus,
  WorldContentStatus,
} from '../../world-content/domain/world-content.constants';
import {
  challengeType,
  scope,
} from '../../world-content/domain/world-content.fixtures';
import { CreateContentItemDto } from '../../world-content/dto/content-item.dto';
import {
  generatorAnswerModeFor,
  promptVersionFor,
} from '../domain/generation-specification';
import { resolveMediaRequirements } from '../domain/media-requirements';
import { QASSA_ATHAR_FAMILY_KEY } from '../domain/qassa-athar-authoring';
import { AuthoringContextService } from './authoring-context.service';
import { CandidateCompatibilityService } from './candidate-compatibility.service';
import {
  CandidateGeneratorService,
  composeGenerationPrompt,
} from './candidate-generator.service';
import { DeterministicScreenService } from './deterministic-screen.service';

/**
 * «خمّن المخفي» from the engine (D-138): the model proposes an animal record,
 * the engine writes one claim per value, the screen holds it against the
 * World, and an approved candidate is a draft item in the shape the game
 * reads.
 */
const ROOT = resolve(__dirname, '../../../../..');

const generator = () =>
  new CandidateGeneratorService(
    {} as never,
    {} as never,
    {} as never,
    { get: () => undefined } as unknown as ConfigService,
  );

const sources = Object.fromEntries(
  QASSA_ATHAR_COLUMNS.map((c) => [c.key, `https://example.org/${c.key}`]),
);

const authored = (over: Record<string, unknown> = {}) => ({
  concept: 'معروف من الوثائقيات',
  nameAr: 'الوشق',
  nameEn: 'Eurasian lynx',
  animalId: 'eurasian-lynx',
  scopeKey: 'wild',
  aliasesAr: ['Lynx'],
  values: {
    class: 'mammal',
    diet: 'carnivore',
    habitat: 'forest',
    weightKg: 22,
    legs: 4,
  },
  sources,
  ...over,
});

const parse = (items: unknown[]) =>
  generator().parse(
    JSON.stringify({ candidates: items }),
    items.length,
    'match',
    {
      mechanicKey: 'qassa-athar',
    },
  );

describe('خمّن المخفي generation', () => {
  it('is generatable in the match answer mode on its own prompt revision', () => {
    expect(generatorAnswerModeFor('qassa-athar')).toBe('match');
    expect(promptVersionFor('qassa-athar')).toBe('qassa-athar-v1');
  });

  it('needs no media', () => {
    expect(
      resolveMediaRequirements({
        mechanicKey: 'qassa-athar',
        scopeKey: 'wild',
      }),
    ).toEqual([]);
  });

  it('asks for the animal record, never for a question about it', () => {
    const service = new AuthoringContextService({
      get: (key: string) =>
        key === 'ENGINE_AUTHORING_ROOT' ? ROOT : undefined,
    } as unknown as ConfigService);
    const context = service.resolve(
      { mechanicKey: 'qassa-athar', worldKey: 'animals', scopeKey: 'wild' },
      { quiet: true },
    );
    const prompt = composeGenerationPrompt(context, 3, 'match', {
      existingPrompts: ['الأسد', 'الجمل'],
    });
    expect(prompt).toContain('## خمّن المخفي TASK');
    expect(prompt).toContain(QASSA_ATHAR_FAMILY_KEY);
    expect(prompt).not.toContain(
      'The correct answer must never appear in the prompt text.',
    );
    expect(prompt).not.toContain('## ANSWER LIBRARY');
    expect(prompt).toContain('الجمل');
  });

  it('builds the item the game reads, with one claim per value', () => {
    const [candidate] = parse([authored()]);
    expect(candidate.draft).toEqual({
      prompt: { ar: 'الوشق' },
      answerPayload: { mode: 'match', acceptedAnswers: ['الوشق', 'Lynx'] },
      mechanicPayload: {
        variant: 'qassa-athar-animal',
        animalId: 'eurasian-lynx',
        values: {
          class: 'mammal',
          diet: 'carnivore',
          habitat: 'forest',
          weightKg: 22,
          legs: 4,
        },
        sources,
      },
      metadata: { entityId: 'qassa-athar:eurasian-lynx' },
    });
    expect(candidate.factualClaims).toHaveLength(QASSA_ATHAR_COLUMNS.length);
    expect(candidate.factualClaims).toContain(
      'وزن الوشق (Eurasian lynx) البالغ النموذجي حوالي 22 كجم',
    );
    expect(candidate.authoring).toEqual({
      concept: 'معروف من الوثائقيات',
      qassaAthar: { scopeKey: 'wild', nameEn: 'Eurasian lynx' },
    });
  });

  it('leaves a bad value to the screen, so one animal never fails the batch', () => {
    const [bad, good] = parse([
      authored({ values: { class: 'cat' } }),
      authored({ nameAr: 'الراكون', animalId: 'raccoon' }),
    ]);
    expect(bad.draft.mechanicPayload).toBeDefined();
    expect(good.draft.prompt).toEqual({ ar: 'الراكون' });
  });

  it('refuses an item with no name', () => {
    expect(() => parse([authored({ nameAr: '' })])).toThrow(
      /must name its animal/,
    );
  });

  it('becomes a draft Content Item the canonical DTO and policy accept', async () => {
    const [candidate] = parse([authored()]);
    const dto = plainToInstance(CreateContentItemDto, {
      ...candidate.draft,
      scopeId: '507f1f77bcf86cd799439011',
      compatibleChallengeTypeIds: ['507f1f77bcf86cd799439012'],
      status: ContentItemStatus.DRAFT,
    });
    expect(
      await validate(dto, { whitelist: true, forbidNonWhitelisted: true }),
    ).toEqual([]);
    const compatibility = new CandidateCompatibilityService(
      new ContentItemCompatibilityPolicy(),
    ).evaluate({
      mechanicKey: 'qassa-athar',
      draft: candidate.draft,
      references: {
        scope: scope({
          id: 'scope-wild',
          worldId: 'world-animals',
          slug: 'wild',
        }),
        worldStatus: WorldContentStatus.ACTIVE,
        challengeType: challengeType({
          id: 'challenge-qassa',
          slug: 'qassa-athar',
          family: ChallengeFamily.SIGNATURE,
          answerMode: ChallengeAnswerMode.MATCH,
        }),
      },
    });
    expect(compatibility.preDraft.blockers).toEqual([]);
  });
});

describe('خمّن المخفي screen', () => {
  const lion = {
    id: 'lion',
    nameAr: 'الأسد',
    aliasesAr: ['سبع'],
    scopeId: 'wild',
    values: {
      class: 'mammal',
      diet: 'carnivore',
      habitat: 'savanna',
      weightKg: 190,
      legs: 4,
    },
  };
  const setup = async (published = [lion]) => {
    const catalog = {
      load: jest.fn(async () => ({
        dataset: { version: 5, columns: [], animals: published },
        contentItemIdByAnimalId: {},
        excluded: [],
      })),
    };
    const query = (rows: unknown[]) => ({
      find: () => ({
        limit: () => ({ lean: () => ({ exec: async () => rows }) }),
      }),
    });
    const worlds = query([
      { _id: 'world-animals', slug: 'animals', name: 'Animals' },
    ]);
    const scopes = query([
      {
        _id: 'scope-wild',
        slug: 'wild',
        name: 'wild',
        worldId: 'world-animals',
      },
    ]);
    const service = new DeterministicScreenService(
      { get: () => undefined } as unknown as ConfigService,
      undefined,
      undefined,
      undefined,
      undefined,
      worlds as never,
      scopes as never,
      undefined,
      catalog as never,
    );
    const session = service.createSession({
      worldKey: 'animals',
      scopeKey: 'wild',
    });
    await service.loadQassaAtharWorld(
      { worldKey: 'animals', scopeKey: 'wild' },
      session,
    );
    service.beginBatch(undefined, undefined, { scopeKey: 'wild', session });
    const screen = (item: Record<string, unknown>) => {
      const [candidate] = parse([item]);
      return service.screen(candidate.draft, candidate.authoring as never, {
        mechanicKey: 'qassa-athar',
        scopeKey: 'wild',
        worldKey: 'animals',
        session,
      });
    };
    return { service, session, catalog, screen };
  };
  const blocking = (result: {
    findings: Array<{ severity: string; code: string }>;
  }) =>
    result.findings.filter((f) => f.severity === 'blocking').map((f) => f.code);

  it("reads the World's published animals into the session", async () => {
    const { session, catalog } = await setup();
    expect(catalog.load).toHaveBeenCalledWith({ worldId: 'world-animals' });
    expect(session.qassaAtharWorld?.map((a) => a.id)).toEqual(['lion']);
  });

  it('passes a new, sourced animal, with no match-question rule applied to its name', async () => {
    const { screen } = await setup();
    const result = screen(authored());
    expect(blocking(result)).toEqual([]);
    expect(result.passed).toBe(true);
  });

  it('blocks a bad payload', async () => {
    const { screen } = await setup();
    expect(blocking(screen(authored({ values: { class: 'cat' } })))).toContain(
      'QASSA_ATHAR_PAYLOAD_INVALID',
    );
  });

  it('blocks an animal already published under one of its names', async () => {
    const { screen } = await setup();
    expect(
      blocking(
        screen(
          authored({
            nameAr: 'السبع',
            animalId: 'african-lion',
            aliasesAr: [],
          }),
        ),
      ),
    ).toContain('QASSA_ATHAR_ALREADY_IN_WORLD');
  });

  it('blocks a twin of a published animal', async () => {
    const { screen } = await setup();
    expect(
      blocking(
        screen(
          authored({
            nameAr: 'اللبؤة',
            animalId: 'lioness',
            aliasesAr: [],
            values: { ...lion.values },
          }),
        ),
      ),
    ).toContain('QASSA_ATHAR_TWIN');
  });

  it('blocks the second of two same animals in one batch, not the first', async () => {
    const { screen } = await setup();
    expect(blocking(screen(authored()))).toEqual([]);
    expect(blocking(screen(authored()))).toContain(
      'QASSA_ATHAR_DUPLICATE_IN_BATCH',
    );
  });

  describe('an animal that already waits in the inbox', () => {
    const meet = async (
      record: Record<string, unknown>,
      options: Record<string, unknown>,
    ) => {
      const { service, session } = await setup();
      const [candidate] = parse([authored()]);
      session.historicalRecords.push({
        id: 'other',
        scopeKey: 'wild',
        draft: candidate.draft,
        ...record,
      } as never);
      return service.screen(candidate.draft, candidate.authoring as never, {
        mechanicKey: 'qassa-athar',
        scopeKey: 'wild',
        worldKey: 'animals',
        session,
        ...options,
      });
    };
    const waiting = { sourceType: 'SETTLED_CANDIDATE' };

    it('is not written a second time', async () => {
      const result = await meet(waiting, { beingWritten: true });
      expect(blocking(result)).toContain('QASSA_ATHAR_ALREADY_IN_WORLD');
    });

    it('only warns when the owner decides, so two never block each other', async () => {
      const result = await meet(waiting, { candidateId: 'mine' });
      expect(blocking(result)).toEqual([]);
      expect(result.findings.map((f) => f.code)).toContain(
        'REPEAT_OF_UNAPPROVED_CANDIDATE',
      );
    });

    it('blocks once one of the two was accepted', async () => {
      const result = await meet(
        { sourceType: 'APPROVED_CANDIDATE' },
        { candidateId: 'mine' },
      );
      expect(blocking(result)).toContain('QASSA_ATHAR_ALREADY_IN_WORLD');
    });

    it('never meets its own stored row', async () => {
      const result = await meet(
        { id: 'mine', sourceType: 'APPROVED_CANDIDATE' },
        { candidateId: 'mine' },
      );
      expect(blocking(result)).toEqual([]);
      expect(result.findings.map((f) => f.code)).not.toContain(
        'REPEAT_OF_UNAPPROVED_CANDIDATE',
      );
    });
  });

  it("warns when the World's animals could not be read", async () => {
    const service = new DeterministicScreenService({
      get: () => undefined,
    } as unknown as ConfigService);
    service.beginBatch(undefined, undefined, { scopeKey: 'wild' });
    const [candidate] = parse([authored()]);
    const result = service.screen(
      candidate.draft,
      candidate.authoring as never,
      {
        mechanicKey: 'qassa-athar',
        scopeKey: 'wild',
      },
    );
    expect(result.passed).toBe(true);
    expect(result.findings.map((f) => f.code)).toContain(
      'QASSA_ATHAR_WORLD_NOT_CHECKED',
    );
  });
});
