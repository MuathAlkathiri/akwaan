import type { ConfigService } from '@nestjs/config';
import { BOMB_CLIP_FAMILY_KEYS } from '../domain/bomb-clip';
import type { CandidateMediaSlot } from '../domain/candidate-media-plan';
import {
  canAuthorFamilyEvidence,
  resolveMediaRequirements,
} from '../domain/media-requirements';
import { BombClipQuestionService } from './bomb-clip-question.service';
import { CandidateGeneratorService } from './candidate-generator.service';
import { CandidateMediaEnrichmentService } from './candidate-media-enrichment.service';
import { DeterministicScreenService } from './deterministic-screen.service';
import { GenerationPlannerService } from './generation-planner.service';

/**
 * القنبلة's three-second clips (owner, 2026-12-27), from the live «من أول
 * نغمة» question to the stored clip. No model call and no network is real.
 */
const CLIP = '/uploads/world-content/content-items/engine-source.mp3';
const item = (over: Record<string, unknown> = {}) => ({
  _id: 'song-1',
  prompt: { ar: 'وش اسم الأغنية؟' },
  media: { type: 'audio', assets: [{ url: CLIP }] },
  answerPayload: { acceptedAnswers: ['الأماكن', 'Al Amaken'] },
  mechanicPayload: { variant: 'first-note' },
  metadata: { entityId: 'itunes:track:42' },
  ...over,
});
const theme = item({
  _id: 'theme-1',
  prompt: { ar: 'وش الكرتون؟' },
  answerPayload: { acceptedAnswers: ['سلام دانك', 'Slam Dunk'] },
  metadata: { entityId: 'first-note:theme:spacetoon:slam-dunk' },
});
const line = {
  key: 'slam-dunk-mustaheel',
  brief: 'نص البطاقة (cardText) حرفيًا: «فليس هنالك ____». والجواب «مستحيل».',
  cardText: 'فليس هنالك ____',
  subject: ['سلام دانك', 'شارة سبيستون'],
  accepted: ['مستحيل'],
  readings: [
    { source: 'a.com', url: 'https://a.com/1', quote: 'فليس هنالك مستحيل' },
    { source: 'b.com', url: 'https://b.com/1', quote: 'فليس هنالك مستحيل' },
  ],
};

const found = (rows: unknown[]) => {
  const query = {
    limit: () => query,
    lean: () => query,
    exec: async () => rows,
  };
  return query;
};
const serviceWith = (items: unknown[]) => {
  const find = jest.fn<ReturnType<typeof found>, [Record<string, unknown>]>(
    () => found(items),
  );
  const service = new BombClipQuestionService(
    { find } as never,
    {
      find: () => found([{ _id: 'w', slug: 'music', name: 'الموسيقى' }]),
    } as never,
    {
      find: () => found([{ _id: 's', slug: 'spacetoon', name: 'سبيستون' }]),
    } as never,
  );
  return { service, find };
};
const plan = (
  items: unknown[],
  familyKeys: (typeof BOMB_CLIP_FAMILY_KEYS)[number][],
  usedEntityIds: string[] = [],
) =>
  serviceWith(items).service.planBatch({
    jobId: 'job',
    worldKey: 'music',
    scopeKey: 'spacetoon',
    slots: familyKeys.map((familyKey, ordinal) => ({ ordinal, familyKey })),
    lines: [line],
    usedEntityIds,
  });

describe('BombClipQuestionService', () => {
  it('reads only live questions of «من أول نغمة» with their sound', async () => {
    const { service, find } = serviceWith([item()]);
    await service.planBatch({
      jobId: 'job',
      worldKey: 'music',
      scopeKey: 'spacetoon',
      slots: [{ ordinal: 0, familyKey: 'song-clip' }],
    });
    expect(find).toHaveBeenCalledWith({
      scopeId: 's',
      status: 'ready',
      'mechanicPayload.variant': 'first-note',
      'media.type': 'audio',
    });
  });

  it('asks a song by its name and a cartoon by its own, never crossed', async () => {
    const { plans } = await plan([item(), theme], ['song-clip', 'theme-clip']);
    expect(plans.get(0)!.source.contentItemId).toBe('song-1');
    expect(plans.get(1)!.source.contentItemId).toBe('theme-1');
    const { service } = serviceWith([]);
    expect(service.build(plans.get(0)!).draft).toEqual({
      prompt: { ar: 'وش اسم الأغنية؟' },
      answerPayload: {
        mode: 'match',
        acceptedAnswers: ['الأماكن', 'Al Amaken'],
      },
      // Kept out of a match that asks the song in «من أول نغمة».
      mechanicPayload: { drawTags: ['song:42'] },
      metadata: { entityId: 'bomb-clip:recognise:itunes:track:42' },
    });
    expect(service.build(plans.get(1)!).draft.prompt).toEqual({
      ar: 'الشارة من أي كرتون؟',
    });
  });

  it('«كمّل الشارة» takes a sourced line of a theme that has a live clip', async () => {
    const { plans } = await plan([theme], ['theme-last-word']);
    const built = serviceWith([]).service.build(plans.get(0)!);
    expect(built.draft).toMatchObject({
      prompt: { ar: 'كمّل الشارة' },
      answerPayload: { acceptedAnswers: ['مستحيل'] },
    });
    expect(built.authoring.audioIntent).toMatchObject({
      avoidSungTitles: ['مستحيل'],
      storedClip: { url: CLIP, mode: 'before-word', line: 'فليس هنالك ____' },
    });
    expect((await plan([item()], ['theme-last-word'])).unplanned).toEqual([0]);
  });

  it('never asks one source twice', async () => {
    expect(
      (await plan([item()], ['song-clip', 'song-clip'])).unplanned,
    ).toEqual([1]);
    expect(
      (
        await plan(
          [item()],
          ['song-clip'],
          ['bomb-clip:recognise:itunes:track:42'],
        )
      ).unplanned,
    ).toEqual([0]);
  });
});

describe('a batch of sound questions', () => {
  const generateWith = async (items: unknown[], familyKey = 'theme-clip') => {
    const updateOne = jest.fn<unknown, [unknown, unknown]>(() => ({
      exec: async () => ({ matchedCount: 1 }),
    }));
    const generateText = jest.fn();
    const reserve = jest.fn();
    const generator = new CandidateGeneratorService(
      { updateOne } as never,
      { holdsLease: async () => true } as never,
      { reserve, settle: jest.fn() } as never,
      { get: () => undefined } as unknown as ConfigService,
      { generateText } as never,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,

      serviceWith(items).service,
    );
    const saved = await generator.generate({
      jobId: '6b1ee54083296ae0accb549',
      leaseEpoch: 1,
      attempt: 1,
      count: 1,
      context: {
        worldKey: 'music',
        scopeKey: 'spacetoon',
        mechanicKey: 'bomb',
        contextHash: 'c'.repeat(64),
        sources: [],
        canonicalFamilies: { families: [] },
      } as never,
      generationPlan: {
        ...new GenerationPlannerService().plan({
          worldKey: 'music',
          scopeKey: 'spacetoon',
          mechanicKey: 'bomb',
          count: 1,
        }),
        slots: [
          {
            slotIndex: 0,
            familyKey,
            evidenceType: 'audio',
            familyModality: 'audio',
            variantKey: 'cartoon',
            variantPrompt: 'الشارة من أي كرتون؟',
            mode: 'exploitation',
            difficulty: 'medium',
          },
        ],
      } as never,
    });
    return { saved, updateOne, generateText, reserve };
  };

  it('asks no model and spends nothing', async () => {
    const { saved, generateText, reserve } = await generateWith([theme]);
    expect(saved[0].draft).toMatchObject({
      prompt: { ar: 'الشارة من أي كرتون؟' },
      answerPayload: { acceptedAnswers: ['سلام دانك', 'Slam Dunk'] },
    });
    expect(generateText).not.toHaveBeenCalled();
    expect(reserve).not.toHaveBeenCalled();
  });

  it('keeps the song it plays, so a match never asks that song twice', async () => {
    const { saved } = await generateWith([item()], 'song-clip');
    expect(saved[0].draft.mechanicPayload).toMatchObject({
      drawTags: ['song:42'],
    });
  });

  it('is refused by name when the Scope has no live clip', async () => {
    await expect(generateWith([])).rejects.toThrow(/من أول نغمة/);
  });
});

describe('what a sound question needs', () => {
  it('is one clip and no picture', () => {
    expect(canAuthorFamilyEvidence('audio', 'bomb')).toBe(true);
    expect(canAuthorFamilyEvidence('audio', 'read-your-opponent')).toBe(false);
    const slots = (familyModality: string) =>
      resolveMediaRequirements({
        mechanicKey: 'bomb',
        scopeKey: 'spacetoon',
        familyModality,
      }).map(({ slotKey, mediaType, required }) => [
        slotKey,
        mediaType,
        required,
      ]);
    expect(slots('audio')).toEqual([['item-audio', 'audio', true]]);
    expect(slots('image')).toEqual([['item-image', 'image', true]]);
  });

  it('is refused by the screen when it names no approved clip', async () => {
    const { plans } = await plan([theme], ['theme-clip']);
    const built = serviceWith([]).service.build(plans.get(0)!);
    const assignedSlot = {
      familyKey: 'theme-clip',
      evidenceType: 'audio',
      variantPrompt: 'الشارة من أي كرتون؟',
    };
    const codes = (authoring: Record<string, unknown>) =>
      new DeterministicScreenService({
        get: () => undefined,
      } as unknown as ConfigService)
        .screen(
          built.draft,
          { ...authoring, assignedSlot },
          { mechanicKey: 'bomb', scopeKey: 'spacetoon' },
        )
        .findings.map(({ code }) => code);
    expect(codes(built.authoring)).not.toContain('BOMB_CLIP_SOURCE_REQUIRED');
    expect(codes(built.authoring)).not.toContain('BOMB_IMAGE_SUBJECT_MISSING');
    expect(codes({ concept: 'x' })).toContain('BOMB_CLIP_SOURCE_REQUIRED');
  });
});

describe('cutting the three seconds', () => {
  const run = async (over: {
    located?: unknown;
    clear?: boolean | null;
    listener?: boolean;
    stored?: unknown;
  }) => {
    const trimmer = {
      isAvailable: () => true,
      toMp3: jest.fn(async (bytes: Buffer) => bytes),
      durationSeconds: jest.fn(async () => 15),
      cutMp3: jest.fn(async () => Buffer.from('three-seconds')),
    };
    const audioCheck = {
      isAvailable: () => over.listener ?? true,
      locateBombClip: jest.fn(
        async () =>
          over.located ?? { status: 'located', startSeconds: 4, seconds: 3 },
      ),
      bombClipIsClear: jest.fn(async () =>
        over.clear === undefined ? true : over.clear,
      ),
    };
    const ingestBytes = jest.fn(async () => ({
      status: 'resolved',
      asset: {
        url: '/uploads/clip.mp3',
        mimetype: 'audio/mpeg',
        sha256: 'c'.repeat(64),
      },
      provenance: { acquisition: 'upload', provider: 'admin-upload' },
      rights: { status: 'UNKNOWN', source: 'unrecorded' },
      storage: { objectKey: 'k', mirrored: true, reusedLocalFile: false },
    }));
    const readStoredBytes = jest.fn(async () =>
      over.stored === undefined
        ? { bytes: Buffer.from('source'), mimetype: 'audio/mpeg' }
        : over.stored,
    );
    const none = undefined as never;
    const enrichment = new CandidateMediaEnrichmentService(
      {
        discover: jest.fn(),
        isAvailable: () => false,
        hasFallback: () => false,
      } as never,
      { ingestRemote: jest.fn(), readStoredBytes } as never,
      none,
      none,
      none,
      none,
      audioCheck as never,
      { ingestBytes } as never,
      none,
      trimmer as never,
    );
    const { plans } = await plan([theme], ['theme-clip']);
    const { authoring } = serviceWith([]).service.build(plans.get(0)!);
    const slot: CandidateMediaSlot = {
      slotKey: 'item-audio',
      purpose: 'gameplay',
      required: true,
      status: 'planned',
    };
    const outcome = await enrichment.enrich({
      mechanicKey: 'bomb',
      scopeKey: 'spacetoon',
      authoring: { ...authoring, assignedSlot: { evidenceType: 'audio' } },
      mediaPlan: [slot],
      check: {
        jobId: 'job-1',
        candidateId: 'cand-1',
        question: 'الشارة من أي كرتون؟',
        acceptedAnswers: ['سلام دانك'],
      },
    } as never);
    const saved = (outcome.set.mediaPlan as CandidateMediaSlot[])?.[0];
    return {
      outcome,
      saved,
      trimmer,
      audioCheck,
      ingestBytes,
      readStoredBytes,
    };
  };

  it('cuts the window it heard, hears the cut again, and keeps it for review', async () => {
    const { outcome, saved, trimmer, audioCheck, readStoredBytes } = await run(
      {},
    );
    expect(readStoredBytes).toHaveBeenCalledWith(CLIP);
    expect(trimmer.cutMp3).toHaveBeenCalledWith(expect.any(Buffer), {
      startSeconds: 4,
      durationSeconds: 3,
    });
    expect(audioCheck.bombClipIsClear).toHaveBeenCalledWith(
      expect.objectContaining({
        audioBytes: Buffer.from('three-seconds'),
        answers: ['سلام دانك', 'Slam Dunk'],
      }),
    );
    expect(outcome.set['draft.media']).toEqual({
      type: 'audio',
      assets: [{ url: '/uploads/clip.mp3' }],
    });
    // A person still has to hear it: nothing here approves.
    expect(saved.review ?? null).toBeNull();
  });

  it.each([
    [
      'BOMB_CLIP_NOT_RECOGNISABLE',
      { located: { status: 'refused', reason: 'BOMB_CLIP_NOT_RECOGNISABLE' } },
    ],
    ['BOMB_CLIP_ANSWER_HEARD', { clear: false }],
    ['BOMB_CLIP_UNCHECKED', { clear: null }],
    ['BOMB_CLIP_UNCHECKED', { listener: false }],
    ['BOMB_CLIP_SOURCE_MISSING', { stored: null }],
  ])('attaches nothing: %s', async (reason, over) => {
    const { saved, ingestBytes } = await run(over);
    expect(ingestBytes).not.toHaveBeenCalled();
    expect(saved.asset).toBeUndefined();
    expect(saved.failureReason).toBe(reason);
  });
});
