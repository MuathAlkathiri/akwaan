import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { ComposedVisualService } from './composed-visual.service';
import {
  FcCardQuestionService,
  readEnrichmentFile,
  readIconList,
} from './fc-card-question.service';
import { fcIdentityFit, fcQuestionDeck } from '../domain/fc-card-angles';

const DATASET = resolve(
  __dirname,
  '../../../../../docs/content/fc-cards/fc_cards.json',
);
const stored = (
  JSON.parse(readFileSync(DATASET, 'utf8')) as {
    cards: Array<Record<string, unknown>>;
  }
).cards.map((card) => ({
  ...card,
  layers: {
    frame: { url: '/uploads/frame.png' },
    face: { url: '/uploads/face.png' },
    flag: { url: '/uploads/flag.png' },
    league: { url: '/uploads/league.png' },
    club: { url: '/uploads/club.png' },
    playStyles: [{ url: '/uploads/ps.png' }],
  },
}));

function service(options: { missingFace?: boolean } = {}) {
  const model = {
    find: () => ({ lean: () => ({ exec: async () => stored }) }),
  };
  const composer = { compose: jest.fn(async () => Buffer.from('png')) };
  const storage = {
    readByUrl: jest.fn(async (url: string) =>
      options.missingFace && url.includes('face')
        ? null
        : { bytes: Buffer.from(url), mimetype: 'image/png' },
    ),
  };
  const ingestion = {
    ingestBytes: jest.fn(async () => ({
      status: 'resolved',
      asset: {
        url: '/uploads/card.png',
        mimetype: 'image/png',
        width: 570,
        height: 778,
        sha256: 'a',
      },
      provenance: { acquisition: 'generate' },
    })),
  };
  const composed = new ComposedVisualService(
    { toPng: async () => Buffer.from('png') } as never,
    ingestion as never,
  );
  return {
    fc: new FcCardQuestionService(
      model as never,
      composer as never,
      storage as never,
      composed,
    ),
    composer,
  };
}

const target = (mechanicKey: string) => ({ mechanicKey, scopeKey: 'fifa' });

describe('FcCardQuestionService', () => {
  it('plans only FC slots, only in fifa, and reports what it cannot plan', async () => {
    const { fc } = service();
    const out = await fc.planBatch({
      jobId: 'job',
      mechanicKey: 'read-your-opponent',
      scopeKey: 'fifa',
      slots: [
        { familyKey: 'card-secrets', variantKey: 'hidden-stars' },
        { familyKey: 'something-else' },
        { familyKey: 'card-secrets', variantKey: 'hidden-position' },
      ],
    });
    expect([...out.plans.keys()]).toEqual([0, 2]);
    expect(out.unplanned).toEqual([]);
    const elsewhere = await fc.planBatch({
      jobId: 'job',
      mechanicKey: 'read-your-opponent',
      scopeKey: 'gta',
      slots: [{ familyKey: 'card-secrets' }],
    });
    expect(elsewhere.plans.size).toBe(0);
    const bomb = await fc.planBatch({
      jobId: 'job',
      mechanicKey: 'bomb',
      scopeKey: 'fifa',
      slots: [{ familyKey: 'masked-player-card', variantKey: 'walkout' }],
    });
    expect(bomb.unplanned).toEqual([]);
    const walkout = bomb.plans.get(0)!;
    expect(walkout.card.rarity).toBe('gold-rare');
    const built = await fc.build({
      plan: walkout,
      raw: { prompt: 'مين هالنجم اللي طلع؟', acceptedAnswers: ['اسم'] },
      seed: 'job:0',
      target: target('bomb'),
    });
    // D-023: the bare fixed question, and no band on القنبلة.
    expect(built.draft.prompt).toEqual({ ar: 'مين هذا اللاعب؟' });
    expect(built.draft.mechanicPayload).toBeUndefined();
    expect(built.draft.answerPayload).toMatchObject({ mode: 'match' });
    const slot = (built.mediaPlan as Array<Record<string, unknown>>)[0];
    expect(slot.status).toBe('resolved');
  });

  it('only uses FC27 cards whose layers are stored', async () => {
    const { fc } = service();
    const deck = await fc.deck();
    expect(deck.length).toBe(fcQuestionDeck(stored).length);
    expect(deck.every((card) => card.edition === 'fc27')).toBe(true);
  });

  it('never keeps a prompt that tells what was taken off the card (WORDING.md)', async () => {
    const { fc } = service();
    const { plans } = await fc.planBatch({
      jobId: 'm',
      mechanicKey: 'marhala',
      scopeKey: 'fifa',
      slots: [{ familyKey: 'masked-player-card', difficulty: 'easy' }],
    });
    const plan = plans.get(0)!;
    for (const written of [
      'شالوا وجهه واسمه… عرفته؟ مين هو؟',
      'بطاقة بدون اسم ووجه، مين صاحبها؟',
      'هالبطاقة فيها PlayStyle+ واحد مخفي… وش هو؟',
    ]) {
      const built = await fc.build({
        plan,
        raw: { prompt: written, options: [] },
        seed: 'm:0',
        target: target('marhala'),
      });
      const prompt = (built.draft.prompt as { ar: string }).ar;
      expect(prompt).not.toBe(written);
      expect(prompt).not.toMatch(/شالو|انشال|مخفي|فاضي|بدون/);
      expect(
        (built.authoring.fcCard as { promptFallbackReason?: string })
          .promptFallbackReason,
      ).toBe('PROMPT_DESCRIBES_REMOVAL');
    }
  });

  it('builds a marhala item: the engine’s band and four options, the model’s words', async () => {
    const { fc, composer } = service();
    const { plans } = await fc.planBatch({
      jobId: 'm',
      mechanicKey: 'marhala',
      scopeKey: 'fifa',
      slots: [{ familyKey: 'masked-player-card', difficulty: 'easy' }],
    });
    const plan = plans.get(0)!;
    if (plan.answer.kind !== 'choice') throw new Error('choice (D-123)');
    const built = await fc.build({
      plan,
      raw: {
        prompt: 'أرقامه قدامك… مين هو؟',
        options: [{ id: 'x', label: 'Pelé' }],
        marhalaDifficulty: 'hard',
        difficultyJustification: 'known card, no twin',
      },
      seed: 'm:0',
      target: target('marhala'),
    });
    expect(built.draft.prompt).toEqual({ ar: 'أرقامه قدامك… مين هو؟' });
    expect(built.draft.mechanicPayload).toEqual({ marhalaDifficulty: 'easy' });
    expect(built.authoring.difficultyJustification).toBe('known card, no twin');
    const payload = built.draft.answerPayload as {
      mode: string;
      options: Array<{ id: string; label: { ar: string } }>;
      correctOptionId: string;
    };
    expect(payload.mode).toBe('multiple_choice');
    expect(payload.options.map((o) => o.id)).toEqual(['a', 'b', 'c', 'd']);
    expect(
      payload.options.find((o) => o.id === payload.correctOptionId)?.label.ar,
    ).toBe(plan.answer.correct);
    // An invented name is replaced from the engine's close names.
    expect(payload.options.map((o) => o.label.ar)).not.toContain('Pelé');
    expect(built.draft.answerPayload).not.toHaveProperty('acceptedAnswers');
    expect(composer.compose).toHaveBeenCalledWith(
      expect.objectContaining({ hide: plan.hide, scale: 2 }),
    );
    expect(built.draft.media).toMatchObject({ type: 'image' });
    expect(built.authoring.composedVisual).toMatchObject({
      familyKey: 'masked-player-card',
      cardId: plan.cardId,
    });
    expect((built.draft.metadata as { entityId: string }).entityId).toBe(
      `composed:fc:card-profile:${plan.cardId}`,
    );
  });

  it('builds a read-your-opponent item with four engine-checked options and its picture in the plan', async () => {
    const { fc } = service();
    const { plans } = await fc.planBatch({
      jobId: 'r',
      mechanicKey: 'read-your-opponent',
      scopeKey: 'fifa',
      slots: [{ familyKey: 'card-secrets', variantKey: 'hidden-position' }],
    });
    const plan = plans.get(0)!;
    const built = await fc.build({
      plan,
      raw: {
        prompt: 'وش المركز الأساسي لهالبطاقة؟',
        options: [{ id: 'x', label: 'GK' }],
        estimatedConfidence: { band: 'even', why: 'w' },
      },
      seed: 'r:0',
      target: target('read-your-opponent'),
    });
    const payload = built.draft.answerPayload as {
      options: Array<{ id: string; label: { ar: string } }>;
      correctOptionId: string;
    };
    expect(payload.options).toHaveLength(4);
    expect(
      payload.options.find((o) => o.id === payload.correctOptionId)?.label.ar,
    ).toBe(plan.card.position);
    for (const alt of plan.card.altPositions)
      expect(payload.options.map((o) => o.label.ar)).not.toContain(alt);
    expect(
      (built.authoring.fcCard as { optionsSource: string }).optionsSource,
    ).toBe('engine');
    // اقرأ خصمك declares no picture of its own; the image family adds one,
    // and the engine's card fills it.
    const slot = (built.mediaPlan as Array<Record<string, unknown>>)[0];
    expect(slot.status).toBe('resolved');
  });

  it('builds a closest item whose value and slider come from the card', async () => {
    const { fc } = service();
    const { plans } = await fc.planBatch({
      jobId: 'c',
      mechanicKey: 'closest',
      scopeKey: 'fifa',
      slots: [{ familyKey: 'card-ratings', variantKey: 'between-cards' }],
    });
    const plan = plans.get(0)!;
    if (plan.answer.kind !== 'value') throw new Error('value');
    const built = await fc.build({
      plan,
      raw: { prompt: 'كم رقمها؟', correctValue: 1, min: 0, max: 2 },
      seed: 'c:0',
      target: target('closest'),
    });
    expect(built.draft.answerPayload).toEqual({
      mode: 'closest',
      correctValue: plan.answer.value,
    });
    expect(built.draft.mechanicPayload).toEqual({
      closestSlider: expect.objectContaining({
        mode: 'numeric-range',
        min: plan.answer.slider.min,
        max: plan.answer.slider.max,
        leftAnchor: plan.answer.slider.leftAnchor,
      }),
    });
    // «كم رقمها؟» names no stat: replaced by a template that does.
    expect(
      (built.authoring.fcCard as { promptSource: string }).promptSource,
    ).toBe('template');
    expect(built.factualClaims).toHaveLength(3);
  });

  it('says why when a layer the card shows is missing, instead of drawing a hole', async () => {
    const { fc } = service({ missingFace: true });
    const { plans } = await fc.planBatch({
      jobId: 'p',
      mechanicKey: 'closest',
      scopeKey: 'fifa',
      slots: [{ familyKey: 'card-ratings', variantKey: 'hidden-stat' }],
    });
    const built = await fc.build({
      plan: plans.get(0)!,
      raw: {},
      seed: 'p:0',
      target: target('closest'),
    });
    expect(built.draft.media).toBeUndefined();
    expect(built.authoring.composedVisual).toMatchObject({
      failureReason: 'FC_CARD_LAYER_MISSING: face',
    });
  });

  it('reads Data’s card-meta rows keyed by cardId or by fut.gg playerId', () => {
    const dir = mkdtempSync(join(tmpdir(), 'fc-meta-'));
    const file = join(dir, 'fc27-card-meta.json');
    writeFileSync(
      file,
      JSON.stringify({
        cards: [
          { cardId: 'fc27:1625', fameTier: 'household', gender: 'male' },
          { playerId: 227203, fameTier: 'known', gender: 'female' },
          { note: 'no id' },
        ],
      }),
    );
    expect(readEnrichmentFile(file)).toEqual([
      { cardId: 'fc27:1625', fameTier: 'household', gender: 'male' },
      expect.objectContaining({
        cardId: 'fc27:227203',
        fameTier: 'known',
        gender: 'female',
      }),
    ]);
    expect(readEnrichmentFile(join(dir, 'absent.json'))).toEqual([]);
  });

  it('reads card-meta rows keyed by cardId in an object', () => {
    const dir = mkdtempSync(join(tmpdir(), 'fc-meta-'));
    const file = join(dir, 'meta.json');
    writeFileSync(
      file,
      JSON.stringify({
        cards: { 'fc27:1625': { fameTier: 'household', gender: 'male' } },
      }),
    );
    expect(readEnrichmentFile(file)).toEqual([
      { cardId: 'fc27:1625', fameTier: 'household', gender: 'male' },
    ]);
  });

  it('reads the full Icon list for the twin check, outfield only', () => {
    const dir = mkdtempSync(join(tmpdir(), 'fc-icons-'));
    const file = join(dir, 'icons.json');
    writeFileSync(
      file,
      JSON.stringify({
        cards: [
          { playerId: '237067', rating: 95, position: 'CAM', nationId: '54' },
          { playerId: '1179', rating: 91, position: 'GK', nationId: '27' },
        ],
      }),
    );
    const listed = readIconList(file);
    expect(listed).toEqual([
      {
        cardId: 'fc27:237067',
        rarity: 'icon',
        nationId: '54',
        position: 'CAM',
        rating: 95,
      },
    ]);
    const card = {
      ...fcQuestionDeck(stored)[0],
      cardId: 'fc27:1',
      rarity: 'icon' as const,
      nationId: '54',
      position: 'CAM',
    };
    expect(fcIdentityFit(card, [], listed).twin).toBe(true);
    // A Gold frame is no twin of an Icon (REVIEW.md round 2).
    expect(
      fcIdentityFit({ ...card, rarity: 'gold-rare' as const }, [], listed).twin,
    ).toBe(false);
    expect(fcIdentityFit(card, [], []).twin).toBe(false);
  });
});

describe('FcCardQuestionService.verify', () => {
  const card = {
    cardId: 'fc27:266928',
    name: 'Trinity Rodman',
    source: 'https://www.fut.gg/players/266928-trinity-rodman/27-266928/',
    readAt: '2026-12-04',
  };
  const fcWith = (rows: unknown[]) => {
    const find = jest.fn(() => ({ lean: () => ({ exec: async () => rows }) }));
    return { fc: new FcCardQuestionService({ find } as never), find };
  };

  it('checks an FC card question against the stored cards its claims name', async () => {
    const { fc, find } = fcWith([card]);
    const result = await fc.verify({
      authoring: { fcCard: { cardId: card.cardId } },
      factualClaims: [
        `fc27:266928 is the FC27 Gold Rare card of Trinity Rodman: LM 87 — ${card.source} (read 2026-12-04)`,
      ],
    });
    expect(find).toHaveBeenCalledWith({ cardId: { $in: ['fc27:266928'] } });
    expect(result).toMatchObject({
      state: 'SUPPORTED',
      automaticAdvance: true,
    });
  });

  it('is not the check for any other question', async () => {
    const { fc, find } = fcWith([card]);
    expect(
      await fc.verify({ authoring: {}, factualClaims: ['fc27:266928 …'] }),
    ).toBeNull();
    expect(find).not.toHaveBeenCalled();
  });
});
