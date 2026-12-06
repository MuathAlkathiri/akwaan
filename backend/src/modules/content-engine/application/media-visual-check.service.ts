import { Inject, Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import sharp from 'sharp';
import { AiProvider } from '../../ai-agent/domain/ai-provider.interface';
import { ImageDownloadService } from '../../ai-agent/infrastructure/assets/image-download.service';
import { MediaVisualCheck } from '../domain/candidate-media-plan';
import type { PictureSubjectRealm } from '../domain/canonical-family.types';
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

const COLOUR_VISION_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['readableText', 'leaks', 'targetColourHex', 'reason'],
  properties: {
    readableText: { type: 'string' },
    leaks: { type: 'boolean' },
    targetColourHex: { type: 'string' },
    reason: { type: 'string' },
  },
} as const;

const SUBJECT_COLOUR_VISION_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'readableText',
    'leaks',
    'depictsSubject',
    'inGame',
    'targetColourHex',
    'reason',
  ],
  properties: {
    readableText: { type: 'string' },
    leaks: { type: 'boolean' },
    depictsSubject: { type: 'boolean' },
    inGame: { type: 'boolean' },
    targetColourHex: { type: 'string' },
    reason: { type: 'string' },
  },
} as const;

/**
 * Converts a `#RRGGBB` hex colour to an integer HSL hue in `0..359`, or
 * `undefined` when the colour is invalid or achromatic (grey/black/white),
 * which has no fair place on the `colour-hue` wheel.
 */
export function hexToChromaticHue(raw: string): {
  hue: number;
  hex: string;
} | undefined {
  const match = /^#?([0-9a-f]{6})$/i.exec(raw.trim());
  if (!match) return undefined;
  const hex = `#${match[1].toLowerCase()}`;
  const r = parseInt(match[1].slice(0, 2), 16) / 255;
  const g = parseInt(match[1].slice(2, 4), 16) / 255;
  const b = parseInt(match[1].slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const lightness = (max + min) / 2;
  if (delta === 0 || lightness < 0.08 || lightness > 0.94) return undefined;
  const saturation =
    lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
  if (saturation < 0.15) return undefined;
  let degrees: number;
  if (max === r) {
    degrees = ((g - b) / delta + (g < b ? 6 : 0)) * 60;
  } else if (max === g) {
    degrees = ((b - r) / delta + 2) * 60;
  } else {
    degrees = ((r - g) / delta + 4) * 60;
  }
  const hue = ((Math.round(degrees) % 360) + 360) % 360;
  return { hue, hex };
}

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
    realm?: PictureSubjectRealm;
    name: string;
    nameAr?: string;
    /** The game or anime: "Call of Duty", "Naruto". */
    title: string;
    /**
     * What the author said the picture shows (its alt text). It tells apart
     * two things a game gives one name: the MW2 perk "Ghost" and the
     * character Ghost. Staging job 6b12ef8ba5c86bd1e5ff2bb9 attached the
     * character's wallpaper to a question about the perk, because "Ghost"
     * alone matched both.
     */
    description?: string;
  };
  /**
   * For `closest` `colour-hue` items: the visible part of the picture whose
   * chromatic hex colour must be measured from this exact image.
   */
  colourTargetPart?: string;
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
/**
 * CDNs that return HTTP 404/403 when an external vision provider (OpenRouter /
 * Anthropic) fetches the image URL with a Referer header. For these hosts our
 * backend fetches the bytes without a Referer via `ImageDownloadService` and
 * hands the vision model an inline data URI instead (staging job
 * `6b148136a5c86bd1e511d6fa`).
 */
const INLINE_VISION_HOST_PATTERN = /(?:^|\.)wikia\.nocookie\.net$/i;
const INLINE_VISION_MAX_BYTES = 5 * 1024 * 1024;
const INLINE_VISION_MAX_DIM = 768;

@Injectable()
export class MediaVisualCheckService {
  constructor(
    private readonly budget: EngineBudgetService,
    private readonly config: ConfigService,
    @Optional()
    @Inject(ENGINE_AI_PROVIDER)
    private readonly provider?: AiProvider,
    @Optional()
    private readonly downloader?: ImageDownloadService,
  ) {}

  isAvailable(): boolean {
    return Boolean(this.provider) && mediaVisionCheckEnabled(this.config);
  }

  private needsInlineFetch(imageUrl: string): boolean {
    try {
      const parsed = new URL(imageUrl);
      return (
        parsed.protocol === 'https:' &&
        INLINE_VISION_HOST_PATTERN.test(parsed.hostname)
      );
    } catch {
      return false;
    }
  }

  private async resolveImageForVision(imageUrl: string): Promise<string | null> {
    if (!this.needsInlineFetch(imageUrl) || !this.downloader) {
      return imageUrl;
    }
    try {
      const fetched = await this.downloader.fetchImage(imageUrl, {
        maxBytes: INLINE_VISION_MAX_BYTES,
        timeoutMs: 12_000,
      });
      try {
        const resized = await sharp(fetched.bytes)
          .rotate()
          .resize({
            width: INLINE_VISION_MAX_DIM,
            height: INLINE_VISION_MAX_DIM,
            fit: 'inside',
            withoutEnlargement: true,
          })
          .jpeg({ quality: 80 })
          .toBuffer();
        return `data:image/jpeg;base64,${resized.toString('base64')}`;
      } catch {
        return `data:${fetched.image.mimetype};base64,${fetched.bytes.toString('base64')}`;
      }
    } catch {
      return null;
    }
  }

  async check(input: MediaVisualCheckInput): Promise<MediaVisualCheck> {
    if (!this.provider || !this.isAvailable()) return { status: 'unchecked' };
    const model =
      this.config.get<string>(ENGINE_MEDIA_VISION_MODEL)?.trim() ||
      this.config.get<string>('ENGINE_QUALITY_MODEL')?.trim();
    if (!model) return { status: 'unchecked' };

    const imageForVision = await this.resolveImageForVision(input.imageUrl);
    if (!imageForVision) return { status: 'unchecked' };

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
    const responseSchema = input.colourTargetPart
      ? input.inGameSubject
        ? SUBJECT_COLOUR_VISION_SCHEMA
        : COLOUR_VISION_SCHEMA
      : input.inGameSubject
        ? SUBJECT_VISION_SCHEMA
        : VISION_SCHEMA;
    try {
      const response = await this.provider.generateText({
        model,
        prompt: this.prompt(input),
        images: [imageForVision],
        imageDetail: 'low',
        responseSchema: responseSchema as unknown as Record<string, unknown>,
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
        targetColourHex?: unknown;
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
      if (input.colourTargetPart) {
        const parsedColour =
          typeof verdict.targetColourHex === 'string'
            ? hexToChromaticHue(verdict.targetColourHex)
            : undefined;
        if (!parsedColour) {
          const evidence = evidenceOf([
            `target colour part "${input.colourTargetPart}" is not clearly visible as a vivid chromatic colour`,
            verdict.reason,
          ]);
          return { status: 'off-subject', ...(evidence ? { evidence } : {}) };
        }
        return {
          status: 'clear',
          extractedHue: parsedColour.hue,
          extractedHex: parsedColour.hex,
        };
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
        ? input.inGameSubject.realm === 'in-anime'
          ? [
              `This picture must be from INSIDE the anime ${input.inGameSubject.title}: an authentic episode screenshot, anime still, or official anime character/scene artwork of ${input.inGameSubject.name}${input.inGameSubject.nameAr ? ` (${input.inGameSubject.nameAr})` : ''}.`,
              ...(input.inGameSubject.description
                ? [
                    `The question is about this, as its author described the picture: ${input.inGameSubject.description}`,
                  ]
                : []),
              `Set "depictsSubject" to true only if the picture clearly shows ${input.inGameSubject.name} as its main subject${input.inGameSubject.description ? ', as described above' : ''}. A different character, place, or organization, a group shot where the target character is not clearly the focus, a kanji/symbol alone, a stat chart, or a picture where you cannot tell is false.`,
              `Set "inGame" to true only if the picture is authentic ${input.inGameSubject.title} anime imagery: an episode frame/screenshot, official anime character render/portrait, or official anime key art.`,
              `Set "inGame" to false for anything that is NOT authentic anime imagery: real-life cosplay (a real human wearing a costume at a convention or photoshoot), a stat chart or radar hexagon infographic, an isolated kanji/emblem SVG, a real-world photograph (vehicles, statues, people, buildings), traditional woodblock/historical paintings, physical toys/figures/merchandise, fan art in a noticeably different style, or a frame from another anime.`,
            ]
          : [
              `This picture must be from INSIDE the video game ${input.inGameSubject.title}: a screenshot, in-game render, icon or official game artwork of ${input.inGameSubject.name}${input.inGameSubject.nameAr ? ` (${input.inGameSubject.nameAr})` : ''}.`,
              ...(input.inGameSubject.description
                ? [
                    `The question is about this, as its author described the picture: ${input.inGameSubject.description}`,
                  ]
                : []),
              `Set "depictsSubject" to true only if the picture clearly shows ${input.inGameSubject.name} as its main subject${input.inGameSubject.description ? ', as described above' : ''}. A different weapon, vehicle, place, item or character, a person's portrait, an animal, a plant, a landscape, or a picture where you cannot tell is false. So is something else the game gives the same name: a character when the question is about a perk, killstreak or item of that name, or the other way round.`,
              `Set "inGame" to true if the picture is the game's own graphics, in any form: a gameplay screenshot; a menu, loadout or HUD screen; a perk, killstreak, equipment or item icon; a weapon or vehicle render cut out on a plain background; official key art. A clean render with no game UI around it is still the game's — do not mark it false only because it looks realistic or has no interface.`,
              `Set "inGame" to false only for a picture that is clearly NOT the game's graphics: a real-world photograph (a real place, real people, a real object in hands or on a table, a box, a shop listing, engraved maker's markings), a physical replica, toy, model or merchandise, real-life cosplay, fan art in a different style, or another game's graphics.`,
            ]
        : []),
      ...(input.colourTargetPart
        ? [
            `COLOUR RECALL MEASUREMENT: Players will see this exact picture for 3 seconds, then pick the colour of "${input.colourTargetPart}" on a 0..360° colour wheel.`,
            `Look at "${input.colourTargetPart}" in THIS exact picture (not from memory) and set "targetColourHex" to its dominant representative vivid hex colour in "#RRGGBB" format (for example "#f27a1a" for bright orange or "#e05b9c" for pink).`,
            `If "${input.colourTargetPart}" is NOT clearly visible in this picture, is cropped out, is heavily shadowed/monochrome, or is black/white/grey/silver, set "targetColourHex" to "" (empty string).`,
          ]
        : []),
      'Give the deciding fact in "reason", in one short sentence.',
    ]
      .filter(Boolean)
      .join('\n');
  }
}
