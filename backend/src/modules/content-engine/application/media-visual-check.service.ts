import { runTogether } from '../domain/run-pool';
import { mentionsIsrael } from '../../world-content/domain/banned-mentions.policy';
import { Inject, Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import sharp from 'sharp';
import { AiProvider } from '../../ai-agent/domain/ai-provider.interface';
import { ImageDownloadService } from '../../ai-agent/infrastructure/assets/image-download.service';
import {
  MediaVisualCheck,
  OddPieceOriginalVisualCheckDetails,
} from '../domain/candidate-media-plan';
import { sanitizeNormalizedBoxes } from '../domain/odd-piece-edit-frame';
import type { OddPieceMediaIntent } from '../domain/media-acquisition.ports';
import type { PictureSubjectRealm } from '../domain/canonical-family.types';
import type { BombImageKind } from '../domain/candidate-media-intent';
import {
  BudgetExceededError,
  ENGINE_AI_PROVIDER,
  ENGINE_MEDIA_VISION_MODEL,
} from '../domain/content-engine.constants';
import {
  buildVehicleIdentityKey,
  isValidVehiclePhotoView,
  normalizeVisibleParts,
  VEHICLE_PHOTO_VIEWS,
  VEHICLE_PHOTO_VISIBLE_PARTS,
  VehiclePhotoView,
  VehiclePhotoVisiblePart,
} from '../domain/vehicle-photo';
import { mediaVisionCheckEnabled } from '../domain/engine-media-flags';
import { EngineBudgetService } from './engine-budget.service';

/** A `low`-detail image is a fixed charge of this order, whatever its size. */
const VISION_PROMPT_TOKENS = 3_400;
/**
 * High-detail vision prompt-token reservation ceiling for a single image
 * (Cars Odd Piece original verification needs resolution to judge vehicle
 * generation and parts like taillights or gear selectors). Settled at
 * actual usage.
 */
export const VISION_HIGH_DETAIL_PROMPT_TOKENS = 6_000;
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

/**
 * The leak look, plus: is this the kind of thing the question is about, is
 * anything stamped on top of the photograph, and does the framing the author
 * wrote down (D-116) hold?
 */
const PLAIN_SUBJECT_VISION_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'readableText',
    'leaks',
    'depictsSubject',
    'overlaidText',
    'claimedFraming',
    'shownFraming',
    'reason',
  ],
  properties: {
    readableText: { type: 'string' },
    leaks: { type: 'boolean' },
    depictsSubject: { type: 'boolean' },
    overlaidText: { type: 'boolean' },
    claimedFraming: { type: 'string', enum: ['whole', 'part', 'unstated'] },
    shownFraming: { type: 'string', enum: ['whole', 'part'] },
    reason: { type: 'string' },
  },
} as const;

const FRAMINGS = ['whole', 'part'] as const;
const CLAIMED_FRAMINGS = ['whole', 'part', 'unstated'] as const;

/**
 * What kind of picture it is, asked only of a family that takes real
 * photographs (`photographOnly`). Animals/wild round 2: a giraffe with
 * mismatched hooves and painted lips, very likely generated, passed as
 * `clear` because nobody asked.
 */
const PICTURE_MEDIA = [
  'photograph',
  'ai-generated',
  'illustration',
  'render',
] as const;

/**
 * The framing asked of a template whose picture is one part filling the
 * frame (`pictureFraming: "detail"`): "part" is split into a head or face
 * and a detail, because a zebra head portrait is "part" of the zebra and was
 * passed as "neck stripes filling the frame" (animals/wild round 2).
 */
const DETAIL_FRAMINGS = ['whole', 'head', 'detail'] as const;

/**
 * What makes a real photograph unusable for a real-photo animal family
 * (`photographOnly`), asked as a list so one answer covers them all.
 * Animals prod-1 (2026-12-12): every one of these passed as `clear`.
 */
export const PHOTO_SCENE_PROBLEMS = [
  'enclosure',
  'human-made-object',
  'composite',
  'product-mockup',
  'black-and-white-or-old-print',
  'edited-colours',
  'dead-or-handled',
  'blood-or-injury',
  'several-animals',
] as const;

/**
 * How a place sits in its photo («رسالة من المسافر»). The traveller sees it on
 * a phone and has to describe it: Kuwait Towers small at the end of a city
 * skyline passed as `clear` in the first real batch (2026-12-23).
 */
const PLACE_IN_FRAME = ['main', 'small', 'hard-to-see'] as const;

/**
 * What a picture of a real thing with one true look can be (`realPicture`).
 * A maker's own logo file is no photograph, so `PICTURE_MEDIA` would refuse
 * the very picture the question needs.
 */
const REAL_PICTURE_MEDIA = [
  'photograph',
  'official-picture',
  'ai-generated',
  'redrawn',
] as const;

/**
 * Is it THIS answer, and is it the picture the family asks for? The look used
 * to accept anything of the same kind («you are not asked to prove identity»)
 * and to pass another brand's name as no leak: kashkool trial 2026-12-29 kept
 * an orange HERMES bag for the answer Chanel, two pictures that were no x-ray,
 * a phone for a charger, a sheet of three symbols and a covered screen.
 */
const PICTURE_IDENTITIES = ['confirmed', 'different', 'cannot-tell'] as const;
const PICTURE_VIEWS = ['clear', 'blocked', 'unclear'] as const;
const REAL_PICTURE_QUESTIONS = {
  identity: { type: 'string', enum: [...PICTURE_IDENTITIES] },
  rivalName: { type: 'string' },
  subjectView: { type: 'string', enum: [...PICTURE_VIEWS] },
  severalSubjects: { type: 'boolean' },
  recognisableWithoutName: { type: 'boolean' },
  placeNameShown: { type: 'string' },
  recallsDisaster: { type: 'boolean' },
} as const;

/** The plain-subject subject fields the questions below depend on. */
interface PlainSubjectOptIns {
  photographOnly?: boolean;
  realPicture?: boolean;
  pictureRule?: string;
  realPhoto?: boolean;
  partFillsFrame?: boolean;
  closeUp?: boolean;
  requiredPart?: string;
  species?: string;
  description?: string;
  distinctiveOf?: string;
}

/** Whether the catalog part is asked of this picture. */
const asksRequiredPart = (subject: PlainSubjectOptIns): boolean =>
  Boolean(
    subject.requiredPart?.trim() && (subject.partFillsFrame || subject.closeUp),
  );

/** The plain-subject schema with the questions a Scope opted into. */
function plainSubjectSchema(
  subject: PlainSubjectOptIns,
): Record<string, unknown> {
  const distinctive = Boolean(subject.distinctiveOf?.trim());
  if (
    !subject.photographOnly &&
    !subject.realPicture &&
    !subject.realPhoto &&
    !subject.partFillsFrame &&
    !subject.closeUp &&
    !distinctive
  )
    return PLAIN_SUBJECT_VISION_SCHEMA as unknown as Record<string, unknown>;
  const base = PLAIN_SUBJECT_VISION_SCHEMA;
  // A detail template also says which part it shows (animals/wild round
  // 3): the part the description names, whether it is in the picture, and
  // the part the catalog requires. Any close-up asks for the catalog part
  // (animals prod-1: a peacock head passed for "a tail-feather eye").
  const partQuestions = [
    ...(subject.partFillsFrame ? ['namedPart', 'namedPartVisible'] : []),
    ...(asksRequiredPart(subject) ? ['requiredPartVisible'] : []),
  ];
  const photoQuestions = subject.photographOnly
    ? [
        'medium',
        'sceneProblems',
        ...(subject.species?.trim() ? ['showsSpecies'] : []),
        ...(subject.description?.trim() ? ['descriptionMatches'] : []),
      ]
    : subject.realPhoto
      ? ['medium', 'placeInFrame']
      : subject.realPicture
        ? [
            'medium',
            ...Object.keys(REAL_PICTURE_QUESTIONS),
            ...(subject.pictureRule?.trim() ? ['followsPictureRule'] : []),
          ]
        : [];
  return {
    ...base,
    required: [
      ...base.required.filter((field) => field !== 'reason'),
      ...photoQuestions,
      ...partQuestions,
      ...(distinctive ? ['showsDistinctive'] : []),
      'reason',
    ],
    properties: {
      ...base.properties,
      ...(subject.photographOnly
        ? {
            medium: { type: 'string', enum: [...PICTURE_MEDIA] },
            sceneProblems: {
              type: 'array',
              items: { type: 'string', enum: [...PHOTO_SCENE_PROBLEMS] },
            },
            ...(subject.species?.trim()
              ? { showsSpecies: { type: 'boolean' } }
              : {}),
            ...(subject.description?.trim()
              ? { descriptionMatches: { type: 'boolean' } }
              : {}),
          }
        : subject.realPhoto
          ? {
              medium: { type: 'string', enum: [...PICTURE_MEDIA] },
              placeInFrame: { type: 'string', enum: [...PLACE_IN_FRAME] },
            }
          : subject.realPicture
            ? {
                medium: { type: 'string', enum: [...REAL_PICTURE_MEDIA] },
                ...REAL_PICTURE_QUESTIONS,
                ...(subject.pictureRule?.trim()
                  ? { followsPictureRule: { type: 'boolean' } }
                  : {}),
              }
            : {}),
      ...(subject.partFillsFrame
        ? {
            shownFraming: { type: 'string', enum: [...DETAIL_FRAMINGS] },
            namedPart: { type: 'string' },
            namedPartVisible: { type: 'boolean' },
          }
        : {}),
      ...(distinctive ? { showsDistinctive: { type: 'boolean' } } : {}),
      ...(asksRequiredPart(subject)
        ? { requiredPartVisible: { type: 'boolean' } }
        : {}),
    },
  };
}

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

/** The colour of a real logo or icon: is it that one, and is it real? */
const REAL_PICTURE_COLOUR_VISION_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'readableText',
    'leaks',
    'depictsSubject',
    'medium',
    'recallsDisaster',
    'targetColourHex',
    'reason',
  ],
  properties: {
    readableText: { type: 'string' },
    leaks: { type: 'boolean' },
    depictsSubject: { type: 'boolean' },
    medium: { type: 'string', enum: [...REAL_PICTURE_MEDIA] },
    recallsDisaster: { type: 'boolean' },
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

const ODD_PIECE_ORIGINAL_VISION_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'showsTargetVehicle',
    'generationMatches',
    'viewMatches',
    'partVisible',
    'partFrameShare',
    'targetIsMainSubject',
    'revealingText',
    'partBoxes',
    'badgeBoxes',
    'reason',
  ],
  properties: {
    showsTargetVehicle: { type: 'boolean' },
    generationMatches: {
      anyOf: [{ type: 'boolean' }, { type: 'string', enum: ['unsure'] }],
    },
    viewMatches: { type: 'boolean' },
    partVisible: { type: 'boolean' },
    partFrameShare: { type: 'number', minimum: 0, maximum: 1 },
    targetIsMainSubject: { type: 'boolean' },
    revealingText: { type: 'boolean' },
    partBoxes: {
      type: 'array',
      maxItems: 6,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['x', 'y', 'width', 'height'],
        properties: {
          x: { type: 'number' },
          y: { type: 'number' },
          width: { type: 'number' },
          height: { type: 'number' },
        },
      },
    },
    badgeBoxes: {
      type: 'array',
      maxItems: 4,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['x', 'y', 'width', 'height'],
        properties: {
          x: { type: 'number' },
          y: { type: 'number' },
          width: { type: 'number' },
          height: { type: 'number' },
        },
      },
    },
    reason: { type: 'string' },
  },
} as const;

const ODD_PIECE_EDIT_VISION_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'originalDesign',
    'editedDesign',
    'originalBadges',
    'editedBadges',
    'partShapeChanged',
    'onlyLightingChanged',
    'addedLogoOrText',
    'damageOutsidePart',
    'visiblePatchOrSeam',
    'reason',
  ],
  properties: {
    originalDesign: { type: 'string' },
    editedDesign: { type: 'string' },
    originalBadges: { type: 'string' },
    editedBadges: { type: 'string' },
    partShapeChanged: { type: 'boolean' },
    onlyLightingChanged: { type: 'boolean' },
    addedLogoOrText: { type: 'boolean' },
    damageOutsidePart: { type: 'boolean' },
    visiblePatchOrSeam: { type: 'boolean' },
    reason: { type: 'string' },
  },
} as const;

const ODD_PIECE_MIN_PART_FRAME_SHARE = 0.02;

const VEHICLE_PHOTO_TAG_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'make',
    'model',
    'generation',
    'yearFrom',
    'yearTo',
    'view',
    'visibleParts',
    'isSingleCarMainSubject',
    'revealingText',
    'reason',
  ],
  properties: {
    make: { type: 'string' },
    model: { type: 'string' },
    generation: { anyOf: [{ type: 'string' }, { type: 'null' }] },
    yearFrom: { anyOf: [{ type: 'integer' }, { type: 'null' }] },
    yearTo: { anyOf: [{ type: 'integer' }, { type: 'null' }] },
    view: {
      anyOf: [
        { type: 'string', enum: [...VEHICLE_PHOTO_VIEWS] },
        { type: 'null' },
      ],
    },
    visibleParts: {
      type: 'array',
      items: { type: 'string', enum: [...VEHICLE_PHOTO_VISIBLE_PARTS] },
    },
    isSingleCarMainSubject: { type: 'boolean' },
    revealingText: { type: 'boolean' },
    reason: { type: 'string' },
  },
} as const;

const ODD_PIECE_VIEW_DESCRIPTIONS: Record<
  OddPieceMediaIntent['viewType'],
  string
> = {
  'exterior-front':
    'front or front three-quarter exterior view of the vehicle (as long as the requested part is clearly visible)',
  'exterior-rear':
    'rear or rear three-quarter exterior view of the vehicle (as long as the requested part is clearly visible)',
  'exterior-side':
    'side profile, front three-quarter, or rear three-quarter exterior view of the vehicle (as long as the requested part is clearly visible)',
  'interior-cockpit':
    'interior cockpit / dashboard / steering area view inside the vehicle (strictly interior — exterior views are false)',
};

/**
 * Converts a `#RRGGBB` hex colour to an integer HSL hue in `0..359`, or
 * `undefined` when the colour is invalid or achromatic (grey/black/white),
 * which has no fair place on the `colour-hue` wheel.
 */
export function hexToChromaticHue(raw: string):
  | {
      hue: number;
      hex: string;
    }
  | undefined {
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
     * The subject's kind when it comes from a checked list with its own
     * description: a technique, a thing or a group's mark, not a character.
     */
    listedKind?: BombImageKind;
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
   * What the picture must show, outside a game Scope. Given, the model is
   * also asked whether the picture shows this subject, and a picture that
   * clearly shows something else is `off-subject`. A catalogue search by name
   * attached the planet Mars to a question about the chocolate bar and a
   * man's portrait to one about a crisps mascot (staging job
   * 6b1b10d783296ae0aca7e2eb): nothing in either was written, so the leak
   * check passed them. Ignored when `inGameSubject` is given.
   */
  subject?: {
    name: string;
    nameAr?: string;
    description?: string;
    /** Refuse anything but a real photograph (the family's `photographOnly`). */
    photographOnly?: boolean;
    /**
     * Refuse a generated or redrawn picture of a real logo, icon, product or
     * device (the family's `realPicture`), for a colour question too.
     */
    realPicture?: boolean;
    /**
     * With `realPicture`: the catalog's own words for this template's picture.
     * A picture of another kind (the phone for its charger) is `off-subject`.
     */
    pictureRule?: string;
    /**
     * Refuse anything but a real photograph of a place, and report writing
     * that names nothing. None of the live-animal questions.
     */
    realPhoto?: boolean;
    /**
     * With `realPhoto`: `mustNotShow` says which writing gives the answer
     * away, and nothing else does. The question may name the place itself
     * («لوحة هوليوود في أي مدينة؟»), whose own name is then no leak.
     */
    writingByList?: boolean;
    /** Refuse a whole head or face where one part must fill the frame. */
    partFillsFrame?: boolean;
    /**
     * With `partFillsFrame` or `closeUp`: the part the catalog says the
     * picture must show («the horn on its snout»). A picture without it is
     * `off-subject`.
     */
    requiredPart?: string;
    /**
     * The template is a close-up (`subjectPresentation: "close-up"`): the
     * whole animal in frame is refused even when the description states no
     * framing (animals prod-1: a whole woodpecker on a trunk).
     */
    closeUp?: boolean;
    /**
     * With `photographOnly`: the species the catalog names for this answer
     * (its `search` name, scientific where the catalog gives one). A look-
     * alike is `off-subject` (prod-1: the American sidewinder for the horned
     * viper, a land tortoise for the green sea turtle).
     */
    species?: string;
    /**
     * A Scope whose question is «which place, which dish?» (Food, مطاعمنا
     * and the cafés of حلا وقهوة): the place or item the picture must be
     * recognisable as without reading anything. A generic scoop of ice cream
     * passed as `clear` for Baskin-Robbins, a plain glazed doughnut for
     * Krispy Kreme (prod 6b29657a, 2026-12-21). Asked in the same look.
     */
    distinctiveOf?: string;
  };
  /**
   * The found file's own title (and, with `realPicture`, its page's
   * description), shown with `subject.species` or
   * `subject.realPicture` as evidence of what its page says it is («Asian
   * forest scorpion in Khao Yai», «Dunes in Gale crater, Mars»).
   */
  sourceTitle?: string;
  /**
   * For `closest` `colour-hue` items: the visible part of the picture whose
   * chromatic hex colour must be measured from this exact image.
   */
  colourTargetPart?: string;
}

export interface OddPieceOriginalVisualCheckInput {
  jobId: string;
  /** Unique per image looked at within the job; names the ledger entry. */
  reservationKey: string;
  imageBytes: Buffer;
  imageMimetype: string;
  targetVehicleIdentity: string;
  targetVehicleLabel: string;
  viewType: OddPieceMediaIntent['viewType'];
  intruderPartIdentity: string;
  /** English description of the target part (e.g. segmentationPrompt). */
  partDescription: string;
}

export interface OddPieceEditVisualCheckInput {
  jobId: string;
  reservationKey: string;
  /** Close-up of the part in the original photo. */
  originalBytes: Buffer;
  /** The same close-up after the edit. */
  editedBytes: Buffer;
  mimetype: string;
  targetVehicleLabel: string;
  intruderVehicleLabel: string;
  intruderPartIdentity: string;
}

export interface OddPieceEditVisualCheck {
  status: 'clear' | 'rejected' | 'unchecked';
  issues: string[];
  reason?: string;
}

export interface VehiclePhotoTagScope {
  jobId: string;
  reservationKey: string;
}

export interface VehiclePhotoTagResult {
  status: 'tagged' | 'rejected' | 'unavailable';
  make: string;
  model: string;
  generation: string | null;
  yearFrom: number | null;
  yearTo: number | null;
  identityKey: string;
  view: VehiclePhotoView | null;
  visibleParts: VehiclePhotoVisiblePart[];
  isSingleCarMainSubject: boolean;
  revealingText: boolean;
  reason: string;
  budgetExceeded?: boolean;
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

/**
 * Text that is part of the car itself never counts as revealing: only text
 * added around or onto the photo does (owner feedback 2026-12-07 — grille
 * lettering, tailgate stamping and dashboard model script were rejected).
 */
const FACTORY_TEXT_RULE =
  '- "revealingText": true ONLY for text that is NOT part of the car as it left the factory and that names the vehicle: overlaid captions, watermarks, auto-show placards or spec boards, dealer signs, banners, display stands, or aftermarket stickers. Everything the manufacturer put on the car is false: emblems, badges, brand or model lettering on the grille, hood, tailgate, trunk, doors or wheels (e.g. "CHEVROLET", "SILVERADO", "BRONCO", "AMG"), model script on the dashboard, seats or steering wheel, and digital screens showing the brand. Ordinary license plates are false.';

/**
 * What a listed anime subject that is not a character is held to: people may
 * be in the picture, and a group's mark may stand alone. Undefined for a
 * character and for every subject no list describes.
 */
function listedAnimeRules(
  subject: NonNullable<MediaVisualCheckInput['inGameSubject']>,
): string[] | undefined {
  const { listedKind, name, title } = subject;
  if (!listedKind || listedKind === 'person') return undefined;
  const mark = listedKind === 'club-or-brand-mark';
  return [
    mark
      ? `Set "depictsSubject" to true only if the picture clearly shows this exact emblem of ${name}, large enough to recognise: alone, or on a flag, a cloth or a headband. Another group's emblem, or a picture of the members where the emblem is small, is false.`
      : `Set "depictsSubject" to true only if the picture clearly shows ${name} as described above. It is not a character: whoever uses it may be in the picture, but a picture where it cannot be seen is false.`,
    `Set "inGame" to true only if the picture is authentic ${title} anime imagery: an episode frame, official art${mark ? ', or the official emblem drawn clean on a plain background' : ''}.`,
    `Set "inGame" to false for real-life cosplay, a real-world photograph, a toy, a replica or other merchandise, a video game screenshot, a black and white manga page, fan art in a different style, or another anime.`,
  ];
}

/**
 * Looks at one time in this process, whatever asks for them: several
 * questions each look at several pictures, and some hosts' pictures are held
 * in memory (up to `INLINE_VISION_MAX_BYTES`) while they are looked at.
 */
export const LOOKS_AT_ONE_TIME = 8;

@Injectable()
export class MediaVisualCheckService {
  private readonly inTurn = runTogether(LOOKS_AT_ONE_TIME);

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

  private async encodeBytesForVision(
    bytes: Buffer,
    mimetype: string,
  ): Promise<string> {
    try {
      const resized = await sharp(bytes)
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
      return `data:${mimetype || 'image/jpeg'};base64,${bytes.toString('base64')}`;
    }
  }

  private async resolveImageForVision(
    imageUrl: string,
  ): Promise<string | null> {
    if (!this.needsInlineFetch(imageUrl) || !this.downloader) {
      return imageUrl;
    }
    try {
      const fetched = await this.downloader.fetchImage(imageUrl, {
        maxBytes: INLINE_VISION_MAX_BYTES,
        timeoutMs: 12_000,
      });
      return this.encodeBytesForVision(fetched.bytes, fetched.image.mimetype);
    } catch {
      return null;
    }
  }

  check(input: MediaVisualCheckInput): Promise<MediaVisualCheck> {
    return this.inTurn(() => this.checkNow(input));
  }

  private async checkNow(
    input: MediaVisualCheckInput,
  ): Promise<MediaVisualCheck> {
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
        : input.subject?.realPicture
          ? REAL_PICTURE_COLOUR_VISION_SCHEMA
          : COLOUR_VISION_SCHEMA
      : input.inGameSubject
        ? SUBJECT_VISION_SCHEMA
        : input.subject
          ? plainSubjectSchema(input.subject)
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
    return this.read(raw, input);
  }

  /** `nameAside`: what the same answer would say of it without its own name. */
  private read(
    raw: string,
    input: MediaVisualCheckInput,
    nameAside = false,
  ): MediaVisualCheck {
    try {
      const verdict = JSON.parse(raw) as {
        readableText?: unknown;
        leaks?: unknown;
        depictsSubject?: unknown;
        inGame?: unknown;
        targetColourHex?: unknown;
        overlaidText?: unknown;
        claimedFraming?: unknown;
        shownFraming?: unknown;
        medium?: unknown;
        namedPart?: unknown;
        namedPartVisible?: unknown;
        requiredPartVisible?: unknown;
        sceneProblems?: unknown;
        placeInFrame?: unknown;
        showsSpecies?: unknown;
        descriptionMatches?: unknown;
        showsDistinctive?: unknown;
        identity?: unknown;
        rivalName?: unknown;
        subjectView?: unknown;
        severalSubjects?: unknown;
        followsPictureRule?: unknown;
        recognisableWithoutName?: unknown;
        placeNameShown?: unknown;
        recallsDisaster?: unknown;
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
      // For `colour-hue` (`colourTargetPart`), the answer is a 0..360° hue on
      // a colour wheel — character names, subtitles, or anime logos do not
      // reveal the hue, so skip the text-leak rejection and proceed to subject
      // + chromatic hex verification.
      const readable =
        typeof verdict.readableText === 'string'
          ? verdict.readableText.trim()
          : '';
      if (
        (input.subject?.realPhoto || input.subject?.realPicture) &&
        mentionsIsrael(readable)
      ) {
        return {
          status: 'leaks',
          evidence: readable.slice(0, 300),
          hasReadableText: true,
        };
      }
      // Before the leak, so it is neither cleaned nor offered to a reviewer:
      // trial 2026-12-30 asked where the plane lands over the twin towers.
      if (
        !input.inGameSubject &&
        input.subject?.realPicture &&
        verdict.recallsDisaster === true
      ) {
        return {
          status: 'off-subject',
          evidence: evidenceOf([
            'recalls an attack, a crash, a war or a disaster',
            verdict.reason,
          ]),
        };
      }
      // A real photo of a place is held to its must-not-show list even then.
      if (
        verdict.leaks &&
        !nameAside &&
        (!input.colourTargetPart || input.subject?.realPhoto)
      ) {
        const evidence = evidenceOf([verdict.readableText, verdict.reason]);
        // kk1230-brands-bomb (2026-12-30) paid to clean HERMES bags for the
        // answer Tiffany, and a box that was plain beige once cleaned.
        const without =
          !input.inGameSubject && input.subject?.realPicture
            ? this.read(raw, input, true)
            : null;
        const cleanable =
          without?.status === 'clear' &&
          verdict.recognisableWithoutName === true;
        return {
          status: 'leaks',
          ...(evidence ? { evidence } : {}),
          // What a text remover needs to know before it is paid: is the
          // leak written, and is this the subject at all.
          ...(typeof verdict.readableText === 'string'
            ? { hasReadableText: verdict.readableText.trim().length > 0 }
            : {}),
          ...(typeof verdict.depictsSubject === 'boolean'
            ? { depictsSubject: verdict.depictsSubject }
            : {}),
          ...(without ? { cleanable } : {}),
          ...(without && !cleanable
            ? {
                otherProblem:
                  without.evidence ??
                  (without.status === 'clear'
                    ? 'nothing tells what it is once its name is gone'
                    : 'the look did not answer everything asked'),
              }
            : {}),
        };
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
      // Asked before the framing and of a colour question too: a generated
      // or fan-made logo is not the logo, whatever else it gets right.
      if (!input.inGameSubject && input.subject?.realPicture) {
        const real = (REAL_PICTURE_MEDIA as readonly unknown[]).includes(
          verdict.medium,
        );
        if (
          !real ||
          typeof verdict.depictsSubject !== 'boolean' ||
          typeof verdict.recallsDisaster !== 'boolean'
        ) {
          return { status: 'unchecked' };
        }
        const refused = !verdict.depictsSubject
          ? `does not show ${input.subject.name}`
          : verdict.medium === 'ai-generated' || verdict.medium === 'redrawn'
            ? `not the real picture of ${input.subject.name} (${verdict.medium})`
            : null;
        if (refused) {
          const evidence = evidenceOf([refused, verdict.reason]);
          return { status: 'off-subject', ...(evidence ? { evidence } : {}) };
        }
        // A colour question has its own part to find and names its subject.
        if (!input.colourTargetPart) {
          const rule = input.subject.pictureRule?.trim();
          if (
            !(PICTURE_IDENTITIES as readonly unknown[]).includes(
              verdict.identity,
            ) ||
            !(PICTURE_VIEWS as readonly unknown[]).includes(
              verdict.subjectView,
            ) ||
            typeof verdict.rivalName !== 'string' ||
            typeof verdict.severalSubjects !== 'boolean' ||
            typeof verdict.placeNameShown !== 'string' ||
            (rule && typeof verdict.followsPictureRule !== 'boolean')
          ) {
            return { status: 'unchecked' };
          }
          const rival = verdict.rivalName.trim();
          const wrong = rival
            ? `another name is readable on it: ${rival}`
            : verdict.identity === 'different'
              ? `shows something other than the answer (${input.acceptedAnswers[0] ?? input.subject.name})`
              : verdict.identity === 'cannot-tell'
                ? `nothing in the picture confirms the answer (${input.acceptedAnswers[0] ?? input.subject.name})`
                : rule && verdict.followsPictureRule !== true
                  ? `not the picture this family asks for (${rule.slice(0, 120)})`
                  : verdict.severalSubjects
                    ? 'several different things that could each be the one asked about'
                    : verdict.subjectView !== 'clear'
                      ? `the subject is ${verdict.subjectView === 'blocked' ? 'partly covered or cut off' : 'hard to see'}`
                      : null;
          if (wrong) {
            const evidence = evidenceOf([wrong, verdict.reason]);
            return { status: 'off-subject', ...(evidence ? { evidence } : {}) };
          }
          // «DELICACIES OF MALAYSIA» over a shop, for the answer كوالالمبور
          // (trial 2026-12-30). A real place is never edited, so no cleaning.
          const placeName = verdict.placeNameShown.trim();
          if (placeName) {
            return {
              status: 'leaks',
              evidence: evidenceOf([
                `writing gives the place away: ${placeName}`,
                verdict.reason,
              ]),
              hasReadableText: true,
              depictsSubject: true,
              cleanable: false,
              otherProblem: 'a real place is shown as it was photographed',
            };
          }
        }
      }
      if (!input.inGameSubject && !input.colourTargetPart && input.subject) {
        // Asked and not answered is a look that did not finish.
        if (typeof verdict.depictsSubject !== 'boolean') {
          return { status: 'unchecked' };
        }
        if (!verdict.depictsSubject) {
          const evidence = evidenceOf([
            `does not show ${input.subject.name}`,
            verdict.reason,
          ]);
          return { status: 'off-subject', ...(evidence ? { evidence } : {}) };
        }
        const claimed = (CLAIMED_FRAMINGS as readonly unknown[]).includes(
          verdict.claimedFraming,
        )
          ? (verdict.claimedFraming as (typeof CLAIMED_FRAMINGS)[number])
          : null;
        const strictPart = input.subject.partFillsFrame === true;
        // With a detail template the picture says which part it shows: a
        // head or face, or one detail. Both are "part" to the rule below.
        const shownDetail =
          strictPart &&
          (DETAIL_FRAMINGS as readonly unknown[]).includes(verdict.shownFraming)
            ? (verdict.shownFraming as (typeof DETAIL_FRAMINGS)[number])
            : null;
        const shown = strictPart
          ? shownDetail === null
            ? null
            : shownDetail === 'whole'
              ? 'whole'
              : 'part'
          : (FRAMINGS as readonly unknown[]).includes(verdict.shownFraming)
            ? (verdict.shownFraming as (typeof FRAMINGS)[number])
            : null;
        const medium = (PICTURE_MEDIA as readonly unknown[]).includes(
          verdict.medium,
        )
          ? (verdict.medium as (typeof PICTURE_MEDIA)[number])
          : null;
        const requiredPart = asksRequiredPart(input.subject)
          ? input.subject.requiredPart?.trim()
          : undefined;
        const photo = input.subject.photographOnly === true;
        const species = photo ? input.subject.species?.trim() : undefined;
        const described = photo && Boolean(input.subject.description?.trim());
        const distinctiveOf = input.subject.distinctiveOf?.trim();
        // Every entry a known problem; anything else is a look that did not
        // answer the question asked.
        const sceneProblems =
          Array.isArray(verdict.sceneProblems) &&
          verdict.sceneProblems.every((entry) =>
            (PHOTO_SCENE_PROBLEMS as readonly unknown[]).includes(entry),
          )
            ? (verdict.sceneProblems as string[])
            : null;
        if (
          typeof verdict.overlaidText !== 'boolean' ||
          !claimed ||
          !shown ||
          (photo && (!medium || !sceneProblems)) ||
          (input.subject.realPhoto &&
            (!medium ||
              !(PLACE_IN_FRAME as readonly unknown[]).includes(
                verdict.placeInFrame,
              ))) ||
          (species && typeof verdict.showsSpecies !== 'boolean') ||
          (described && typeof verdict.descriptionMatches !== 'boolean') ||
          (strictPart &&
            (typeof verdict.namedPart !== 'string' ||
              typeof verdict.namedPartVisible !== 'boolean')) ||
          (requiredPart && typeof verdict.requiredPartVisible !== 'boolean') ||
          (distinctiveOf && typeof verdict.showsDistinctive !== 'boolean')
        ) {
          return { status: 'unchecked' };
        }
        // A watermark, an agency strip or a photographer's credit names no
        // answer, so the leak rule passes it; it is still not a picture to
        // put on a TV (animals/savanna round 1: dreamstime, Getty).
        if (verdict.overlaidText) {
          const evidence = evidenceOf([
            'text stamped on the photograph (watermark, credit or caption)',
            verdict.readableText,
            verdict.reason,
          ]);
          return { status: 'off-subject', ...(evidence ? { evidence } : {}) };
        }
        // The catalog asks for a real photograph; a generated picture, a
        // drawing or a render is not one, however clean.
        if (
          (input.subject.photographOnly || input.subject.realPhoto) &&
          medium !== 'photograph'
        ) {
          const evidence = evidenceOf([
            `not a real photograph (${medium})`,
            verdict.reason,
          ]);
          return { status: 'off-subject', ...(evidence ? { evidence } : {}) };
        }
        // The place itself, large enough to describe from a phone.
        if (input.subject.realPhoto && verdict.placeInFrame !== 'main') {
          const evidence = evidenceOf([
            `${input.subject.name} is ${verdict.placeInFrame === 'small' ? 'only a small part of the photo' : 'hard to see in the photo'}`,
            verdict.reason,
          ]);
          return { status: 'off-subject', ...(evidence ? { evidence } : {}) };
        }
        // A real photograph that is still no picture for a TV quiz about a
        // live animal: a zoo pen, a drone, a composite, a print mockup, a
        // book plate, a dead or bleeding animal (animals prod-1).
        if (sceneProblems && sceneProblems.length > 0) {
          const evidence = evidenceOf([
            `scene problems: ${sceneProblems.join(', ')}`,
            verdict.reason,
          ]);
          return { status: 'off-subject', ...(evidence ? { evidence } : {}) };
        }
        // The catalog's species, not a look-alike that answers to the same
        // Arabic word.
        if (species && verdict.showsSpecies !== true) {
          const evidence = evidenceOf([
            `the animal is not ${species}`,
            verdict.reason,
          ]);
          return { status: 'off-subject', ...(evidence ? { evidence } : {}) };
        }
        // A picture any shop could have taken is not a question about this
        // place or dish (Food, 2026-12-21).
        if (distinctiveOf && verdict.showsDistinctive !== true) {
          const evidence = evidenceOf([
            `nothing in the picture is distinctive of ${distinctiveOf}`,
            verdict.reason,
          ]);
          return { status: 'off-subject', ...(evidence ? { evidence } : {}) };
        }
        // A close-up is never the whole animal, whatever the description
        // claims (animals prod-1: a whole woodpecker passed as a close-up).
        if (input.subject.closeUp && !strictPart && shown === 'whole') {
          const evidence = evidenceOf([
            `a close-up of the ${input.subject.name} must not show the whole animal`,
            verdict.reason,
          ]);
          return { status: 'off-subject', ...(evidence ? { evidence } : {}) };
        }
        // One part must fill the frame: a whole head or face is a different,
        // easier picture than the one the template asks for.
        if (strictPart && shownDetail !== 'detail') {
          const evidence = evidenceOf([
            shownDetail === 'head'
              ? `the template asks for one part of the ${input.subject.name} filling the frame; the picture shows its whole head or face`
              : `the template asks for one part of the ${input.subject.name} filling the frame; the picture shows all of it`,
            verdict.reason,
          ]);
          return { status: 'off-subject', ...(evidence ? { evidence } : {}) };
        }
        // The part itself must be there (animals/wild round 3): a rhino
        // close-up of an eye and muddy skin is "detail", and passed as
        // `clear` for a description and a catalog that both named the horn.
        if (requiredPart && verdict.requiredPartVisible !== true) {
          const evidence = evidenceOf([
            `the close-up of the ${input.subject.name} must show ${requiredPart}; the picture does not`,
            verdict.reason,
          ]);
          return { status: 'off-subject', ...(evidence ? { evidence } : {}) };
        }
        if (strictPart) {
          const named =
            typeof verdict.namedPart === 'string'
              ? verdict.namedPart.trim()
              : '';
          if (named && verdict.namedPartVisible !== true) {
            const evidence = evidenceOf([
              `the description names the ${named}; the picture does not show it`,
              verdict.reason,
            ]);
            return { status: 'off-subject', ...(evidence ? { evidence } : {}) };
          }
        }
        // Everything else the description says of the animal must hold too:
        // the framing below only knows whole and part, so "flying" over a
        // standing owl and "above the water" over a crocodile on sand passed
        // (animals prod-1).
        if (described && verdict.descriptionMatches !== true) {
          const evidence = evidenceOf([
            `the description does not match the picture (${input.subject.description?.trim().slice(0, 120)})`,
            verdict.reason,
          ]);
          return { status: 'off-subject', ...(evidence ? { evidence } : {}) };
        }
        // The author's written claim of what the picture shows (D-116): a
        // head portrait is not "the whole body in frame", and a whole animal
        // is not "a close-up of its coat". Unstated framing claims nothing,
        // and one side of a place is as much of it as a photo can hold.
        if (
          claimed !== 'unstated' &&
          claimed !== shown &&
          !(input.subject.realPhoto && claimed === 'part')
        ) {
          const evidence = evidenceOf([
            claimed === 'whole'
              ? `the description says the whole ${input.subject.name} is in frame; the picture shows only part of it`
              : `the description says a close-up of part of ${input.subject.name}; the picture shows all of it`,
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
      return {
        status: 'clear',
        ...(input.subject?.realPhoto && readable
          ? { readableText: readable.slice(0, 300) }
          : {}),
      };
    } catch {
      return { status: 'unchecked' };
    }
  }

  /**
   * Compares a close-up of the part before and after the edit. Rejects an
   * edit that adds a logo or lettering (it would name the intruder), only
   * switches lights on or off, does not change the part's shape, or smears
   * the body around it. Never blocks when vision is unavailable.
   */
  async checkOddPieceEdit(
    input: OddPieceEditVisualCheckInput,
  ): Promise<OddPieceEditVisualCheck> {
    const unchecked: OddPieceEditVisualCheck = {
      status: 'unchecked',
      issues: [],
    };
    if (!this.provider || !this.isAvailable()) return unchecked;
    const model =
      this.config.get<string>(ENGINE_MEDIA_VISION_MODEL)?.trim() ||
      this.config.get<string>('ENGINE_QUALITY_MODEL')?.trim();
    if (!model || !input.originalBytes?.length || !input.editedBytes?.length) {
      return unchecked;
    }
    const before = await this.encodeBytesForVision(
      input.originalBytes,
      input.mimetype,
    );
    const after = await this.encodeBytesForVision(
      input.editedBytes,
      input.mimetype,
    );
    const reservationId = `${input.jobId}:media-vision:${input.reservationKey}`;
    try {
      await this.budget.reserve({
        reservationId,
        jobId: input.jobId,
        stage: 'media_vision',
        provider: this.config.get<string>('ENGINE_PROVIDER_NAME') ?? 'fake',
        model,
        expected: {
          promptTokens: VISION_HIGH_DETAIL_PROMPT_TOKENS * 2,
          maxOutputTokens: VISION_MAX_OUTPUT_TOKENS,
        },
      });
    } catch {
      return unchecked;
    }

    const part = input.intruderPartIdentity.replace(/-/g, ' ');
    const prompt = [
      `Image 1 is a close-up of the ${part} of a ${input.targetVehicleLabel}. Image 2 is the same close-up after an edit that was meant to give it the ${part} design of a ${input.intruderVehicleLabel}. Players will later try to spot the changed part by car knowledge alone.`,
      'Compare the two images and return JSON:',
      `- "originalDesign": describe the ${part} design in image 1 in a few words (outline, number and shape of slats/slots/bars, mesh pattern, light graphics, spoke count).`,
      `- "editedDesign": describe the ${part} design in image 2 the same way, from what you see, not from what the edit was meant to do.`,
      `- "partShapeChanged": true only if the two descriptions name clearly different designs that a car fan would notice at phone size (different outline, a different number or shape of slats, a different mesh, different light graphics, a different spoke pattern). The same design redrawn, sharpened or re-textured is NOT a change, and neither is a change to a different part (for example the lower intake under a grille).`,
      '- "onlyLightingChanged": true if the main difference is that lamps are switched on, off, brighter or dimmer, while their shape is about the same.',
      '- "originalBadges": list every emblem, logo, brand name or lettering visible anywhere in image 1, with its shape and place (for example "four interlocking rings above the plate"). "none" if there is none.',
      '- "editedBadges": list every emblem, logo, brand name or lettering visible anywhere in image 2 the same way, from what you see.',
      '- "addedLogoOrText": compare the two badge lists. True if image 2 has any badge or lettering that is not in image 1, or if a badge from image 1 changed shape, merged with another brand\'s emblem, became garbled or moved. Look closely at each emblem\'s exact shape: rings, a star, a propeller, a horse or a bowtie are different brands. Only the exact same badge in the same place is fine; a badge that disappeared is fine.',
      `- "damageOutsidePart": true if the body, bumper, plate or other parts around the ${part} look smeared, blurred, warped, doubled or cut in image 2.`,
      `- "visiblePatchOrSeam": true if image 2 shows a visible rectangle, block or square of different texture, a black or grey box, a hard seam, or a smeared or blurred strip on or around the ${part} (for example a leftover patch of the old design around the badge, or a smudged line along the hood edge). A clean, natural-looking part is false.`,
      '- "reason": one short sentence naming the deciding observation.',
    ].join('\n');

    let raw: string;
    try {
      const response = await this.provider.generateText({
        model,
        prompt,
        images: [before, after],
        imageDetail: 'high',
        responseSchema: ODD_PIECE_EDIT_VISION_SCHEMA as unknown as Record<
          string,
          unknown
        >,
        omitTemperature: true,
        reasoningEffort: null,
        maxOutputTokens: VISION_MAX_OUTPUT_TOKENS,
        timeoutMs: 30_000,
      });
      raw = response.text;
      await this.budget.settle({ reservationId, usage: response.usage });
    } catch (error) {
      const rejected =
        (error as { definitelyNotBilled?: unknown })?.definitelyNotBilled ===
        true;
      await this.budget
        .settle({
          reservationId,
          ...(rejected ? { providerRejected: true } : { timedOut: true }),
        })
        .catch(() => undefined);
      return unchecked;
    }

    try {
      const verdict = JSON.parse(raw) as Record<string, unknown>;
      const flags = [
        'partShapeChanged',
        'onlyLightingChanged',
        'addedLogoOrText',
        'damageOutsidePart',
        'visiblePatchOrSeam',
      ] as const;
      if (flags.some((key) => typeof verdict[key] !== 'boolean')) {
        return unchecked;
      }
      const issues: string[] = [];
      if (verdict.addedLogoOrText) issues.push('added logo or text');
      if (verdict.onlyLightingChanged) issues.push('only the lighting changed');
      if (!verdict.partShapeChanged) issues.push('part shape not changed');
      if (verdict.damageOutsidePart) issues.push('damage around the part');
      if (verdict.visiblePatchOrSeam)
        issues.push('visible patch or seam on the part');
      const reason =
        typeof verdict.reason === 'string'
          ? verdict.reason.trim().slice(0, 300)
          : undefined;
      return {
        status: issues.length === 0 ? 'clear' : 'rejected',
        issues,
        ...(reason ? { reason } : {}),
      };
    } catch {
      return unchecked;
    }
  }

  /**
   * Verifies a candidate original photo for Cars Odd Piece before any paid
   * segmentation or editing call. Uses the same AI provider, vision model,
   * budget reservation/settlement, and JSON schema pattern as `check()`, with
   * `high` image detail so vehicle generation and small parts can be judged.
   */
  async checkOddPieceOriginal(
    input: OddPieceOriginalVisualCheckInput,
  ): Promise<MediaVisualCheck> {
    if (!this.provider || !this.isAvailable()) return { status: 'unchecked' };
    const model =
      this.config.get<string>(ENGINE_MEDIA_VISION_MODEL)?.trim() ||
      this.config.get<string>('ENGINE_QUALITY_MODEL')?.trim();
    if (!model) return { status: 'unchecked' };
    if (!input.imageBytes || input.imageBytes.length === 0) {
      return { status: 'unchecked' };
    }

    const imageForVision = await this.encodeBytesForVision(
      input.imageBytes,
      input.imageMimetype,
    );

    const reservationId = `${input.jobId}:media-vision:${input.reservationKey}`;
    try {
      await this.budget.reserve({
        reservationId,
        jobId: input.jobId,
        stage: 'media_vision',
        provider: this.config.get<string>('ENGINE_PROVIDER_NAME') ?? 'fake',
        model,
        expected: {
          promptTokens: VISION_HIGH_DETAIL_PROMPT_TOKENS,
          maxOutputTokens: VISION_MAX_OUTPUT_TOKENS,
        },
      });
    } catch {
      return { status: 'unchecked' };
    }

    let raw: string;
    try {
      const response = await this.provider.generateText({
        model,
        prompt: this.oddPieceOriginalPrompt(input),
        images: [imageForVision],
        imageDetail: 'high',
        responseSchema: ODD_PIECE_ORIGINAL_VISION_SCHEMA as unknown as Record<
          string,
          unknown
        >,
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

    if (typeof raw !== 'string' || !raw.trim()) return { status: 'unchecked' };
    try {
      const verdict = JSON.parse(raw) as {
        showsTargetVehicle?: unknown;
        generationMatches?: unknown;
        viewMatches?: unknown;
        partVisible?: unknown;
        partFrameShare?: unknown;
        targetIsMainSubject?: unknown;
        revealingText?: unknown;
        partBoxes?: unknown;
        badgeBoxes?: unknown;
        reason?: unknown;
      };
      if (
        typeof verdict.showsTargetVehicle !== 'boolean' ||
        !(
          typeof verdict.generationMatches === 'boolean' ||
          verdict.generationMatches === 'unsure'
        ) ||
        typeof verdict.viewMatches !== 'boolean' ||
        typeof verdict.partVisible !== 'boolean' ||
        typeof verdict.partFrameShare !== 'number' ||
        !Number.isFinite(verdict.partFrameShare) ||
        verdict.partFrameShare < 0 ||
        verdict.partFrameShare > 1 ||
        typeof verdict.targetIsMainSubject !== 'boolean' ||
        typeof verdict.revealingText !== 'boolean'
      ) {
        return { status: 'unchecked' };
      }

      const oddPieceCheck: OddPieceOriginalVisualCheckDetails = {
        showsTargetVehicle: verdict.showsTargetVehicle,
        generationMatches: verdict.generationMatches,
        viewMatches: verdict.viewMatches,
        partVisible: verdict.partVisible,
        partFrameShare: verdict.partFrameShare,
        targetIsMainSubject: verdict.targetIsMainSubject,
        revealingText: verdict.revealingText,
        partBoxes: sanitizeNormalizedBoxes(verdict.partBoxes),
        badgeBoxes: sanitizeNormalizedBoxes(verdict.badgeBoxes).slice(0, 4),
      };
      const reason =
        typeof verdict.reason === 'string'
          ? verdict.reason.trim().slice(0, 300)
          : '';

      const accepted =
        oddPieceCheck.showsTargetVehicle &&
        oddPieceCheck.generationMatches !== false &&
        oddPieceCheck.viewMatches &&
        oddPieceCheck.partVisible &&
        oddPieceCheck.partFrameShare >= ODD_PIECE_MIN_PART_FRAME_SHARE &&
        oddPieceCheck.targetIsMainSubject &&
        !oddPieceCheck.revealingText;

      if (accepted) {
        return {
          status: 'clear',
          ...(reason ? { evidence: reason } : {}),
          oddPieceCheck,
        };
      }

      const issues: string[] = [];
      if (!oddPieceCheck.showsTargetVehicle) issues.push('wrong vehicle');
      if (oddPieceCheck.generationMatches === false) {
        issues.push('wrong generation');
      }
      if (!oddPieceCheck.viewMatches) issues.push('wrong view');
      if (!oddPieceCheck.partVisible) {
        issues.push('part not visible');
      } else if (
        oddPieceCheck.partFrameShare < ODD_PIECE_MIN_PART_FRAME_SHARE
      ) {
        issues.push(
          `part too small (${(oddPieceCheck.partFrameShare * 100).toFixed(1)}%)`,
        );
      }
      if (!oddPieceCheck.targetIsMainSubject) {
        issues.push('target not main subject');
      }
      if (oddPieceCheck.revealingText) issues.push('revealing text');

      const evidence = [issues.join(', '), reason]
        .filter(Boolean)
        .join(' — ')
        .slice(0, 300);

      return {
        status:
          oddPieceCheck.revealingText && oddPieceCheck.showsTargetVehicle
            ? 'leaks'
            : 'off-subject',
        ...(evidence ? { evidence } : {}),
        oddPieceCheck,
      };
    } catch {
      return { status: 'unchecked' };
    }
  }

  /**
   * Tags an owner-imported car photograph for the `vehicle-photo` media
   * library using the same vision provider, high detail, JSON schema, and
   * `EngineBudgetService` reservation/settlement pattern as
   * `checkOddPieceOriginal`.
   */
  async tagVehiclePhoto(
    bytes: Buffer,
    mimetype: string,
    scope: VehiclePhotoTagScope,
  ): Promise<VehiclePhotoTagResult> {
    const unavailable = (
      reason: string,
      budgetExceeded = false,
    ): VehiclePhotoTagResult => ({
      status: 'unavailable',
      make: '',
      model: '',
      generation: null,
      yearFrom: null,
      yearTo: null,
      identityKey: '',
      view: null,
      visibleParts: [],
      isSingleCarMainSubject: false,
      revealingText: false,
      reason,
      ...(budgetExceeded ? { budgetExceeded: true } : {}),
    });

    if (!this.provider || !this.isAvailable()) {
      return unavailable('Vision tagging is disabled or unavailable');
    }
    const model =
      this.config.get<string>(ENGINE_MEDIA_VISION_MODEL)?.trim() ||
      this.config.get<string>('ENGINE_QUALITY_MODEL')?.trim();
    if (!model) {
      return unavailable('Vision model is not configured');
    }
    if (!bytes || bytes.length === 0) {
      return unavailable('Image bytes are empty');
    }

    const imageForVision = await this.encodeBytesForVision(bytes, mimetype);
    const reservationId = `${scope.jobId}:media-vision:${scope.reservationKey}`;

    try {
      await this.budget.reserve({
        reservationId,
        jobId: scope.jobId,
        stage: 'media_vision',
        provider: this.config.get<string>('ENGINE_PROVIDER_NAME') ?? 'fake',
        model,
        expected: {
          promptTokens: VISION_HIGH_DETAIL_PROMPT_TOKENS,
          maxOutputTokens: VISION_MAX_OUTPUT_TOKENS,
        },
      });
    } catch (error) {
      if (error instanceof BudgetExceededError) {
        return unavailable(`Budget exceeded: ${error.message}`, true);
      }
      return unavailable(
        error instanceof Error ? error.message : 'Budget reservation failed',
      );
    }

    let raw: string;
    try {
      const response = await this.provider.generateText({
        model,
        prompt: this.vehiclePhotoTagPrompt(),
        images: [imageForVision],
        imageDetail: 'high',
        responseSchema: VEHICLE_PHOTO_TAG_SCHEMA as unknown as Record<
          string,
          unknown
        >,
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
      return unavailable('Vision tagging call failed');
    }

    if (typeof raw !== 'string' || !raw.trim()) {
      return unavailable('Vision model returned empty output');
    }

    try {
      const parsed = JSON.parse(raw) as {
        make?: unknown;
        model?: unknown;
        generation?: unknown;
        yearFrom?: unknown;
        yearTo?: unknown;
        view?: unknown;
        visibleParts?: unknown;
        isSingleCarMainSubject?: unknown;
        revealingText?: unknown;
        reason?: unknown;
      };
      if (
        typeof parsed.isSingleCarMainSubject !== 'boolean' ||
        typeof parsed.revealingText !== 'boolean'
      ) {
        return unavailable('Vision model returned malformed tagging fields');
      }

      const make = typeof parsed.make === 'string' ? parsed.make.trim() : '';
      const carModel =
        typeof parsed.model === 'string' ? parsed.model.trim() : '';
      const generation =
        typeof parsed.generation === 'string' && parsed.generation.trim()
          ? parsed.generation.trim()
          : null;
      const parseYear = (v: unknown): number | null =>
        typeof v === 'number' && Number.isInteger(v) && v >= 1900 && v <= 2100
          ? v
          : null;
      let yearFrom = parseYear(parsed.yearFrom);
      let yearTo = parseYear(parsed.yearTo);
      if (yearFrom !== null && yearTo !== null && yearFrom > yearTo) {
        [yearFrom, yearTo] = [yearTo, yearFrom];
      }

      const view = isValidVehiclePhotoView(parsed.view) ? parsed.view : null;
      const visibleParts = normalizeVisibleParts(
        Array.isArray(parsed.visibleParts) ? parsed.visibleParts : [],
      );
      const identityKey = buildVehicleIdentityKey(make, carModel, generation);
      const rawReason =
        typeof parsed.reason === 'string'
          ? parsed.reason.trim().slice(0, 300)
          : '';

      const issues: string[] = [];
      if (!parsed.isSingleCarMainSubject) {
        issues.push('not a single car main subject');
      }
      if (parsed.revealingText) {
        issues.push('revealing text or watermark');
      }
      if (!make || !carModel || !identityKey) {
        issues.push('car could not be identified');
      }
      if (!view) {
        issues.push('camera view could not be classified');
      }

      if (issues.length > 0) {
        const reason = [issues.join(', '), rawReason]
          .filter(Boolean)
          .join(' — ')
          .slice(0, 300);
        return {
          status: 'rejected',
          make,
          model: carModel,
          generation,
          yearFrom,
          yearTo,
          identityKey,
          view,
          visibleParts,
          isSingleCarMainSubject: parsed.isSingleCarMainSubject,
          revealingText: parsed.revealingText,
          reason: reason || 'Photo rejected by vision tagging',
        };
      }

      return {
        status: 'tagged',
        make,
        model: carModel,
        generation,
        yearFrom,
        yearTo,
        identityKey,
        view,
        visibleParts,
        isSingleCarMainSubject: true,
        revealingText: false,
        reason: rawReason || 'Tagged successfully',
      };
    } catch {
      return unavailable('Vision model returned unparseable JSON');
    }
  }

  private vehiclePhotoTagPrompt(): string {
    return [
      'You are cataloguing a photograph for an automotive visual quiz media library ("Cars Odd Piece").',
      'Inspect the photograph carefully and return JSON with these fields:',
      '- "isSingleCarMainSubject": true ONLY if this is a real-world photograph of ONE real car (or its cabin interior) as the clear main subject. False for CGI/renders/drawings/toys/diecast/video-game screenshots, multi-car lineups or collages, distant cars, or non-car photos.',
      FACTORY_TEXT_RULE,
      '- "make": canonical English manufacturer name (e.g. "Ford", "BMW", "Chevrolet", "Mercedes-Benz", "Toyota"). Empty string "" if you cannot reliably identify the car.',
      '- "model": canonical English model name (e.g. "F-150", "M4", "Corvette", "C63", "Land Cruiser"). Empty string "" if unknown.',
      '- "generation": canonical generation code or label if identifiable (e.g. "13th gen", "C7", "G82", "S550", "W205", "300"), or null if unsure.',
      '- "yearFrom": integer start model year for this generation/facelift (e.g. 2015), or null if unsure.',
      '- "yearTo": integer end model year for this generation/facelift (e.g. 2020), or null if unsure.',
      '- "view": one of "exterior-front", "exterior-rear", "exterior-side", "interior-cockpit", or null if not a car view. For three-quarter shots, pick the dominant end ("exterior-front" for front three-quarter, "exterior-rear" for rear three-quarter); use "exterior-side" only for a pure side profile; use "interior-cockpit" only when the camera is inside the cabin.',
      `- "visibleParts": array of part keys from [${VEHICLE_PHOTO_VISIBLE_PARTS.join(', ')}] that are clearly visible, unobstructed, and large enough to edit (each occupying at least 2% of the total image frame area). Exclude parts that are cropped out, hidden, or tiny.`,
      '- "reason": one short sentence explaining the identification or rejection.',
    ].join('\n');
  }

  private oddPieceOriginalPrompt(
    input: OddPieceOriginalVisualCheckInput,
  ): string {
    const viewDesc = ODD_PIECE_VIEW_DESCRIPTIONS[input.viewType];
    const partLabel = input.partDescription?.trim()
      ? `${input.intruderPartIdentity} (${input.partDescription.trim()})`
      : input.intruderPartIdentity;
    const viewRule =
      input.viewType === 'interior-cockpit'
        ? `- "viewMatches": true ONLY if the camera is strictly inside the cabin matching ${input.viewType} (${viewDesc}). Exterior shots or views looking through a window from outside are false.`
        : `- "viewMatches": true if the camera angle matches ${input.viewType} (${viewDesc}). Accept allowed three-quarter views whenever the target part (${partLabel}) is clearly visible.`;
    return [
      'You are checking whether a candidate photograph is suitable as the authentic base image for a Cars "Odd Piece" visual quiz question.',
      `Target vehicle: ${input.targetVehicleLabel} (identity: ${input.targetVehicleIdentity})`,
      `Required viewType: ${input.viewType} — ${viewDesc}`,
      `Required target part to edit later: ${partLabel}`,
      'Inspect the photograph carefully and return JSON with these fields:',
      '- "showsTargetVehicle": true ONLY if the photograph clearly shows this target vehicle (make and model). False if it shows a different vehicle, a museum/building/room, a landscape, an unrelated object, or you cannot tell.',
      '- "generationMatches": true if the vehicle generation/model-year era matches the target vehicle identity/label; false if it is clearly a different generation or era (for example a classic 1969 model instead of a 2016 model); "unsure" if you cannot tell the exact generation.',
      viewRule,
      `- "partVisible": true ONLY if the target part (${partLabel}) is clearly visible, unobstructed, and inside the frame.`,
      ...(input.intruderPartIdentity === 'wheel-rim'
        ? [
            '  For wheel-rim: true ONLY if the rim face (its spoke design) of at least one wheel is clearly seen from the side or a three-quarter angle. A straight-on front or rear shot where the wheels show mostly as tyre edges is false.',
          ]
        : []),
      `- "partFrameShare": estimated fraction (0 to 1) of the total image area occupied by the target part (for example 0.08 for 8% of the frame; 0 if hidden or barely visible in the distance).`,
      '- "targetIsMainSubject": true if the target vehicle (or its cockpit interior) is the clear main subject of the photo; people, spectators, buildings, or other cars in the background are acceptable. False ONLY if another vehicle competes for attention, it is a multi-car lineup/collage, or the target vehicle is distant or not the main subject.',
      FACTORY_TEXT_RULE,
      `- "partBoxes": one tight box per visible instance of the target part (${partLabel}) — each headlight, each taillight, each wheel rim — as {x, y, width, height} fractions of the image width and height, x/y at the top-left corner. Box only the part itself, never the bumper, body panel or the whole car. Empty array if the part is not visible.`,
      `- "badgeBoxes": up to 4 tight boxes, one around each of the target car's own badges, emblems or wordmarks that sit on, inside or close to the ${partLabel} (for example the logo in the middle of a grille, or the emblem and model lettering between or above the taillights), in the same fractions. Empty array if there is no badge on or near the part.`,
      '- "reason": one short sentence explaining the deciding observation.',
    ].join('\n');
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
              ...(listedAnimeRules(input.inGameSubject) ?? [
                `Set "depictsSubject" to true only if the picture clearly shows ${input.inGameSubject.name} as its main subject${input.inGameSubject.description ? ', as described above' : ''}. A different character, place, or organization, a group shot where the target character is not clearly the focus, a kanji/symbol alone, a stat chart, or a picture where you cannot tell is false.`,
                `Set "inGame" to true only if the picture is authentic ${input.inGameSubject.title} anime imagery: an episode frame/screenshot, official anime character render/portrait, or official anime key art.`,
                `Set "inGame" to false for anything that is NOT authentic anime imagery: real-life cosplay (a real human wearing a costume at a convention or photoshoot), a stat chart or radar hexagon infographic, an isolated kanji/emblem SVG, a real-world photograph (vehicles, statues, people, buildings), traditional woodblock/historical paintings, physical toys/figures/merchandise, fan art in a noticeably different style, or a frame from another anime.`,
              ]),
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
      ...(!input.inGameSubject && !input.colourTargetPart && input.subject
        ? [
            `The picture is meant to show: ${input.subject.name}${input.subject.nameAr ? ` (${input.subject.nameAr})` : ''}.${input.subject.description ? ` As its author described it: ${input.subject.description}` : ''} The question above tells you what kind of thing that is.`,
            'Set "depictsSubject" to false only if the picture clearly shows a different kind of thing: something else that merely shares the name (the planet Mars for the Mars chocolate bar, a city for a dish named after it), a real person\'s portrait when the subject is a product, a mascot, a dish or a logo, a building, map, chart, document or landscape when the subject is an object, or a plainly different dish, product, animal or object.',
            input.subject.realPicture
              ? 'Otherwise set it to true. Whether it is the right one of its kind is asked separately, in "identity".'
              : 'Otherwise set it to true. You are not asked to prove identity: a person you cannot name, a crest you do not recognise, or a dish or product that could well be the one named is true. Loose ingredients or packaging alone are true only if the subject is itself an ingredient or a packaged product.',
            'Set "overlaidText" to true if anything was stamped on top of the photograph after it was taken, wherever it sits and however faint or translucent: a watermark or stock-agency name or logo (for example dreamstime, Getty Images, iStock, Shutterstock, Alamy), an agency or credit strip, a photographer credit or copyright line, an image ID number, a website address, or a caption bar. Look across the whole picture, the middle included, for faint repeated or diagonal marks. Writing that is part of the scene itself (a sign, a shirt, a product label, a badge) is false.',
            `Set "claimedFraming" from the author's description only: "whole" if it says the whole ${input.subject.name} is inside the frame (the whole body, the whole object, a full photo), "part" if it says a close-up or one part of it, "unstated" if it says neither${input.subject.description ? '' : ' (no description was given, so "unstated")'}.`,
            ...(input.subject.closeUp && !input.subject.partFillsFrame
              ? [
                  `This picture is for a close-up question: it must show one part of the ${input.subject.name} up close, never the whole animal.`,
                ]
              : []),
            input.subject.partFillsFrame
              ? `Set "shownFraming" from the picture: "whole" if the ${input.subject.name} is shown entire, at most its feet, tail tips or edges cut by the frame; "head" if the whole head or the whole face is visible (a head or head-and-shoulders portrait, a face with both eyes or the eye, ear and muzzle together); "detail" only if one part or patch fills most of the frame and the whole head or face is NOT visible (a patch of coat pattern, a horn on the snout, the tip of a trunk, a pouch).`
              : `Set "shownFraming" from the picture: "whole" if the ${input.subject.name} is shown entire, at most its feet, tail tips or edges cut by the frame; "part" if it shows only a part of it (a head or head-and-shoulders portrait, a face, a patch of skin, a single feature).`,
            ...(input.subject.partFillsFrame
              ? [
                  `Set "namedPart" from the author's description only: the one body part or feature it says the close-up shows, in a few English words (for example "horn", "trunk tip", "joey in the pouch", "paw holding bamboo", "neck stripes", "teeth"); empty string if it names none${input.subject.description ? '' : ' (no description was given, so empty)'}.`,
                  'Set "namedPartVisible" from the picture: true only if that exact part is clearly visible in this picture. An eye, an eyelid, eyelashes, wrinkled or muddy skin, or bare hide is NOT a horn, a trunk, a tusk, a pouch, a paw or a mouth of teeth: if the description names one of those and the picture shows only an eye or skin, it is false. True when "namedPart" is empty.',
                ]
              : []),
            ...(asksRequiredPart(input.subject)
              ? [
                  `Set "requiredPartVisible" from the picture: true only if it clearly shows ${input.subject.requiredPart?.trim()}. Anything else of the ${input.subject.name} (an eye, skin, its head when the part is elsewhere, the whole animal small in the frame, another part) is false.`,
                ]
              : []),
            ...(input.subject.distinctiveOf?.trim()
              ? [
                  `The question asks players to name ${input.subject.distinctiveOf.trim()} from this picture alone, without reading anything. Set "showsDistinctive" to true only if the picture shows something a regular customer would recognise as distinctive of it: its own signature item as it serves it, its packaging or cup design, its interior or its storefront style. A generic item any shop or kitchen could serve (a plain scoop of ice cream, a plain glazed doughnut, plain fried chicken, a plain burger or pizza), a bare logo or emblem on its own, a name sign, or a picture where you cannot tell is false.`,
                ]
              : []),
            ...(input.subject.realPhoto
              ? [
                  'This must be a real camera photograph of the place itself. Set "medium" to "photograph" only for that. Set "ai-generated" for a picture made by an image generator, even a photorealistic one; "illustration" for a drawing, a painting, an engraving, a map, a flag, a plan or a scanned print; "render" for a 3D image, a scale model or a screenshot. When unsure between a real photograph and a generated one, do not choose "photograph".',
                  `Players see this photo on a phone, about as wide as a hand, and must recognise and describe the place from it. Set "placeInFrame" to "main" only if ${input.subject.name} is what the photo is obviously of: the eye goes to it first, and its shape is clear at that size. It may be cropped, seen from inside or above, full of people, or lit at night; a square, a street, a market, a bay or a mountain that fills the view is "main". Set "small" if it is only a small part of a wider view: a city skyline or a coast with it somewhere in the distance, or a person, a car or another building in front as the real subject. Set "hard-to-see" if fog, darkness, glare, blur, scaffolding or something in front of it hides its shape.`,
                  ...(input.subject.writingByList
                    ? []
                    : [
                        'Set "leaks" to true as well if any writing in the picture names the place, its city or its country, in any language or script.',
                      ]),
                ]
              : []),
            ...(input.subject.photographOnly
              ? [
                  'Set "medium" to "photograph" only for a real camera photograph of a real scene. Set "ai-generated" for a picture made by an image generator, even a photorealistic one: look for anatomy that does not add up (legs, hooves, paws, toes or eyes that differ from each other or do not match the animal), waxy or painted-looking fur, skin or lips, impossibly clean HDR colour, and a background that melts or repeats. Set "illustration" for a drawing, painting, engraving, cartoon or scanned book plate, and "render" for a 3D or CGI image or a toy or model. When unsure between a real photograph and a generated one, do not choose "photograph".',
                  [
                    'This must be a photograph of a live animal in its own surroundings. List in "sceneProblems" every one of these you can see anywhere in the picture, background and edges included; an empty list only if there is none:',
                    '"enclosure": any part of a zoo, farm or captive setting: cage or wire mesh (even faint or out of focus), a fence, gate or pen, concrete kerbs or paving, a painted or artificial rock wall, ropes or climbing frames, aquarium or vivarium glass, its edge, frame or reflection;',
                    '"human-made-object": a person or part of one, a hand, a drone, a vehicle, a building, a feeder, a sign or other human-made object (a boat far off on the horizon of a sea photo does not count);',
                    '"composite": two or more photographs put together: panels, a collage, a dividing line, a picture in a picture, the same animal shown twice;',
                    '"product-mockup": the picture shown as a product: a canvas or framed print, a poster, a mug or phone case, a shop mockup with the print\'s edge, shadow, wall or frame visible;',
                    '"black-and-white-or-old-print": black and white, sepia, a faded old slide or print, a scanned book or magazine page;',
                    '"edited-colours": colours pushed far from daylight: an unnatural tinted background, neon or posterised colour;',
                    '"dead-or-handled": a dead animal, a carcass, raw meat or seafood, a dish, taxidermy or a museum specimen, an animal held in hands, caught or tied;',
                    '"blood-or-injury": blood, a fresh wound, a raw cut or an injury;',
                    '"several-animals": two or more animals clearly visible as subjects (one far off and blurred in the background does not count).',
                  ].join(' '),
                  ...(input.subject.species?.trim()
                    ? [
                        `The animal must be this species, as the catalogue names it: ${input.subject.species.trim()}. Set "showsSpecies" to true only if the animal shown is that species. A different species or genus is false even when it looks alike or shares a word of the name: the American sidewinder rattlesnake (Crotalus cerastes) is not the horned viper Cerastes cerastes, a land tortoise with a domed shell is not a sea turtle, an Asian forest or emperor scorpion is not a fat-tailed Androctonus.${input.sourceTitle?.trim() ? ` The file is titled "${input.sourceTitle.trim().slice(0, 200)}": if that title names a different species or animal, it is false.` : ''}`,
                      ]
                    : []),
                  ...(input.subject.description?.trim()
                    ? [
                        'Set "descriptionMatches" to true only if everything the author\'s description says about the animal\'s pose, action and setting is true of this picture: "flying" needs the animal in the air, not standing or perched; "on sand" needs sand; "above the water" needs water. False if any of it is contradicted by the picture.',
                      ]
                    : []),
                ]
              : []),
          ]
        : []),
      ...(!input.inGameSubject && input.subject?.realPicture
        ? [
            ...(input.colourTargetPart
              ? [
                  `The picture is meant to show: ${input.subject.name}${input.subject.nameAr ? ` (${input.subject.nameAr})` : ''}. Set "depictsSubject" to false if it clearly shows something else: another brand's logo, another app, another product.`,
                ]
              : []),
            'This must be the real thing as it really looks. Set "medium" to "photograph" for a camera photograph of the real thing. Set "official-picture" for the picture its own maker or publisher put out: the logo or app icon itself as a flat graphic, a standard symbol, a press picture or product render, a space agency\'s image, a frame from the series. Set "ai-generated" for a picture made by an image generator, even a photorealistic one: garbled lettering, details that melt or repeat, a product that does not add up. Set "redrawn" for anyone else\'s version of it: fan art, a restyled, parody or look-alike logo, a hand drawing, a clip-art copy, a toy, a counterfeit. When unsure between the real one and a copy, choose "redrawn".',
            'Set "recallsDisaster" to true if the picture shows, or plainly recalls to an ordinary viewer, an attack, a crash, a war or a disaster that hurt people: wreckage, a burning or bombed building, casualties, a memorial to one, or a place, building or vehicle now known mainly for one, even photographed on a calm day before it (the twin towers of the old World Trade Center in any New York picture, however small; the Chernobyl reactor). False for everything ordinary: New York or any other city as it is today, a plane flying or parked, a war-free military vehicle, and a volcano, a tornado or lightning shown as a sight of nature with no ruins or victims.',
            ...(input.colourTargetPart
              ? []
              : [
                  'Set "placeNameShown" only when the accepted answer is a place (a city, a country, an airport, a landmark, a planet): copy the writing, read anywhere in the picture, that names it, its city, its country or nationality, its airport or its national airline, in any language, small signs and shops in the background included ("DELICACIES OF MALAYSIA" when the answer is Kuala Lumpur). This counts even where "leaks" is false. Empty string if there is none, if the writing names only other places, or if the answer is not a place.',
                  ...(input.sourceTitle?.trim()
                    ? [
                        `The page it was found on describes it as "${input.sourceTitle.trim().slice(0, 400)}". Use that as a hint only: where the title and the picture disagree, the picture decides.`,
                      ]
                    : []),
                  'Set "identity" by comparing the picture with the accepted answers: "confirmed" only if what you see (its own colours, emblem, shape, design, or what a symbol stands for) or an agreeing title shows it is the accepted answer; "different" if it belongs to another brand, product, app, place or meaning (an orange Hermès bag when the answer is Chanel); "cannot-tell" if it could as well be another one.',
                  'Set "rivalName" to the name of a different brand, product, app or place written on the thing itself or labelling it (for example "HERMES" on a bag whose answer is Chanel); empty string if there is none. A sign or shop in the background is not one.',
                  'Set "recognisableWithoutName" to true only if a player could still tell it is the accepted answer with every written name painted over, by its own colour, pattern, emblem or shape (a plain robin-egg blue Tiffany bag); false if only the name tells it apart (a plain beige box).',
                  'Set "severalSubjects" to true if the picture holds two or more different things that the question could each be about, so a player cannot tell which one is meant: a sheet of several symbols, a collage, two different devices. Many copies or boxes of one brand, or a shop full of people, is false.',
                  'Set "subjectView" to "blocked" if anything lies in front of the thing asked about or a part needed to recognise it is cut off (a screen half hidden behind cloth), "unclear" if haze, darkness, glare or blur hides its shape, otherwise "clear".',
                  ...(input.subject.pictureRule?.trim()
                    ? [
                        `This question family asks for exactly this kind of picture: ${input.subject.pictureRule.trim()} Set "followsPictureRule" to true only if this picture is that kind and its main subject is the thing the question asks about. An advert render or a painted toy is not an X-ray; the phone itself is not its charger. Do not count the accepted answer's own written name against it: "leaks" already reports that. Instructions there about how to word the question do not concern you.`,
                      ]
                    : []),
                ]),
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
