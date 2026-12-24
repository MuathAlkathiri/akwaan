import { readFileSync } from 'fs';
import { resolve } from 'path';
import type { ConfigService } from '@nestjs/config';
import { CandidateGeneratorService } from './candidate-generator.service';
import { ResolvedAuthoringContext } from './authoring-context.service';
import { DeterministicScreenService } from './deterministic-screen.service';
import { GenerationPlannerService } from './generation-planner.service';
import { parseFamilyBlock } from '../domain/canonical-families';
import { evaluateFamilyCompliance } from '../domain/family-compliance.policy';
import {
  familyBankEntityId,
  verifyBankDirectCandidate,
} from '../domain/family-bank';
import {
  buildGenerationSpecification,
  type AutomaticBatch,
} from '../domain/generation-specification';
import * as pinnedClips from '../domain/voice-mimic-clips.data';
import {
  pinnedVoiceMimicEntityId,
  type PinnedVoiceMimicClip,
} from '../domain/voice-mimic-clips.data';

/**
 * Music «مين أقرب» (2026-12-14): a text batch whose every slot is a bank entry
 * that fixes the whole item — a position line between two songs, or a year
 * between two named reference songs — is written by the engine from the bank
 * with no model call (Bank-Direct). And a voice-mimic slot takes a pinned
 * clip a person chose and timed, never a song the model names from memory.
 *
 * The catalog block below goes through the real parser, the generator and the
 * screen as the orchestrator calls them. Its readings are test fixtures.
 */

const SCOPE = 'saudi-music';
const reading = (quote: string) => ({
  source: 'Test source',
  url: 'https://example.org/song',
  quote,
});
const READINGS = [
  reading('الأغنية اليسار نزلت أول'),
  reading('الأغنية اليمين نزلت آخر'),
  reading('الأغنية المطلوبة نزلت بينهما'),
];
const FIT = {
  'first-note': 'DO_NOT_FORCE',
  'read-your-opponent': 'DO_NOT_FORCE',
  bomb: 'DO_NOT_FORCE',
  closest: 'EXCELLENT',
};

const catalog = (readings = READINGS) => ({
  version: 1,
  scope: `music.${SCOPE}`,
  audioSource: 'song-preview',
  families: [
    {
      familyKey: 'era-timeline',
      name: 'وين تقع على الخط؟',
      description: 'موضع أغنية بين أغنيتين أيقونيتين، بدون أرقام.',
      playerSolve: 'ثبّت المرساتين وحط العلامة.',
      modality: 'text',
      evidenceType: 'none',
      closestSliderMode: 'between-anchors',
      scalability: 'HIGH',
      mechanicFit: FIT,
      answerModes: ['closest'],
      status: 'active',
      variants: [
        {
          key: 'between-songs',
          name: 'بين أغنيتين',
          brief: 'موضع أغنية بين أغنيتين',
          closestSliderMode: 'between-anchors',
        },
      ],
      capacity: 100,
      bank: [
        {
          key: 'song-a-on-the-line',
          variant: 'between-songs',
          brief: 'موضع «أغنية أ» بين «القديمة» و«الحديثة»',
          prompt: 'وين تقع «أغنية أ» بين «القديمة» و«الحديثة»؟',
          correctValue: 9,
          slider: {
            mode: 'between-anchors',
            min: 0,
            max: 40,
            step: 1,
            leftAnchor: 'القديمة',
            rightAnchor: 'الحديثة',
          },
          readings,
        },
        {
          key: 'song-b-on-the-line',
          variant: 'between-songs',
          brief: 'موضع «أغنية ب» بين «القديمة» و«الحديثة»',
          prompt: 'وين تقع «أغنية ب» بين «القديمة» و«الحديثة»؟',
          correctValue: 31,
          slider: {
            mode: 'between-anchors',
            min: 0,
            max: 40,
            step: 1,
            leftAnchor: 'القديمة',
            rightAnchor: 'الحديثة',
          },
          readings,
        },
      ],
    },
    {
      familyKey: 'release-year',
      name: 'سنة نزول الأغنية',
      description: 'سنة نزول أغنية مشهورة بين مرجعين مسمّيين.',
      playerSolve: 'ثبّت الحقبة وضيّق.',
      modality: 'text',
      evidenceType: 'none',
      closestSliderMode: 'numeric-references',
      scalability: 'HIGH',
      mechanicFit: FIT,
      answerModes: ['closest'],
      status: 'active',
      variants: [
        {
          key: 'song-year',
          name: 'سنة الأغنية',
          brief: 'سنة نزول أغنية مشهورة',
          closestSliderMode: 'numeric-references',
        },
      ],
      capacity: 150,
      bank: [
        {
          key: 'song-c-year',
          variant: 'song-year',
          brief: 'سنة نزول «أغنية ج» بين «القديمة» و«الحديثة»',
          prompt: 'متى نزلت «أغنية ج»؟',
          correctValue: 2003,
          slider: {
            mode: 'numeric-references',
            min: 1981,
            max: 2019,
            step: 1,
            unit: 'سنة',
            leftAnchor: 'القديمة',
            rightAnchor: 'الحديثة',
          },
          readings,
        },
      ],
    },
    {
      familyKey: 'voice-mimic',
      name: 'تقليد الصوت',
      description: 'مقطع صوتي قصير يقلّده اللاعبون.',
      playerSolve: 'اسمع وقلّد.',
      modality: 'audio',
      evidenceType: 'audio',
      closestSliderMode: 'voice-mimic',
      scalability: 'HIGH',
      mechanicFit: FIT,
      answerModes: ['closest'],
      status: 'active',
      variants: [
        {
          key: 'vocal-signature',
          name: 'آهة',
          brief: 'آهة مميزة',
          closestSliderMode: 'voice-mimic',
        },
      ],
      capacity: 60,
    },
  ],
});

const familiesOf = (readings = READINGS) =>
  parseFamilyBlock(
    `\`\`\`akwaan-families\n${JSON.stringify(catalog(readings), null, 2)}\n\`\`\``,
    'KNOWLEDGE.md',
    { worldKey: 'music', scopeKey: SCOPE },
  );

const contextOf = (
  families: unknown[],
  target: { worldKey: string; scopeKey: string } = {
    worldKey: 'music',
    scopeKey: SCOPE,
  },
) =>
  ({
    mechanicKey: 'closest',
    worldKey: target.worldKey,
    scopeKey: target.scopeKey,
    global: 'G',
    mechanic: 'M',
    world: 'W',
    scope: 'S',
    knowledge: 'K',
    exemplars: '',
    historicalExemplars: '',
    exemplarDiagnostics: [],
    sources: {} as never,
    canonicalFamilies: { families, audioSource: 'song-preview' },
    contextHash: 'a'.repeat(64),
    effectiveRules: {
      version: 1,
      digest: 'b'.repeat(64),
      rules: [],
      resolved: [],
      conflicts: [],
      structuredSources: [],
    },
  }) as unknown as ResolvedAuthoringContext;

type SlotSpec = {
  familyKey: string;
  variantKey: string;
  closestSliderMode: string;
  evidenceType: string;
  familyModality: string;
};
const TIMELINE: SlotSpec = {
  familyKey: 'era-timeline',
  variantKey: 'between-songs',
  closestSliderMode: 'between-anchors',
  evidenceType: 'none',
  familyModality: 'text',
};
const YEAR: SlotSpec = {
  familyKey: 'release-year',
  variantKey: 'song-year',
  closestSliderMode: 'numeric-references',
  evidenceType: 'none',
  familyModality: 'text',
};
const VOICE: SlotSpec = {
  familyKey: 'voice-mimic',
  variantKey: 'vocal-signature',
  closestSliderMode: 'voice-mimic',
  evidenceType: 'audio',
  familyModality: 'audio',
};

/** What a model following the brief writes for a voice-mimic slot. */
const modelVoiceMimic = (slotIndex: number) => ({
  slotIndex,
  concept: 'آهة مشهورة',
  answerBasis: 'knowledge-anchored',
  playerReasoningStrategy: 'اسمع وقلّد',
  domainDescription: 'آهة',
  prompt: 'قلّد هالآهة المشهورة بنفس النبرة!',
  sliderMode: 'voice-mimic',
  min: 0,
  max: 100,
  step: 1,
  correctValue: 100,
  stepsFromMin: 100,
  unit: '%',
  displayFormat: 'number',
  leftAnchor: '',
  rightAnchor: '',
  colourTargetPart: '',
  voiceClipKind: 'sound-effect',
  voiceMaxRecordSeconds: 6,
  voiceCharacterOrSource: 'فنان',
  voiceReferenceTranscript: 'آه',
  audioSubject: 'Some Song - Some Artist',
  audioSubjectAr: 'أغنية - فنان',
  audioCue: 'the famous aah',
  audioSourceContext: 'official studio recording',
  factualClaims: ['الآهة من الأغنية'],
});

/** What a model following the brief writes for a position-line slot. */
const modelTimeline = (slotIndex: number) => ({
  ...modelVoiceMimic(slotIndex),
  concept: 'موضع «أغنية أ» بين «القديمة» و«الحديثة»',
  prompt: 'وين تقع «أغنية أ» بين «القديمة» و«الحديثة»؟',
  sliderMode: 'between-anchors',
  min: 0,
  max: 40,
  step: 1,
  correctValue: 9,
  stepsFromMin: 9,
  unit: '',
  leftAnchor: 'القديمة',
  rightAnchor: 'الحديثة',
  voiceClipKind: 'speech',
  voiceMaxRecordSeconds: 0,
  voiceCharacterOrSource: '',
  voiceReferenceTranscript: '',
  audioSubject: '',
  audioSubjectAr: '',
  audioCue: '',
  audioSourceContext: '',
  factualClaims: READINGS.map((r) => r.quote),
});

async function run(input: {
  slots: SlotSpec[];
  families?: unknown[];
  existingEntityIds?: string[];
  /** Absent: music / saudi-music. */
  target?: { worldKey: string; scopeKey: string };
  /** Given (null for a manual batch): the batch carries its specification. */
  automatic?: AutomaticBatch | null;
}) {
  const target = input.target ?? { worldKey: 'music', scopeKey: SCOPE };
  const families = input.families ?? familiesOf();
  const context = contextOf(families, target);
  const updateOne = jest.fn(() => ({
    exec: async () => ({ matchedCount: 1 }),
  }));
  const reserve = jest.fn(async () => ({ reservedMicros: 1000 }));
  const settle = jest.fn(async () => ({ actualMicros: 800 }));
  const generateText = jest.fn(async () => ({
    text: JSON.stringify({
      candidates: input.slots.map((slot, slotIndex) =>
        slot.closestSliderMode === 'between-anchors'
          ? modelTimeline(slotIndex)
          : modelVoiceMimic(slotIndex),
      ),
    }),
    usage: { promptTokens: 50, completionTokens: 100 },
  }));
  const config = { get: () => undefined } as unknown as ConfigService;
  const generator = new CandidateGeneratorService(
    { updateOne } as never,
    { holdsLease: async () => true } as never,
    { reserve, settle } as never,
    config,
    { generateText } as never,
  );
  const slots = input.slots.map((slot, slotIndex) => ({
    slotIndex,
    familyNameAr: 'ع',
    mode: 'exploitation',
    difficulty: 'medium',
    cognitiveTask: 't',
    creativeAngle: 'a',
    mechanicFit: 'EXCELLENT',
    selectionReason: 'r',
    ...slot,
  }));
  await generator.generate({
    jobId: '6b1ee54083296ae0accb547',
    leaseEpoch: 1,
    attempt: 1,
    context,
    count: slots.length,
    existingEntityIds: input.existingEntityIds,
    ...(input.automatic === undefined
      ? {}
      : {
          generationSpec: buildGenerationSpecification({
            config,
            context,
            targetCount: slots.length,
            automatic: input.automatic,
          }),
        }),
    generationPlan: {
      ...new GenerationPlannerService().plan({
        worldKey: target.worldKey,
        scopeKey: target.scopeKey,
        mechanicKey: 'closest',
        count: slots.length,
      }),
      slots,
    } as never,
  } as never);
  const stored = (
    updateOne.mock.calls as unknown as Array<
      [
        unknown,
        {
          $set?: Record<string, unknown>;
          $setOnInsert?: Record<string, unknown>;
        },
      ]
    >
  ).map(([, update]) => ({
    ...(update.$setOnInsert ?? {}),
    ...(update.$set ?? {}),
  })) as Array<{
    draft: Record<string, any>;
    authoring: Record<string, any>;
    factualClaims: string[];
  }>;
  const screen = new DeterministicScreenService(config);
  screen.beginBatch();
  const blockers = stored.map((row, index) =>
    screen
      .screen(
        row.draft,
        {
          ...row.authoring,
          familyCompliance: evaluateFamilyCompliance({
            assignedFamilyKey: row.authoring.assignedSlot.familyKey,
            draft: row.draft,
            authoring: row.authoring,
          }),
        },
        {
          candidateId: `c${index}`,
          scopeKey: target.scopeKey,
          worldKey: target.worldKey,
          mechanicKey: 'closest',
        },
      )
      .findings.filter((finding) => finding.severity === 'blocking')
      .map((finding) => finding.code),
  );
  return { stored, blockers, generateText, reserve, settle, families };
}

describe('«مين أقرب» Bank-Direct: a position line and a year between references', () => {
  afterEach(() => jest.restoreAllMocks());

  it('writes every slot from its bank entry with 0 LLM calls and 0 budget reservations', async () => {
    const { stored, blockers, generateText, reserve, settle, families } =
      await run({ slots: [TIMELINE, TIMELINE, YEAR] });
    expect(generateText).not.toHaveBeenCalled();
    expect(reserve).not.toHaveBeenCalled();
    expect(settle).not.toHaveBeenCalled();
    expect(stored).toHaveLength(3);
    expect(blockers).toEqual([[], [], []]);
    for (const row of stored) {
      expect(row.authoring.bankDirect).toBe(true);
      // The sources' own words are the claims, and the fact check takes them
      // as they are (three readings: each end and the target).
      expect(row.factualClaims).toHaveLength(3);
      expect(
        verifyBankDirectCandidate({
          authoring: row.authoring,
          factualClaims: row.factualClaims,
          families: families as never,
        })?.state,
      ).toBe('SUPPORTED');
    }

    const lines = stored.filter(
      (row) => row.authoring.assignedSlot.familyKey === 'era-timeline',
    );
    expect(
      lines.map((row) => row.draft.answerPayload.correctValue).sort(),
    ).toEqual([31, 9]);
    for (const row of lines) {
      // A bare line: two labelled ends, no number and no unit.
      expect(row.draft.mechanicPayload.closestSlider).toEqual({
        mode: 'between-anchors',
        min: 0,
        max: 40,
        step: 1,
        leftAnchor: 'القديمة',
        rightAnchor: 'الحديثة',
      });
      expect(row.draft.prompt.ar).toMatch(/^وين تقع «أغنية [أب]»/);
    }

    const year = stored.find(
      (row) => row.authoring.assignedSlot.familyKey === 'release-year',
    )!;
    expect(year.draft.prompt).toEqual({ ar: 'متى نزلت «أغنية ج»؟' });
    expect(year.draft.answerPayload).toEqual({
      mode: 'closest',
      correctValue: 2003,
    });
    // A reference slider is a numeric line whose ends are named.
    expect(year.draft.mechanicPayload.closestSlider).toEqual({
      mode: 'numeric-range',
      min: 1981,
      max: 2019,
      step: 1,
      unit: 'سنة',
      leftAnchor: 'القديمة',
      rightAnchor: 'الحديثة',
    });
  }, 60000);

  it('repeats a used-up bank for a person, and never by itself', async () => {
    const batch = {
      slots: [TIMELINE, TIMELINE],
      existingEntityIds: ['song-a-on-the-line', 'song-b-on-the-line'].map(
        (key) => familyBankEntityId('era-timeline', key),
      ),
    };
    const { stored, generateText } = await run({ ...batch, automatic: null });
    expect(stored).toHaveLength(2);
    expect(generateText).not.toHaveBeenCalled();
    await expect(
      run({ ...batch, automatic: { leaveOutFamilyKeys: [] } }),
    ).rejects.toMatchObject({ code: 'FAMILY_BANK_EXHAUSTED' });
  });

  it('keeps a batch on the model when an entry lacks the readings an anchored slider needs', async () => {
    const { stored, generateText, reserve } = await run({
      slots: [TIMELINE],
      families: familiesOf(READINGS.slice(0, 2)),
    });
    expect(generateText).toHaveBeenCalledTimes(1);
    expect(reserve).toHaveBeenCalledTimes(1);
    expect(stored).toHaveLength(1);
    expect(stored[0].authoring.bankDirect).toBeUndefined();
    // The bank still fixes the line over what the model wrote.
    expect(stored[0].draft.mechanicPayload.closestSlider.mode).toBe(
      'between-anchors',
    );
  }, 60000);
});

describe('«تقليد الصوت» from the pinned registry', () => {
  const clip = (key: string): PinnedVoiceMimicClip => ({
    key,
    scopeKey: SCOPE,
    promptAr: `قلّد ${key} بنفس النبرة!`,
    characterOrSource: `فنان ${key}`,
    clipKind: 'sound-effect',
    referenceTranscript: 'آآآه',
    maxRecordSeconds: 6,
    source:
      key === 'clip-c'
        ? { itunesTrackId: 841088461 }
        : { youtubeVideoId: 'AAAAAAAAAAA' },
    startSeconds: 12.5,
    durationSeconds: 3,
  });
  const CLIPS = ['clip-a', 'clip-b', 'clip-c'].map(clip);

  beforeEach(() => {
    jest
      .spyOn(pinnedClips, 'pinnedVoiceMimicClipsForScope')
      .mockImplementation((scopeKey: string) =>
        scopeKey === SCOPE ? CLIPS : [],
      );
  });
  afterEach(() => jest.restoreAllMocks());

  it('writes every voice-mimic slot from a pinned clip with 0 LLM calls', async () => {
    const { stored, blockers, generateText, reserve, families } = await run({
      slots: [VOICE, VOICE],
    });
    expect(generateText).not.toHaveBeenCalled();
    expect(reserve).not.toHaveBeenCalled();
    expect(stored).toHaveLength(2);
    expect(blockers).toEqual([[], []]);
    const keys = stored.map((row) => row.authoring.pinnedVoiceMimicClip);
    expect(new Set(keys).size).toBe(2);
    for (const row of stored) {
      const pinned = CLIPS.find(
        (c) => c.key === row.authoring.pinnedVoiceMimicClip,
      )!;
      expect(row.authoring.bankDirect).toBe(true);
      expect(row.draft.prompt).toEqual({ ar: pinned.promptAr });
      expect(row.draft.metadata.entityId).toBe(
        pinnedVoiceMimicEntityId(pinned.key),
      );
      expect(row.draft.mechanicPayload.closestSlider).toEqual({
        mode: 'voice-mimic',
        min: 0,
        max: 100,
        step: 1,
        unit: '%',
        clipKind: 'sound-effect',
        maxRecordSeconds: 6,
        characterOrSource: pinned.characterOrSource,
        referenceTranscript: 'آآآه',
      });
      // The source and the window enrichment cuts, nothing to search for.
      expect(row.authoring.audioIntent.pinnedClip).toEqual({
        key: pinned.key,
        ...pinned.source,
        startSeconds: 12.5,
        durationSeconds: 3,
      });
      expect(
        verifyBankDirectCandidate({
          authoring: row.authoring,
          factualClaims: row.factualClaims,
          families: families as never,
        })?.state,
      ).toBe('SUPPORTED');
    }
  }, 60000);

  it('never repeats a clip the library holds, and leaves a slot with no clip left to the model', async () => {
    const { stored, generateText, reserve } = await run({
      slots: [VOICE, VOICE, VOICE],
      existingEntityIds: [pinnedVoiceMimicEntityId('clip-a')],
    });
    // Two unused clips for three slots: the model writes the third.
    expect(generateText).toHaveBeenCalledTimes(1);
    expect(reserve).toHaveBeenCalledTimes(1);
    const pinned = stored
      .map((row) => row.authoring.pinnedVoiceMimicClip)
      .filter(Boolean)
      .sort();
    expect(pinned).toEqual(['clip-b', 'clip-c']);
    const modelRow = stored.find((row) => !row.authoring.pinnedVoiceMimicClip)!;
    expect(modelRow.authoring.bankDirect).toBeUndefined();
    expect(modelRow.authoring.audioIntent.pinnedClip).toBeUndefined();
  }, 60000);

  it('changes nothing for a Scope with no pinned clips', async () => {
    jest
      .spyOn(pinnedClips, 'pinnedVoiceMimicClipsForScope')
      .mockReturnValue([]);
    const { stored, generateText } = await run({ slots: [VOICE] });
    expect(generateText).toHaveBeenCalledTimes(1);
    expect(stored[0].authoring.pinnedVoiceMimicClip).toBeUndefined();
  }, 60000);
});

/**
 * The Music Scopes' own «وين تقع على الخط؟» banks (2026-12-14), as the
 * catalogs carry them: every entry is written by the engine with no model
 * call and passes the screen with no blocker.
 */
describe('the Music era-timeline banks, end to end', () => {
  const SCOPES = [
    'saudi-music',
    'gulf-music',
    'egyptian-music',
    'levantine-music',
    'iraqi-music',
    'maghreb-music',
    'sheilat',
    'zaman-al-tayyibin',
    'international-music',
    'spacetoon',
  ];

  it.each(SCOPES)(
    'writes every entry of %s with 0 LLM calls and 0 blockers',
    async (scope) => {
      const families = parseFamilyBlock(
        readFileSync(
          resolve(
            __dirname,
            `../../../../../ai/.opencode/skills/worlds/music/scopes/${scope}/KNOWLEDGE.md`,
          ),
          'utf8',
        ),
        'KNOWLEDGE.md',
        { worldKey: 'music', scopeKey: scope },
      ) as unknown as Array<{
        familyKey: string;
        bank?: Array<{ key: string; prompt: string; correctValue: number }>;
      }>;
      const bank = families.find(
        (family) => family.familyKey === 'era-timeline',
      )!.bank!;
      expect(bank.length).toBeGreaterThanOrEqual(3);
      const { stored, blockers, generateText, reserve } = await run({
        slots: bank.map(() => TIMELINE),
        families,
      });
      expect(generateText).not.toHaveBeenCalled();
      expect(reserve).not.toHaveBeenCalled();
      expect(stored).toHaveLength(bank.length);
      expect(blockers).toEqual(bank.map(() => []));
      // Each slot drew a different entry, and nothing on the line is a year.
      expect(
        new Set(stored.map((row) => row.authoring.familyBankEntry)).size,
      ).toBe(bank.length);
      for (const row of stored) {
        expect(row.authoring.bankDirect).toBe(true);
        expect(row.draft.mechanicPayload.closestSlider.unit).toBeUndefined();
        expect(row.draft.prompt.ar).not.toContain(
          String(row.draft.answerPayload.correctValue),
        );
      }
    },
    60000,
  );
});

/** The owner's real pinned clips (2026-12-14), not a mocked list. */
describe('the owner’s pinned «تقليد الصوت» clips, end to end', () => {
  it('fills a saudi-music voice-mimic batch from its four clips with 0 LLM calls and 0 blockers', async () => {
    const own = pinnedClips.pinnedVoiceMimicClipsForScope(SCOPE);
    expect(own).toHaveLength(4);
    const { stored, blockers, generateText, reserve } = await run({
      slots: own.map(() => VOICE),
    });
    expect(generateText).not.toHaveBeenCalled();
    expect(reserve).not.toHaveBeenCalled();
    expect(blockers).toEqual(own.map(() => []));
    expect(
      stored.map((row) => row.authoring.pinnedVoiceMimicClip).sort(),
    ).toEqual(own.map((clip) => clip.key).sort());
    for (const row of stored) {
      const clip = own.find(
        (c) => c.key === row.authoring.pinnedVoiceMimicClip,
      )!;
      // The window is the owner's, to the half second.
      expect(row.authoring.audioIntent.pinnedClip).toEqual({
        key: clip.key,
        youtubeVideoId: clip.source.youtubeVideoId,
        startSeconds: clip.startSeconds,
        durationSeconds: clip.durationSeconds,
      });
      expect(row.draft.prompt).toEqual({ ar: clip.promptAr });
    }
  }, 60000);
});

/**
 * A slot whose template has no entry left draws one of another template of
 * its family (2026-12-14), and is written in that template: its slider, its
 * question and the assigned slot the screen reads.
 */
describe('a slot moved to the template of the entry it drew', () => {
  it('is re-templated, written with 0 LLM calls, and passes the screen', async () => {
    const twoTemplates = JSON.parse(JSON.stringify(catalog()));
    const line = twoTemplates.families.find(
      (f: { familyKey: string }) => f.familyKey === 'era-timeline',
    );
    line.variants.push({
      key: 'artist-career',
      name: 'في مسيرة الفنان',
      brief: 'موضع أغنية في مسيرة فنان',
      closestSliderMode: 'between-anchors',
    });
    line.bank[1].variant = 'artist-career';
    const families = parseFamilyBlock(
      `\`\`\`akwaan-families\n${JSON.stringify(twoTemplates, null, 2)}\n\`\`\``,
      'KNOWLEDGE.md',
      { worldKey: 'music', scopeKey: SCOPE },
    );
    // Both slots ask for «بين أغنيتين», which holds one entry.
    const { stored, blockers, generateText } = await run({
      slots: [TIMELINE, TIMELINE],
      families,
    });
    expect(generateText).not.toHaveBeenCalled();
    expect(blockers).toEqual([[], []]);
    const byEntry = Object.fromEntries(
      stored.map((row) => [
        row.authoring.familyBankEntry,
        row.authoring.assignedSlot.variantKey,
      ]),
    );
    expect(byEntry).toEqual({
      'song-a-on-the-line': 'between-songs',
      'song-b-on-the-line': 'artist-career',
    });
  }, 60000);
});

/**
 * The Movies Scopes' «وين يقع على الخط؟» banks (2026-12-14), as the catalogs
 * carry them: every entry written by the engine with no model call, passing
 * the screen with no blocker, in its own Scope.
 */
describe('the Movies movie-timeline banks, end to end', () => {
  const MOVIE_TIMELINE: SlotSpec = {
    familyKey: 'movie-timeline',
    variantKey: 'between-movies',
    closestSliderMode: 'between-anchors',
    evidenceType: 'none',
    familyModality: 'text',
  };

  it.each(['superheroes', 'fantasy', 'disney-pixar', 'movies-mix'])(
    'writes every entry of %s with 0 LLM calls and 0 blockers',
    async (scope) => {
      const families = parseFamilyBlock(
        readFileSync(
          resolve(
            __dirname,
            `../../../../../ai/.opencode/skills/worlds/movies/scopes/${scope}/KNOWLEDGE.md`,
          ),
          'utf8',
        ),
        'KNOWLEDGE.md',
        { worldKey: 'movies', scopeKey: scope },
      ) as unknown as Array<{
        familyKey: string;
        bank?: Array<{ key: string }>;
      }>;
      const bank = families.find(
        (family) => family.familyKey === 'movie-timeline',
      )!.bank!;
      expect(bank.length).toBeGreaterThanOrEqual(5);
      const { stored, blockers, generateText, reserve } = await run({
        slots: bank.map(() => MOVIE_TIMELINE),
        families,
        target: { worldKey: 'movies', scopeKey: scope },
      });
      expect(generateText).not.toHaveBeenCalled();
      expect(reserve).not.toHaveBeenCalled();
      expect(stored).toHaveLength(bank.length);
      expect(blockers).toEqual(bank.map(() => []));
      expect(
        new Set(stored.map((row) => row.authoring.familyBankEntry)).size,
      ).toBe(bank.length);
      for (const row of stored) {
        expect(row.authoring.bankDirect).toBe(true);
        expect(row.draft.mechanicPayload.closestSlider.mode).toBe(
          'between-anchors',
        );
        expect(row.draft.prompt.ar).not.toContain(
          String(row.draft.answerPayload.correctValue),
        );
      }
    },
    60000,
  );
});

/**
 * The Movies number banks (prod, 2026-12-22): 80 of 85 were refused with
 * FAMILY_BANK_OFF_SUBJECT because the entry's own English brief, which rarely
 * names the film, was read as a model's note about something else.
 */
describe('the Movies number banks, end to end', () => {
  it.each([
    ['disney-pixar', 'dp-numbers', 23],
    ['fantasy', 'fan-numbers', 22],
    ['movies-mix', 'mix-numbers', 19],
    ['superheroes', 'hero-numbers', 21],
  ])(
    'writes every entry of %s/%s (%i) with 0 LLM calls and 0 blockers',
    async (scope, familyKey, count) => {
      const families = parseFamilyBlock(
        readFileSync(
          resolve(
            __dirname,
            `../../../../../ai/.opencode/skills/worlds/movies/scopes/${scope}/KNOWLEDGE.md`,
          ),
          'utf8',
        ),
        'KNOWLEDGE.md',
        { worldKey: 'movies', scopeKey: scope },
      ) as unknown as Array<{
        familyKey: string;
        bank?: Array<{ key: string; variant: string; brief: string }>;
      }>;
      const source = JSON.parse(
        readFileSync(
          resolve(
            __dirname,
            `../../../../../content-sources/movies/${scope}/${familyKey}.json`,
          ),
          'utf8',
        ),
      ) as { rows: Array<{ key: string; prompt: string; value: number }> };
      const bank = families.find((f) => f.familyKey === familyKey)!.bank!;
      expect(source.rows).toHaveLength(count);
      const { stored, blockers, generateText } = await run({
        slots: bank.map((entry) => ({
          familyKey,
          variantKey: entry.variant,
          closestSliderMode: 'numeric-range',
          evidenceType: 'none',
          familyModality: 'text',
        })),
        families,
        target: { worldKey: 'movies', scopeKey: scope },
      });
      expect(generateText).not.toHaveBeenCalled();
      const byKey = <T extends { key: string }>(rows: T[]) =>
        rows.sort((a, b) => a.key.localeCompare(b.key));
      // Every row of the dataset, its question and number word for word.
      expect(
        byKey(
          stored.map((row, index) => ({
            key: row.authoring.familyBankEntry as string,
            prompt: row.draft.prompt.ar as string,
            value: row.draft.answerPayload.correctValue as number,
            subject: row.authoring.familyBankSubject as unknown,
            blockers: blockers[index],
          })),
        ),
      ).toEqual(
        byKey(
          source.rows.map(({ key, prompt, value }) => ({
            key,
            prompt,
            value,
            subject: { status: 'matched' },
            blockers: [],
          })),
        ),
      );
    },
    60000,
  );
});

/** The owner's pinned Movies clips (2026-12-14), from the real registry. */
describe('the owner’s pinned Movies «تقليد الصوت» clips, end to end', () => {
  const MOVIE_VOICE: SlotSpec = {
    familyKey: 'voice-mimic',
    variantKey: 'iconic-line',
    closestSliderMode: 'voice-mimic',
    evidenceType: 'audio',
    familyModality: 'audio',
  };

  it.each(['superheroes', 'movies-mix'])(
    'fills a %s voice-mimic batch from its pinned clips with 0 AI calls and 0 blockers',
    async (scope) => {
      const own = pinnedClips.pinnedVoiceMimicClipsForScope(scope);
      expect(own.length).toBeGreaterThanOrEqual(4);
      const families = parseFamilyBlock(
        readFileSync(
          resolve(
            __dirname,
            `../../../../../ai/.opencode/skills/worlds/movies/scopes/${scope}/KNOWLEDGE.md`,
          ),
          'utf8',
        ),
        'KNOWLEDGE.md',
        { worldKey: 'movies', scopeKey: scope },
      );
      const { stored, blockers, generateText, reserve } = await run({
        slots: own.map(() => MOVIE_VOICE),
        families,
        target: { worldKey: 'movies', scopeKey: scope },
      });
      expect(generateText).not.toHaveBeenCalled();
      expect(reserve).not.toHaveBeenCalled();
      expect(blockers).toEqual(own.map(() => []));
      expect(
        stored.map((row) => row.authoring.pinnedVoiceMimicClip).sort(),
      ).toEqual(own.map((clip) => clip.key).sort());
      for (const row of stored) {
        const clip = own.find(
          (c) => c.key === row.authoring.pinnedVoiceMimicClip,
        )!;
        expect(clip.scopeKey).toBe(scope);
        // The window is the owner's, exactly.
        expect(row.authoring.audioIntent.pinnedClip).toEqual({
          key: clip.key,
          youtubeVideoId: clip.source.youtubeVideoId,
          startSeconds: clip.startSeconds,
          durationSeconds: clip.durationSeconds,
        });
        expect(row.draft.prompt).toEqual({ ar: clip.promptAr });
        expect(row.draft.mechanicPayload.closestSlider).toMatchObject({
          mode: 'voice-mimic',
          maxRecordSeconds: clip.maxRecordSeconds,
          referenceTranscript: clip.referenceTranscript,
        });
      }
    },
    60000,
  );
});
