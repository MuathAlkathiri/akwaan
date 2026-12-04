import { Inject, Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AiProvider } from '../../ai-agent/domain/ai-provider.interface';
import { MediaVisualCheck } from '../domain/candidate-media-plan';
import {
  ENGINE_AI_PROVIDER,
  ENGINE_MEDIA_VISION_MODEL,
} from '../domain/content-engine.constants';
import { mediaVisionCheckEnabled } from '../domain/engine-media-flags';
import { EngineBudgetService } from './engine-budget.service';

/** A `low`-detail image is a fixed charge of this order, whatever its size. */
const VISION_PROMPT_TOKENS = 3_400;
/**
 * `max_tokens` bounds a reasoning model's thinking and its answer together.
 * At 200 a reasoning vision model (staging, 2026-12-04, claude-haiku via
 * OpenRouter) spent all 200 thinking and returned nothing. The answer itself
 * is under 150 tokens; the rest is room to think. Reserved and sent from this
 * one number, so the cap stays a real cap and is settled at actual usage.
 */
export const VISION_MAX_OUTPUT_TOKENS = 1_500;

const VISION_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['readableText', 'leaks', 'reason'],
  properties: {
    readableText: { type: 'string' },
    leaks: { type: 'boolean' },
    reason: { type: 'string' },
  },
} as const;

/** The same look, plus: is this the subject, and is it from inside the game? */
const SUBJECT_VISION_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['readableText', 'leaks', 'depictsSubject', 'inGame', 'reason'],
  properties: {
    readableText: { type: 'string' },
    leaks: { type: 'boolean' },
    depictsSubject: { type: 'boolean' },
    inGame: { type: 'boolean' },
    reason: { type: 'string' },
  },
} as const;

export interface MediaVisualCheckInput {
  jobId: string;
  /** Unique per image looked at within the job; names the ledger entry. */
  reservationKey: string;
  imageUrl: string;
  question: string;
  acceptedAnswers: readonly string[];
  mustNotShow: readonly string[];
  /**
   * What the picture must show, for a Scope about a game. Given, the model is
   * also asked whether the picture shows this subject *inside the named game*
   * — and anything short of a clear yes to both is `off-subject`, never
   * `clear`. Text-only leak checks passed a Commons photo of a stranger as a
   * Call of Duty pistol, because nothing in it was written.
   */
  inGameSubject?: {
    name: string;
    nameAr?: string;
    /** The game or series: "Call of Duty". */
    title: string;
  };
}

/**
 * Looks at one image and says whether it gives the answer away in writing.
 *
 * Discovery proves a picture is *of* the subject; nothing before this looks at
 * what is written *in* it. A crest with the club's name on its ribbon, a shirt
 * with the player's name across the back, a captioned press photo — each is
 * the right subject and a ruined question.
 *
 * For a Scope about a game it also says whether the picture shows the named
 * subject inside the game: for those, discovery is a web search and proves
 * nothing about what a picture shows, so this look is the only evidence.
 *
 * Advisory and fail-open in one direction only: a failed or refused call
 * returns `unchecked`, never `clear`. It can keep an image from being attached
 * unseen; it can never make one look safer than it is.
 */
@Injectable()
export class MediaVisualCheckService {
  constructor(
    private readonly budget: EngineBudgetService,
    private readonly config: ConfigService,
    @Optional()
    @Inject(ENGINE_AI_PROVIDER)
    private readonly provider?: AiProvider,
  ) {}

  isAvailable(): boolean {
    return Boolean(this.provider) && mediaVisionCheckEnabled(this.config);
  }

  async check(input: MediaVisualCheckInput): Promise<MediaVisualCheck> {
    if (!this.provider || !this.isAvailable()) return { status: 'unchecked' };
    const model =
      this.config.get<string>(ENGINE_MEDIA_VISION_MODEL)?.trim() ||
      this.config.get<string>('ENGINE_QUALITY_MODEL')?.trim();
    if (!model) return { status: 'unchecked' };
    const reservationId = `${input.jobId}:media-vision:${input.reservationKey}`;

    try {
      await this.budget.reserve({
        reservationId,
        jobId: input.jobId,
        stage: 'media_vision',
        provider: this.config.get<string>('ENGINE_PROVIDER_NAME') ?? 'fake',
        model,
        expected: {
          promptTokens: VISION_PROMPT_TOKENS,
          maxOutputTokens: VISION_MAX_OUTPUT_TOKENS,
        },
      });
    } catch {
      // Out of budget, or no price for the model: nobody looks.
      return { status: 'unchecked' };
    }

    let raw: string;
    try {
      const response = await this.provider.generateText({
        model,
        prompt: this.prompt(input),
        images: [input.imageUrl],
        imageDetail: 'low',
        responseSchema: (input.inGameSubject
          ? SUBJECT_VISION_SCHEMA
          : VISION_SCHEMA) as unknown as Record<string, unknown>,
        omitTemperature: true,
        reasoningEffort: null,
        maxOutputTokens: VISION_MAX_OUTPUT_TOKENS,
        timeoutMs: 30_000,
      });
      raw = response.text;
      await this.budget.settle({ reservationId, usage: response.usage });
    } catch (error) {
      const failure = error as {
        definitelyNotBilled?: unknown;
        billableUsage?: { promptTokens: number; completionTokens: number };
      };
      const rejected = failure?.definitelyNotBilled === true;
      // An empty answer that ran out of output tokens was billed exactly what
      // the provider reported; anything else unexplained settles at the
      // reservation. Either way nobody looked: `unchecked`, never `clear`.
      await this.budget
        .settle({
          reservationId,
          ...(rejected
            ? { providerRejected: true }
            : failure?.billableUsage
              ? { usage: failure.billableUsage }
              : { timedOut: true }),
        })
        .catch(() => undefined);
      return { status: 'unchecked' };
    }

    // Empty or cut off mid-answer is a look that did not finish.
    if (typeof raw !== 'string' || !raw.trim()) return { status: 'unchecked' };
    try {
      const verdict = JSON.parse(raw) as {
        readableText?: unknown;
        leaks?: unknown;
        depictsSubject?: unknown;
        inGame?: unknown;
        reason?: unknown;
      };
      if (typeof verdict.leaks !== 'boolean') return { status: 'unchecked' };
      const evidenceOf = (parts: unknown[]) =>
        parts
          .filter((part): part is string => typeof part === 'string')
          .map((part) => part.trim())
          .filter(Boolean)
          .join(' — ')
          .slice(0, 300);
      if (verdict.leaks) {
        const evidence = evidenceOf([verdict.readableText, verdict.reason]);
        return { status: 'leaks', ...(evidence ? { evidence } : {}) };
      }
      if (input.inGameSubject) {
        // Both must be an explicit yes. A missing field is a look that did
        // not answer the question asked, so it proves nothing.
        if (
          typeof verdict.depictsSubject !== 'boolean' ||
          typeof verdict.inGame !== 'boolean'
        ) {
          return { status: 'unchecked' };
        }
        if (!verdict.depictsSubject || !verdict.inGame) {
          const evidence = evidenceOf([
            !verdict.inGame
              ? `not from inside ${input.inGameSubject.title}`
              : `does not show ${input.inGameSubject.name}`,
            verdict.reason,
          ]);
          return { status: 'off-subject', ...(evidence ? { evidence } : {}) };
        }
      }
      return { status: 'clear' };
    } catch {
      return { status: 'unchecked' };
    }
  }

  private prompt(input: MediaVisualCheckInput): string {
    return [
      'You are checking one picture for a TV quiz. Players see only this picture and the question, and must work out the answer themselves.',
      `Question: ${input.question}`,
      `Accepted answers: ${input.acceptedAnswers.join(' | ') || '(none given)'}`,
      input.mustNotShow.length
        ? `The picture must not show: ${input.mustNotShow.join('; ')}`
        : '',
      'First, transcribe into "readableText" every piece of writing a viewer could read in the picture, in any script: names on shirts, lettering inside a badge or logo, captions, signs, scoreboards, watermarks. Empty string if there is none.',
      'Then set "leaks" to true only if that writing, or an explicit label in the picture, states an accepted answer (or an obvious part or spelling of it) or shows something from the must-not-show list.',
      'Recognising the subject from how it looks is NOT a leak: a famous face, a stadium, or a crest with no name on it is exactly what the question wants. Writing that does not reveal the answer (a sponsor, a shirt number, another name) is not a leak either.',
      ...(input.inGameSubject
        ? [
            `This picture must be from INSIDE the video game ${input.inGameSubject.title}: a screenshot, in-game render or official game artwork of ${input.inGameSubject.name}${input.inGameSubject.nameAr ? ` (${input.inGameSubject.nameAr})` : ''}.`,
            `Set "depictsSubject" to true only if the picture clearly shows ${input.inGameSubject.name} as its main subject. A different weapon, vehicle, place, item or character, a person's portrait, an animal, a plant, a landscape, or a picture where you cannot tell is false.`,
            `Set "inGame" to true only if the picture is from the game itself (game graphics, game UI, game artwork). A real-world photograph — of the real object, place or person the game modelled, or of anything else — is false, as is fan-made real-life cosplay or merchandise.`,
          ]
        : []),
      'Give the deciding fact in "reason", in one short sentence.',
    ]
      .filter(Boolean)
      .join('\n');
  }
}
