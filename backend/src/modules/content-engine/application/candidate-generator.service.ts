import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import { withDistinctAcceptedAnswers } from '../domain/accepted-answers';
import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { createHash } from 'crypto';
import { Model } from 'mongoose';
import { AiProvider } from '../../ai-agent/domain/ai-provider.interface';
import {
  AmbiguousProviderOutcomeError,
  ENGINE_AI_PROVIDER,
  GENERATION_REQUEST_TIMEOUT_MS,
  LeaseLostError,
  outputTokensExhaustion,
  ProviderOutputTokensExhaustedError,
  providerEvidenceOf,
} from '../domain/content-engine.constants';
import {
  DEFAULT_GENERATION_TEMPERATURE,
  GenerationSpecification,
  MAX_BATCH_GUIDANCE_LENGTH,
  MECHANIC_ANSWER_MODES,
  PROMPT_VERSIONS,
  RYO_REQUESTED_DIFFICULTIES,
  RyoRequestedDifficulty,
  buildGenerationSpecification,
  normalizeBatchGuidance,
  resolveEffectiveRyoDifficultyTargets,
  resolveGenerationTemperature,
  resolveMaxBatchSize,
  resolveOmitTemperature,
  resolveOutputTokensPerCandidate,
  resolveReasoningEffort,
  resolveRequestedDifficulty,
  resolveRyoMixedDifficultyTargets,
  generationMaxOutputTokens,
  generationModelFor,
  GeneratorAnswerMode,
  generatorAnswerModeFor,
  promptVersionFor,
  validateTargetCount,
} from '../domain/generation-specification';
import {
  BOMB_SLUG,
  FIRST_NOTE_MAX_BID_SECONDS,
  FIRST_NOTE_SLUG,
  MARHALA_OPTION_COUNT,
  MARHALA_SLUG,
  MOVING_XO_SLUG,
  QASSA_ATHAR_SLUG,
  TRAVEL_CALL_SLUG,
} from '../../world-content/domain/world-content.constants';
import {
  QASSA_ATHAR_CANDIDATE_SCHEMA,
  QASSA_ATHAR_TASK_GUIDANCE,
  qassaAtharAcceptedAnswers,
  qassaAtharFactualClaims,
  qassaAtharPayloadOf,
  readQassaAtharProposal,
} from '../domain/qassa-athar-authoring';
import { CLOSEST_VOICE_MIMIC_DEFAULT_MAX_RECORD_SECONDS } from '../../world-content/domain/world-content.types';
import { isMarhalaDifficulty } from '../../world-content/domain/marhala-content.policy';
import { bombMaxAnswers } from '../../world-content/domain/bomb-content.policy';
import { withDrawTags } from '../../world-content/domain/draw-tags';
import { withSubjectPresentation } from '../../world-content/domain/subject-presentation';
import { TEXT_CARD_MAX_LENGTH } from '../domain/bomb-text-card';
import {
  FIRST_NOTE_AUDIO_SLOT,
  bombTextCardText,
  isBombTextCard,
} from '../domain/media-requirements';
import {
  BOMB_IMAGE_KINDS,
  BombImageKind,
  CandidateMediaIntent,
  CandidateAudioIntent,
  withCatalogAudioSource,
} from '../domain/candidate-media-intent';
import { EngineCandidateDocument } from '../schemas/engine-candidate.schema';
import { ResolvedAuthoringContext } from './authoring-context.service';
import {
  type ComposedCandidate,
  ComposedVisualService,
} from './composed-visual.service';
import { FcCardQuestionService } from './fc-card-question.service';
import { SourcedNumberQuestionService } from './sourced-number-question.service';
import { BombPictureService } from './bomb-picture.service';
import type { BombPicturePlan } from '../domain/bomb-pictures';
import {
  SongLengthQuestionService,
  isSongLengthSlot,
  type SongLengthPlan,
} from './song-length-question.service';
import {
  LaTahriqhaDishService,
  LaTahriqhaDishUnavailableError,
} from './la-tahriqha-dish.service';
import { COUNTRY_FLAG_FAMILY } from '../domain/composed-country-flags';
import { isLaTahriqhaDishFamily } from '../domain/la-tahriqha-dishes';
import {
  TRAVEL_CALL_CANDIDATE_SCHEMA,
  TRAVEL_CALL_TASK_GUIDANCE,
  formatTravelCallPlaces,
  type TravelCallPlan,
} from '../domain/travel-call-writing';
import {
  TravelCallPlaceService,
  TravelCallPlaceUnavailableError,
} from './travel-call-place.service';
import { MinecraftCraftingQuestionService } from './minecraft-crafting-question.service';
import {
  isRecipeSlot,
  RecipeQuestionService,
  type PlannedRecipe,
} from './recipe-question.service';
import { sourcedNumberFamilyOf } from '../domain/sourced-numbers';
import {
  applyFamilyBankEntry,
  colourTargetNote,
  bankEntryCardText,
  familyBankSliderMode,
  isClosestBankDirectEntry,
  isRyoBankDirectEntry,
  type FamilyBankEntry,
  familyBankBrief,
  familyBankClaims,
  familyBankEntityId,
  familyBankLibraryNames,
  familyBankRationale,
  familyBankSubjectCheck,
  type FamilyBankSubjectStamp,
  planFamilyBank,
  remapDistractorRationale,
} from '../domain/family-bank';
import { slotTemplateFields } from '../domain/creative-slot-allocator';
import {
  pinnedVoiceMimicClipsForScope,
  pinnedVoiceMimicEntityId,
  pinnedVoiceMimicSourceUrl,
  planPinnedVoiceMimicClips,
  type PinnedVoiceMimicClip,
} from '../domain/voice-mimic-clips.data';
import {
  CatalogAnswerStamp,
  catalogAcceptedAnswers,
  catalogDifficulty,
  matchCatalogAnswer,
} from '../domain/catalog-answers';
import { isFcCardFamily } from '../domain/fc-card-angles';
import { isComposedFamily, isWalkedFamily } from '../domain/composed-visuals';
import {
  formatVehiclePhotoLibrary,
  VehiclePhotoHostSummary,
} from '../domain/vehicle-photo';
import {
  buildOddPieceFactualClaims,
  selectOddPiecePrompt,
} from '../domain/odd-piece-prompt';
import {
  OPEN_SONG_SPARES,
  openSongClue,
  openSongEntityId,
  openSongGuidance,
  openSongPin,
  openSongSlotFames,
  pinnedSlotsCovered,
  usedSongLabels,
} from '../domain/first-note-open-songs';
import {
  clueNamesSinger,
  latinSingerName,
  showsLatinSingers,
} from '../domain/first-note-latin-singers';
import { EngineBudgetService } from './engine-budget.service';
import {
  FirstNoteSongCatalogService,
  firstNoteEntityId,
  formatFirstNoteSongCatalog,
  type FirstNoteSongCatalog,
} from './first-note-song-catalog.service';
import {
  FIRST_NOTE_TIER_LABELS,
  FIRST_NOTE_TIER_MIN_YEAR,
} from '../domain/first-note-artists';
import {
  FIRST_NOTE_SONG_FAME_LABELS,
  decadeLabelAr,
  firstNoteSongsOf,
  type FirstNoteSongFame,
  type FirstNoteSongScope,
} from '../domain/first-note-songs';
import {
  FIRST_NOTE_THEME_PROMPT_AR,
  firstNoteThemesOf,
  formatThemeBatch,
  themeAnswers,
  themeBatchEntries,
  themeClue,
  themeEntityId,
  themeTaskGuidance,
  themesCoverBatch,
  type ThemeBatchEntry,
} from '../domain/first-note-themes';
import { GenerationJobService } from './generation-job.service';
/**
 * Output tokens allowed per requested candidate.
 *
 * One number, used twice: it sizes the budget reservation and it is sent to
 * the provider as `max_tokens`. Keeping both from the same constant is what
 * makes the reservation a real ceiling — the cap is enforced when money is
 * reserved, and an unbounded completion could settle above it.
 *
 * A structured Closest or RYO candidate runs ~150-200 tokens in Arabic, so
 * this carries roughly 4x headroom. Truncating the batch mid-JSON would waste
 * the entire paid call, and that is the worse failure.
 */
export const OUTPUT_TOKENS_PER_CANDIDATE = 800;
/** الكومبو grading contract: at most ten accepted spellings of one answer. */
export const COMBO_MAX_ACCEPTED_ANSWERS = 10;
/**
 * Re-exported, never redeclared: the mechanic map, its prompt versions and the
 * capability lookup live in the domain module, which is what job creation and
 * the orchestrator read. A copy here would let the generator claim a mechanic
 * the rest of the pipeline refuses.
 */
export { MECHANIC_ANSWER_MODES, PROMPT_VERSIONS, generatorAnswerModeFor };
/** Back-compat for callers and stored candidates written before per-mechanic versions. */
export const PROMPT_VERSION = PROMPT_VERSIONS['multiple_choice'];
/**
 * Which item answer mode a mechanic's content is authored in.
 *
 * Mirrors `ANSWER_MODE_COMPATIBLE_ITEM_MODES` for the mechanics the engine can
 * author today. A mechanic absent from this map cannot be generated — the
 * engine refuses rather than guessing a shape the policy would reject.
 */
/**
 * How hard a typical Akwaan table would find a question.
 *
 * Five coarse bands rather than a percentage, because a model cannot measure
 * player performance and a fabricated number would read as if it had. The
 * mechanic needs the middle: roadmap §6.1's payoff matrix only produces a real
 * Steal/Trust decision when the opposing team genuinely cannot call it.
 */
export const RYO_CONFIDENCE_BANDS = [
  'near-certain',
  'likely',
  'even',
  'unlikely',
  'near-impossible',
] as const;
export type RyoConfidenceBand = (typeof RYO_CONFIDENCE_BANDS)[number];
/** The bands that leave the opponent's decision genuinely open. */
export const RYO_TARGET_CONFIDENCE_BANDS: readonly RyoConfidenceBand[] = [
  'likely',
  'even',
];
/**
 * Experimental batch guidance, not measured player performance or balance.
 *
 * These live at the generator configuration seam because they control an
 * experiment, not the canonical RYO mechanic. The Skill still owns the
 * certainty/fairness contract and every configured mix must obey it.
 */
export const DEFAULT_RYO_DIFFICULTY_TARGETS = {
  easy: 25,
  medium: 50,
  relativelyDifficult: 25,
} as const;
export const RYO_DIFFICULTY_CONFIG_KEYS = {
  easy: 'ENGINE_RYO_DIFFICULTY_EASY_PERCENT',
  medium: 'ENGINE_RYO_DIFFICULTY_MEDIUM_PERCENT',
  relativelyDifficult: 'ENGINE_RYO_DIFFICULTY_RELATIVELY_DIFFICULT_PERCENT',
} as const;
interface RyoDifficultyTargets {
  easy: number;
  medium: number;
  relativelyDifficult: number;
}
/**
 * What the model must return. Passed to the provider as `responseSchema`, so a
 * provider that supports structured output cannot drift from the shape, and
 * parsing is a validation step rather than a hope.
 *
 * Deliberately a *subset* of `CreateContentItemDto`: the engine supplies
 * `scopeId` and `compatibleChallengeTypeIds` itself. A model has no business
 * inventing database identifiers.
 */
/**
 * The picture a question is about, asked of the model on any mechanic.
 *
 * An image family is a property of the FAMILY, not of the mechanic: «قميص أي
 * موسم» is a picture under القنبلة, under اقرأ خصمك and under مين أقرب alike.
 * القنبلة declares these fields itself, because every Bomb item is about a
 * picture and an empty subject there is a parse error. Everywhere else the
 * batch is mixed — some slots are image families and most are not — so the
 * fields are declared once here and shared.
 *
 * They are `required` with empty values allowed, not optional: OpenAI's strict
 * structured-output mode rejects a schema whose `properties` holds a key that
 * `required` omits, with HTTP 400 before any inference runs. An empty
 * `imageSubject` is how a text slot says "no picture", exactly as an empty
 * `unit` says "no unit" in the Closest schema.
 *
 * Without these fields the discovery that fills a Bomb slot never runs for an
 * image family on another mechanic: it has nothing to search for, and the
 * reviewer uploads every picture by hand.
 */
export const IMAGE_INTENT_SCHEMA_PROPERTIES: Record<string, unknown> = {
  imageSubject: {
    type: 'string',
    description:
      'ONLY when the slot directive requires a picture: the precise identity of what it must show, in Latin script. Picture: REQUIRED uses one real photographed subject. Picture: UPLOAD REQUIRED uses an authentic asset or a flattened board of the assigned authentic parts. Never invent an image or combine unrelated subjects. EMPTY STRING for every text slot.',
  },
  imageSubjectAr: {
    type: 'string',
    description:
      'The same subject by its common Arabic name. Empty string when `imageSubject` is empty.',
  },
  imageKind: {
    type: 'string',
    enum: ['', ...BOMB_IMAGE_KINDS],
    description:
      'What kind of thing the subject is. Empty string when `imageSubject` is empty; "other" when a subject is named and no kind fits.',
  },
  imageMustNotShow: {
    type: 'array',
    items: { type: 'string' },
    description:
      'Anything that would give the answer away if it were readable in the picture: a name printed on a shirt, a caption, a scoreboard, a badge with the club name spelled out. Empty array when nothing would, and when `imageSubject` is empty.',
  },
  imageAltText: {
    type: 'string',
    description:
      'One short Arabic sentence describing the picture for a player who cannot see it, WITHOUT stating the answer. Empty string when `imageSubject` is empty.',
  },
  imageParts: {
    type: 'array',
    items: { type: 'string' },
    description:
      'For a slot assigned imagePartCount, one exact authentic source picture per part in display order, each with its role and game/edition context. Empty array for every other slot.',
  },
  imageAssemblyInstruction: {
    type: 'string',
    description:
      'For a slot assigned imagePartCount, how a reviewer places and safely crops or masks the named parts into ONE final image without adding invented evidence. Empty for every other slot.',
  },
};
/** The field names above, in authoring order, for a schema\'s `required`. */
export const IMAGE_INTENT_SCHEMA_FIELDS = Object.keys(
  IMAGE_INTENT_SCHEMA_PROPERTIES,
);
export const RYO_CANDIDATE_SCHEMA: Record<string, unknown> = {
  type: 'object',
  // `strict: true` enforcement varies by provider, and several reject a schema
  // that leaves an object open. Closing every object is what makes the same
  // request behave identically wherever OpenRouter routes it.
  additionalProperties: false,
  required: ['candidates'],
  properties: {
    candidates: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        // Field order is the authoring order. The concept is named before any
        // wording exists, and the distractor rationale and confidence come
        // after the options they describe.
        required: [
          'concept',
          ...IMAGE_INTENT_SCHEMA_FIELDS,
          'prompt',
          'options',
          'correctOptionId',
          'distractorRationale',
          'estimatedConfidence',
          'factualClaims',
        ],
        properties: {
          concept: {
            type: 'string',
            description:
              'The knowledge or misconception the question turns on, and why that makes it worth betting on. One line, before any wording exists.',
          },
          ...IMAGE_INTENT_SCHEMA_PROPERTIES,
          prompt: { type: 'string' },
          options: {
            type: 'array',
            minItems: 4,
            maxItems: 4,
            description:
              'Exactly 4 plausible Arabic options (D-043: 1 correct answer + 3 close distractors). Never 2 or 3 options.',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['id', 'label'],
              properties: { id: { type: 'string' }, label: { type: 'string' } },
            },
          },
          correctOptionId: { type: 'string' },
          distractorRationale: {
            type: 'array',
            description:
              'One entry per INCORRECT option, keyed by its id. Never include the correct option.',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['optionId', 'why'],
              properties: {
                optionId: {
                  type: 'string',
                  description: 'The id of an incorrect option.',
                },
                why: {
                  type: 'string',
                  description:
                    'Why a real player might pick this one. If nothing plausible can be said, the option is filler and should be replaced.',
                },
              },
            },
          },
          estimatedConfidence: {
            type: 'object',
            additionalProperties: false,
            required: ['band', 'why'],
            description:
              'An authoring hypothesis about how a typical Akwaan team would fare. Not measured player performance.',
            properties: {
              band: {
                type: 'string',
                enum: RYO_CONFIDENCE_BANDS as unknown as string[],
                description:
                  'near-certain: almost every team gets it. likely: most do. even: roughly half. unlikely: most do not. near-impossible: almost none do. The mechanic needs "likely" or "even" — at the extremes the Steal/Trust decision answers itself.',
              },
              why: {
                type: 'string',
                description:
                  "One line on what makes it that hard, from the table's point of view.",
              },
            },
          },
          /** Claims the model asserts, for Phase 1c to verify. Not trusted here. */
          factualClaims: {
            type: 'array',
            minItems: 1,
            items: { type: 'string' },
            description:
              'The answer-critical factual or logical claim(s) that justify why the correct answer is true. Write each knowledge claim in concise English using canonical Latin-script entity names (never shown to players) so automated web fact-verification can reliably retrieve evidence. For self-contained puzzles, state the core mathematical, lexical, or logical rule/derivation proving the answer.',
          },
        },
      },
    },
  },
};
/**
 * Closest candidates.
 *
 * The slider is authored **before** the answer is looked at (the Skill's
 * domain-first rule), so the schema asks for the domain span and the target as
 * separate facts rather than letting one be derived from the other.
 *
 * Two sliders are authored. `numeric-range` shows the player numbers.
 * `between-anchors` shows a bare line between two labelled ends and no number
 * at all — the player places a mark — so it is offered only for a quantity
 * that is naturally a *position* (a date on the year, a letter in the
 * alphabet). `colour-hue` needs a picture and is authored by hand.
 */
export const CLOSEST_CANDIDATE_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  required: ['candidates'],
  properties: {
    candidates: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        // Field order is the authoring order. A strict schema is generated
        // top to bottom, so naming the concept and the player's route to it
        // *before* any number exists is what stops the model from picking a
        // fact it already knows and dressing a slider around it afterwards.
        required: [
          'concept',
          'answerBasis',
          'playerReasoningStrategy',
          ...IMAGE_INTENT_SCHEMA_FIELDS,
          'prompt',
          'domainDescription',
          'sliderMode',
          'leftAnchor',
          'rightAnchor',
          'min',
          'max',
          'step',
          'correctValue',
          'stepsFromMin',
          // `unit` and `displayFormat` are optional *content*, but OpenAI's
          // strict structured-output mode requires every declared property to
          // appear in `required` — a schema with optional keys is rejected
          // with HTTP 400 before any inference runs. Optionality is expressed
          // through a value instead: an empty unit, and "number" for the
          // ordinary display format.
          'unit',
          'displayFormat',
          'colourTargetPart',
          'voiceClipKind',
          'voiceMaxRecordSeconds',
          'voiceCharacterOrSource',
          'voiceReferenceTranscript',
          'audioSubject',
          'audioSubjectAr',
          'audioCue',
          'audioSourceContext',
          'factualClaims',
        ],
        properties: {
          concept: {
            type: 'string',
            description:
              'The mechanic-native idea in one line, before any wording or number exists. What quantity is being estimated, and what makes it estimable rather than merely known?',
          },
          answerBasis: {
            type: 'string',
            enum: ['reasoning', 'knowledge-anchored'],
            description:
              'Which kind of Closest question this is. "reasoning": the prompt supplies everything needed to derive the answer. "knowledge-anchored": the answer is a real quantity a player may know, and others estimate from ordinary familiarity. Both are valid unless the World or Scope restricts one — read those sections.',
          },
          playerReasoningStrategy: {
            type: 'string',
            description:
              'How a player who does NOT know the exact answer still gets close. For "reasoning", the derivation from what the prompt supplies. For "knowledge-anchored", the familiar reference points a player estimates from — do NOT pretend the fact is derivable from the prompt. If the honest answer is "they would have no way in at all", the question is a lottery and must be replaced.',
          },
          ...IMAGE_INTENT_SCHEMA_PROPERTIES,
          prompt: { type: 'string', description: 'Arabic question text.' },
          domainDescription: {
            type: 'string',
            description:
              'The natural quantitative span this question lives in, decided before looking at the answer.',
          },
          sliderMode: {
            type: 'string',
            enum: [
              'numeric-range',
              'between-anchors',
              'numeric-references',
              'colour-hue',
              'voice-mimic',
            ],
            description:
              '"numeric-range": numbers only. "numeric-references": a numeric slider with named examples at both numeric endpoints. "between-anchors": a bare position line without numbers. "colour-hue": colour-wheel recall of a vivid coloured part in an image (0..360°). "voice-mimic": players record an imitation of a short character voice clip (0..100%). Follow the assigned SLIDER direction.',
          },
          leftAnchor: {
            type: 'string',
            description:
              'For between-anchors or numeric-references: the Arabic label of the example at min. Empty for numeric-range.',
          },
          rightAnchor: {
            type: 'string',
            description:
              'For between-anchors or numeric-references: the Arabic label of the example at max. Empty for numeric-range.',
          },
          min: { type: 'number' },
          max: { type: 'number' },
          step: {
            type: 'number',
            description:
              'Chosen from the domain, not from the answer. Pick a step the quantity itself justifies.',
          },
          correctValue: { type: 'number' },
          stepsFromMin: {
            type: 'integer',
            description:
              'Whole number of steps from min to correctValue: correctValue must equal min + stepsFromMin * step exactly. Compute it; do not guess. If it is not a whole number, change the step to another the domain justifies — never move an endpoint and never round the answer.',
          },
          // Plain strings, not `['string', 'null']`. A nullable type written
          // as a type list is valid JSON Schema and OpenAI accepts it, but
          // Anthropic and Google reject the request outright when such a
          // field also carries an `enum` ("Enum value 'number' does not match
          // declared type") — so the same model fails or works depending on
          // which upstream OpenRouter happens to pick. "Nothing" is spelled as
          // a value every provider can express instead.
          unit: {
            type: 'string',
            description:
              'Unit of the quantity, or an empty string when the value takes none (a calendar year never takes one).',
          },
          displayFormat: {
            type: 'string',
            enum: ['number', 'calendar-year'],
            description:
              '"number" for an ordinary quantity; "calendar-year" only when the value is a year.',
          },
          colourTargetPart: {
            type: 'string',
            description:
              'ONLY for sliderMode "colour-hue": the exact visible vivid chromatic part of the picture whose colour players recall (e.g. "Naruto\'s orange jacket — سترة ناروتو"). NEVER black, white, grey, or brown. Empty string for all other slider modes.',
          },
          voiceClipKind: {
            type: 'string',
            enum: ['', 'speech', 'sound-effect'],
            description:
              'ONLY for sliderMode "voice-mimic": "speech" for spoken line/catchphrase (tone + words), or "sound-effect" for scream/laugh/non-verbal sound (tone/energy). Empty string for all other slider modes.',
          },
          voiceMaxRecordSeconds: {
            type: 'integer',
            description:
              'ONLY for sliderMode "voice-mimic": max recording duration in seconds (3..10, typically 6..8). Set 0 for all other slider modes.',
          },
          voiceCharacterOrSource: {
            type: 'string',
            description:
              'ONLY for sliderMode "voice-mimic": Arabic name of the character or source whose voice players imitate. Empty string for all other slider modes.',
          },
          voiceReferenceTranscript: {
            type: 'string',
            description:
              'ONLY for sliderMode "voice-mimic": short Arabic/transliterated reference line or shout players imitate (e.g. "راسينغان!" or "زيهاهاها!"). Empty string for non-speech or other slider modes.',
          },
          audioSubject: {
            type: 'string',
            description:
              'ONLY for sliderMode "voice-mimic": concise English clip identifier for finding or sourcing the reference voice clip (e.g. "Naruto Uzumaki Rasengan shout"). Empty string for non-audio slots.',
          },
          audioSubjectAr: {
            type: 'string',
            description:
              'ONLY for sliderMode "voice-mimic": concise Arabic label of the reference voice clip. Empty string for non-audio slots.',
          },
          audioCue: {
            type: 'string',
            description:
              'ONLY for sliderMode "voice-mimic": exact audible cue / line heard in the 3-8s clip. Empty string for non-audio slots.',
          },
          audioSourceContext: {
            type: 'string',
            description:
              'ONLY for sliderMode "voice-mimic": exact anime/episode/arc context where this clip occurs. Empty string for non-audio slots.',
          },
          factualClaims: {
            type: 'array',
            items: { type: 'string' },
            description:
              'The answer-critical factual or logical claim(s) that justify why the correct value is true. Write each knowledge claim in concise English using canonical Latin-script entity names (never shown to players) so automated web fact-verification can reliably retrieve evidence. For self-contained puzzles, state the core mathematical or estimation rule/derivation proving the value.',
          },
        },
      },
    },
  },
};
export const COMBO_CANDIDATE_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  required: ['candidates'],
  properties: {
    candidates: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        // Authoring order, and the stage is settled second on purpose: the
        // ladder is the mechanic. Choosing the stage before the wording exists
        // is what stops a stage-1 question from being relabelled stage 4
        // because it happened to come out hard.
        required: [
          'concept',
          'comboStage',
          'stageJustification',
          ...IMAGE_INTENT_SCHEMA_FIELDS,
          'prompt',
          'acceptedAnswers',
          'answerKey',
          'answerKind',
          'factualClaims',
        ],
        properties: {
          concept: {
            type: 'string',
            description:
              'The idea in one line, before any wording exists: what the player has to know, and why it belongs to this Scope.',
          },
          comboStage: {
            type: 'integer',
            enum: [1, 2, 3, 4],
            description:
              'Which rung of the ladder this item is. 1 is recognisable to a casual follower of this Scope; 4 is for someone who follows it closely.',
          },
          stageJustification: {
            type: 'string',
            description:
              'Why this item sits at that rung rather than the one below or above it. Depth of knowledge only — never trick wording or an obscure spelling.',
          },
          ...IMAGE_INTENT_SCHEMA_PROPERTIES,
          prompt: {
            type: 'string',
            description:
              'Arabic question text. It must not contain the answer, any accepted spelling of it, or a word that gives it away.',
          },
          acceptedAnswers: {
            type: 'array',
            minItems: 1,
            maxItems: 10,
            items: { type: 'string' },
            description:
              'The typed answer, graded by text match. The canonical short name first, then only genuinely DIFFERENT forms a correct player would type: a well-known nickname or short form, the full name beside the common one, a widely used Latin transliteration. Do NOT list spelling variants that differ only in أ/إ/آ, ة/ه, ى/ي, diacritics, punctuation, letter case, or a leading ال — grading already folds those, so they add nothing. Never a different entity, a broader category, or a near-miss that should be wrong.',
          },
          answerKey: {
            type: 'string',
            description:
              'When the answer is a name listed under ANSWER LIBRARY, its key exactly as listed there. An empty string when the answer is not in that list or no list is given. Never invent a key.',
          },
          answerKind: {
            type: 'string',
            description:
              'The kind shown beside that key in ANSWER LIBRARY (character, place, ability, item, player, team, other). An empty string when answerKey is empty.',
          },
          factualClaims: {
            type: 'array',
            items: { type: 'string' },
            description:
              'The answer-critical claim(s) that make the accepted answer the correct one. Write each knowledge claim in concise English using canonical Latin-script entity names (never shown to players) so automated web fact-verification can reliably retrieve evidence.',
          },
        },
      },
    },
  },
};
export const COMBO_TASK_GUIDANCE = [
  '## COMBO TASK',
  'الكومبو is a ladder inside one Scope: four stages, each strictly harder than the one below it. The stage is the difficulty, never the topic.',
  'Difficulty comes from how deep the knowledge runs. It never comes from trick wording, ambiguity, an obscure spelling, or a detail nobody records.',
  'A stage-1 question a casual follower cannot answer is mis-staged, and so is a stage-4 question they answer instantly.',
  'The answer is typed and graded by text match, so it must be ONE short canonical name or phrase — not a sentence, not a list, not a spelled-out number.',
  'If two correct players would plausibly type genuinely different words, the question has no stable written answer and belongs to another mechanic. Replace it.',
  'Grading folds أ/إ/آ, ة/ه, ى/ي, diacritics, punctuation, case and a leading ال, so never spend an accepted answer on those. List only forms that differ as words.',
  'A number is a fine answer (owner, 2026-11-30): grading folds ٧ and 7 to one numeral, so the player may type either script. Write it once, in whichever script reads naturally, and do not spend a second accepted answer on the other one.',
  'Spread the batch across the four stages rather than clustering on one rung.',
].join('\n');
/** D-123: المرحلة is answered by choosing one of exactly four options. */
export { MARHALA_OPTION_COUNT };
export const MARHALA_OPTION_IDS = ['a', 'b', 'c', 'd'] as const;
export const MARHALA_CANDIDATE_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  required: ['candidates'],
  properties: {
    candidates: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        // Authoring order: the band is chosen before any wording exists, and
        // the wrong options are written after the right one, to sit beside it.
        required: [
          'concept',
          'marhalaDifficulty',
          'difficultyJustification',
          ...IMAGE_INTENT_SCHEMA_FIELDS,
          'audioSubject',
          'audioSubjectAr',
          'audioCue',
          'audioSourceContext',
          'prompt',
          'options',
          'correctOptionId',
          'distractorRationale',
          'factualClaims',
        ],
        properties: {
          concept: { type: 'string' },
          marhalaDifficulty: {
            type: 'string',
            enum: ['easy', 'medium', 'hard'],
          },
          difficultyJustification: {
            type: 'string',
            description:
              'Why this risk band fits the depth of recognizable domain knowledge, never trick wording or unusual spelling.',
          },
          ...IMAGE_INTENT_SCHEMA_PROPERTIES,
          audioSubject: {
            type: 'string',
            description:
              'For an audio evidence slot: exact identity of the original game sound, voice line or event in Latin script. Empty for text and image slots.',
          },
          audioSubjectAr: {
            type: 'string',
            description:
              'Common Arabic identity of that sound. Empty when audioSubject is empty.',
          },
          audioCue: {
            type: 'string',
            description:
              'The short audible cue the reviewer must locate in the original. Describe the sound without putting the answer into the question. Empty outside audio slots.',
          },
          audioSourceContext: {
            type: 'string',
            description:
              'The game, edition or patch and event where this exact sound occurs. Empty outside audio slots.',
          },
          prompt: {
            type: 'string',
            description: 'A short Arabic question without the answer in it.',
          },
          options: {
            type: 'array',
            minItems: MARHALA_OPTION_COUNT,
            maxItems: MARHALA_OPTION_COUNT,
            description:
              'Exactly four options: the correct answer and three wrong ones of the same kind, all in the same language and script.',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['id', 'label'],
              properties: {
                id: {
                  type: 'string',
                  enum: [...MARHALA_OPTION_IDS],
                },
                label: {
                  type: 'string',
                  description:
                    'The name as players know it: in English as-is when it is known in English, in Arabic when it is commonly said in Arabic.',
                },
              },
            },
          },
          correctOptionId: {
            type: 'string',
            enum: [...MARHALA_OPTION_IDS],
          },
          distractorRationale: {
            type: 'array',
            description:
              'One entry per INCORRECT option, keyed by its id. Never include the correct option.',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['optionId', 'why'],
              properties: {
                optionId: { type: 'string' },
                why: {
                  type: 'string',
                  description:
                    'Why an informed player could hesitate over this one: what it shares with the correct answer.',
                },
              },
            },
          },
          factualClaims: {
            type: 'array',
            items: { type: 'string' },
            description:
              'The answer-critical claim(s) that make the correct option right and each other option wrong.',
          },
        },
      },
    },
  },
};
export const MARHALA_TASK_GUIDANCE = [
  '## MARHALA TASK',
  'المرحلة is cooperative traversal with risk choice: the team chooses easy, medium or hard before seeing the question, and the chosen band determines its movement range.',
  'The three bands are independent risk ranges, not an ordered Combo ladder. Set marhalaDifficulty from the depth of recognizable knowledge only, never ambiguity, obscure spelling or an undocumented detail.',
  'The team answers by choosing ONE of EXACTLY FOUR options (owner decision D-123): one correct answer and three wrong ones. Options use ids "a", "b", "c", "d"; correctOptionId names the correct one. The engine reorders the options, so their order is not yours to vary.',
  'The correct answer is one short, familiar name, term or number: not a sentence, not a list.',
  'THE THREE WRONG OPTIONS ARE CLOSE TO THE ANSWER. Each is the same kind of thing as the correct one (a player for a player, a map for a map, a year for a year, an event for an event), from the same Scope, plausible to someone who half-knows the answer, and definitely wrong. Never a joke option, never a different category, never one nobody would pick.',
  'The band sets how close they sit: easy — same kind, but a player who knows the answer separates it at once; medium — neighbours of the answer (same era, same series, same role, nearby numbers); hard — the near-misses an informed player genuinely confuses with it (the sibling edition, the teammate, the adjacent year).',
  'No option may also be correct under any reasonable reading. Check each wrong option against the prompt and say in distractorRationale why it is tempting and why it is wrong.',
  'LANGUAGE (owner decision D-124): write the correct option in the form players know. A name known in English stays in English as-is and is never translated (Future Stars, not «أبطال المستقبل»); a name commonly said in Arabic is written in Arabic (FUT Champions → «فوت شامبيونز»). Write all three wrong options in the same language and script as the correct one, so the script never gives the answer away.',
  'The correct option must not stand out: similar length and shape to the others, numbers only if all four are numbers, the same level of detail, no extra qualifier only it carries.',
  'Follow the requested difficulty and the per-slot difficulty in the generation plan. For a mixed batch, spread questions evenly across easy, medium and hard.',
  'For an assigned audio family, the clip is original game audio supplied by a reviewer. Fill audioSubject, audioSubjectAr, audioCue and audioSourceContext to identify the exact short sound in its game and edition. The prompt must depend on hearing it, without spelling out the answer. For text and picture slots leave all four audio fields empty. Do not claim that a clip has already been found or cleared for use.',
].join('\n');
/** The Bomb Skill's own bound: a prompt a player reads in one glance. */
export const BOMB_MAX_PROMPT_LENGTH = 70;
/**
 * What a Bomb question asks about the thing in its picture. Named so a batch
 * can be told to spread across them: left alone, a generator settles on "who
 * is this?" and "what is his first name?" and a round of it is a drill.
 */
export const BOMB_ANGLES = [
  'identify',
  'name-part',
  'affiliation',
  'origin',
  'home',
  'known-for',
  'moved',
  'opponent',
  'succession',
] as const;
export type BombAngle = (typeof BOMB_ANGLES)[number];
export const ODD_PIECE_CANDIDATE_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  required: ['candidates'],
  properties: {
    candidates: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: [
          'concept',
          'difficulty',
          'targetVehicleIdentity',
          'targetVehicleLabel',
          'intruderVehicleIdentity',
          'intruderVehicleLabel',
          'intruderPartIdentity',
          'intruderPartLabel',
          'viewType',
          'targetSearchQuery',
          'intruderSearchQuery',
          'segmentationPrompt',
          'editInstruction',
          'factualClaims',
        ],
        properties: {
          concept: { type: 'string' },
          difficulty: { type: 'string', enum: ['easy', 'medium', 'hard'] },
          targetVehicleIdentity: { type: 'string' },
          targetVehicleLabel: { type: 'string' },
          intruderVehicleIdentity: { type: 'string' },
          intruderVehicleLabel: { type: 'string' },
          intruderPartIdentity: { type: 'string' },
          intruderPartLabel: { type: 'string' },
          viewType: {
            type: 'string',
            enum: [
              'exterior-front',
              'exterior-rear',
              'exterior-side',
              'interior-cockpit',
            ],
          },
          targetSearchQuery: { type: 'string' },
          intruderSearchQuery: { type: 'string' },
          segmentationPrompt: { type: 'string' },
          editInstruction: { type: 'string' },
          factualClaims: {
            type: 'array',
            items: { type: 'string' },
            description:
              'Return an empty array: the engine writes the factual claims itself.',
          },
        },
      },
    },
  },
};

export const ODD_PIECE_TASK_GUIDANCE = [
  '## ODD PIECE V2 (SINGLE-IMAGE HOTSPOT) TASK',
  'القطعة الدخيلة V2 shows ONE coherent real photograph of a host vehicle (exterior or interior) with EXACTLY ONE real foreign automotive part from a DIFFERENT vehicle composited seamlessly into it.',
  'NEVER choose a part that appears twice in the same view if only one would be changed. Prefer unique focal parts (front grille, steering wheel, center infotainment screen, gear shifter, rear diffuser, or full headlight/taillight pair).',
  'Both targetSearchQuery and intruderSearchQuery must be clean English queries suitable for authentic Wikimedia Commons photographs.',
  'factualClaims: return an empty array — the engine writes the factual claims itself.',
  'Prefer exterior views (front-grille, headlights-pair, taillights-pair, wheel-rim, rear-diffuser): those edits read instantly at phone size.',
  'Never take the intruder from the target\'s own platform twin or badge-engineered sibling (Chevrolet Tahoe / GMC Yukon / Cadillac Escalade / Chevrolet Suburban, Chevrolet Silverado / GMC Sierra, Dodge Challenger / Dodge Charger, Toyota 86 / Subaru BRZ, Hyundai / Kia twins): their parts look too alike to spot. Pick an intruder from a different maker whose part has a clearly different shape.',
  'For a front-grille swap, take the intruder from the same body class as the target (SUV with SUV, pickup with pickup, sedan with sedan, sports car with sports car), so the new grille still fits the car\'s proportions.',
  'wheel-rim always uses viewType exterior-side: the rim face must be seen from the side or a three-quarter angle, never a straight-on front or rear shot.',
  'Exterior only: never use viewType interior-cockpit. Cabin swaps (screen, steering wheel, gear selector) came out as the same part with the logo removed.',
  "The intruder part must look clearly different in shape and design from the host's own part (e.g. a Mustang tri-bar taillight on a Camaro), never a near-identical sibling part.",
  'Contrast test before you choose: name the host part\'s design and the intruder part\'s design in a few words each; they must differ in a big trait a fan sees at phone size, never only in colour, finish or size. Wheels: a different spoke count or style (five-spoke vs mesh vs many thin spokes vs off-road beadlock); two five-spoke wheels fail. Lights: a different light signature (tri-bar vs C-clamp vs single full-width bar vs round vs split). Grilles: a different outline or slat direction (vertical slots vs horizontal bars vs honeycomb mesh vs kidney pair).',
  'front-grille only when the target has a large upper grille that defines its face (trucks, SUVs, most sedans). Never on cars whose only grille is a plain black lower mesh (Corvette, most mid-engine and sports cars, electric cars with a closed nose).',
  'editInstruction must name the intruder design traits that differ (e.g. "three vertical LED bars in each lamp", "eight thin split spokes"), not only the donor car\'s name.',
  'Vehicle labels must be exact: the generation code and the model year must belong together (the year falls inside that generation\'s production years). Ford F-150 13th gen is 2015–2020 and 14th gen is 2021 on; Dodge Challenger third generation is LC, Dodge Charger is LX/LD. If unsure of a code, write the generation number and a year you are sure of instead.',
].join('\n');

export const BOMB_CANDIDATE_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  required: ['candidates'],
  properties: {
    candidates: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        // Authoring order: the picture is decided before the wording. A Bomb
        // item whose image was an afterthought is a text question with a
        // decoration, which is the thing the mechanic exists to avoid.
        required: [
          'concept',
          'angle',
          'timeAnchor',
          'imageSubject',
          'imageSubjectAr',
          'imageKind',
          'imageMustNotShow',
          'imageAltText',
          'imageParts',
          'imageAssemblyInstruction',
          'cardText',
          'prompt',
          'acceptedAnswers',
          'factualClaims',
        ],
        properties: {
          concept: {
            type: 'string',
            description:
              'The idea in one line, before any wording exists: what the player recognises or recalls, and why it belongs to this Scope.',
          },
          angle: {
            type: 'string',
            enum: [...BOMB_ANGLES],
            description:
              'What the question asks about the pictured subject, and only angles this picture can legally carry. identify — its name. name-part — a part of its name, the rest given in the prompt. origin — the country or city it comes from (for a person, the COUNTRY, never the national team). home — for a place: what is based there or which city holds it. known-for — the title, role, work or event it is famous for. opponent — who it faced or beat at a named event. succession — who or what came immediately before or after it in the same role or series. NOT FOR A PICTURED PERSON, because a photograph of a person shows a shirt and a badge that either spell the answer out or contradict it: affiliation — the team, club, maker, series or organisation it belongs to; moved — where it came from or went next. Those two are for a crest, a product, a stadium or a vehicle, never for `imageKind` of "person". Choosing an angle this picture cannot carry wastes the item: it is rejected before review.',
          },
          timeAnchor: {
            type: 'string',
            description:
              'The season, year or named event the answer is true for, exactly as it appears in the prompt — "موسم 2015-16", "نهائي 2005". Empty string ONLY when the answer can never change (a name, a birthplace, a nationality, the city a stadium stands in).',
          },
          imageSubject: {
            type: 'string',
            description:
              'The precise identity of the picture in Latin script. For Picture: REQUIRED name one photographed subject — or, where the plan says the picture is from inside a game, the in-game subject followed by its game. For Picture: UPLOAD REQUIRED identify the authentic game asset or the flattened board of its assigned authentic parts. Nothing is invented.',
          },
          imageSubjectAr: {
            type: 'string',
            description: 'The same subject by its common Arabic name.',
          },
          imageKind: {
            type: 'string',
            enum: [...BOMB_IMAGE_KINDS],
            description:
              'What kind of thing the subject is. Use "other" only when none fits.',
          },
          imageMustNotShow: {
            type: 'array',
            items: { type: 'string' },
            description:
              'Anything that would give the answer away if it were readable in the picture: a name printed on a shirt, a caption, a scoreboard, a badge with the club name spelled out. Empty when nothing would.',
          },
          imageAltText: {
            type: 'string',
            description:
              'One short Arabic sentence describing the picture for a player who cannot see it, WITHOUT stating the answer.',
          },
          imageParts: IMAGE_INTENT_SCHEMA_PROPERTIES.imageParts,
          imageAssemblyInstruction:
            IMAGE_INTENT_SCHEMA_PROPERTIES.imageAssemblyInstruction,
          cardText: {
            type: 'string',
            description: `ONLY for a slot marked \`Text card: NO PHOTO\`: the content the engine draws as the picture, up to ${TEXT_CARD_MAX_LENGTH} characters — a lyric line with its missing word written as ____ (four underscores, once), the words of a song, or the detail of a game question. Never the short question itself, which goes in \`prompt\`, and never the answer. Empty string for every other slot.`,
          },
          prompt: {
            type: 'string',
            description: `Arabic question text, under ${BOMB_MAX_PROMPT_LENGTH} characters, read in one glance. It must not contain the answer, any accepted spelling of it, or a word that gives it away.`,
          },
          acceptedAnswers: {
            type: 'array',
            minItems: 1,
            maxItems: 10,
            items: { type: 'string' },
            description:
              'The answer, graded by text match. Bomb is mostly answered OUT LOUD and the phone hears Arabic, so a name said in English (a character, car, club, player, game) is written down in Arabic letters by the recogniser: ALWAYS include its usual Arabic spelling («ناروتو», «بورش», «ريال مدريد»), and also the English form when players know it in English. The SHORTEST widely recognised unique name first, then only genuinely DIFFERENT forms a correct player would say or type: a well-known nickname or short form, the full name beside the common one. Do NOT list spelling variants that differ only in أ/إ/آ, ة/ه, ى/ي, diacritics, punctuation, letter case, or a leading ال — grading already folds those. Never a different entity, a broader category, or a near-miss that should be wrong.',
          },
          factualClaims: {
            type: 'array',
            items: { type: 'string' },
            description:
              'The answer-critical claim(s) that make the accepted answer the correct one for this subject.',
          },
        },
      },
    },
  },
};
export const BOMB_TASK_GUIDANCE = [
  '## BOMB TASK',
  'القنبلة is a recognition race against a running clock. A player glances, knows, types. Anything that needs working out belongs to another mechanic.',
  'EVERY item is about ONE final authentic picture. Decide the picture first, then write the question for it. A slot marked Picture: UPLOAD REQUIRED uses an original game image or a flattened board of its assigned original parts supplied by a reviewer; other slots use a real photograph.',
  `TEXT CARD (D-140): a slot marked \`Text card: NO PHOTO\` has no photograph. The engine draws \`cardText\` as the item's picture, and \`prompt\` is the short question shown above it, exactly like a photo item's. Put the content in \`cardText\` (up to ${TEXT_CARD_MAX_LENGTH} characters): for song lyrics, the lyric line with the missing word written as ____ (four underscores, once); for a song's words, the words; for a game question, its detail. Put only the short ask in \`prompt\`: «وش الكلمة الناقصة؟», «وش اسم الأغنية؟», «مين المغني؟», «وش اسم الكرتون؟», or the game question's short ask. Neither may contain the answer. Name no photograph for it: leave \`imageSubject\`, \`imageSubjectAr\`, \`imageAltText\` and \`imageAssemblyInstruction\` as empty strings, \`imageMustNotShow\` and \`imageParts\` as empty arrays, and set \`imageKind\` to "other". Every other slot leaves \`cardText\` as an empty string. Every other rule here applies to it unchanged.`,
  'The picture always shows the subject; what changes is what you ask about it. Choose the `angle` before the wording, and only an angle this picture can carry. identify — name what the picture shows ("مين هذا اللاعب؟", "وش اسم هذا الملعب؟"). name-part — the prompt gives part of the name and asks for the rest ("وش الاسم الأول لمودريتش؟"). origin — where it is from; for a person this is the COUNTRY ("من أي بلد هذا اللاعب؟"), for a crest the country or city of the club ("من أي بلد هذا النادي؟"). home — for a place only, what is based there or where it stands ("وش النادي صاحب هذا الملعب؟", "في أي مدينة هذا الملعب؟"). known-for — the title, award, role or event it is famous for, with the moment named ("وش الجائزة اللي فاز فيها هذا اللاعب سنة 2018؟"). opponent — who it faced at a named event ("ضد مين سجل هذا اللاعب في نهائي 2014؟"). succession — who came right before or after it in the same role ("مين المدرب اللي جا بعده في مانشستر يونايتد؟"). affiliation and moved — what it belongs to, or where it came from and went next ("وش الشركة اللي تصنع هذي السيارة؟") — ONLY when the picture is NOT a person.',
  'NEVER ASK A PICTURED PERSON WHICH CLUB OR NATIONAL TEAM. A photograph of a player or a manager shows a kit and a badge: either it spells the answer out, or it shows a different club and makes the item look wrong. So for `imageKind` of "person" the only questions are their NAME, a PART of their name, and the COUNTRY they come from. Not their club, not their former club, not their next club, not their national team. This is not a preference: such an item is rejected before a human sees it.',
  'known-for, opponent, succession and moved ask the player to recall rather than recognise, so they are the slow ones (and moved is only for a picture that is not a person). Use at most ceil(N / 3) of them in a batch of N, and only where the fact is one a follower of this Scope actually remembers: a famous transfer, a final everyone watched, a succession people argued about.',
  'SPREAD THE ANGLES, WHERE THE ANGLE IS YOURS TO CHOOSE. A batch that asks the same thing five times is a drill, not a game. Counting only the slots whose wording you write — not the ones whose TEMPLATE fixes the question, where the angle comes with the sentence — use at least min(N, 4) different angles across N such slots, use no angle more than ceil(N / 3) times, and never give two of them the same prompt wording. `name-part` is one angle among nine, not the default: at most one item per batch. A slot with a fixed question is varied by its subject instead: do not return two of them about the same person, club or place.',
  'Spread the pictures too: players, managers, stadiums, kits, crests, and whatever else this Scope has that people know on sight. Not five photographs of five players.',
  'NO TROPHY QUIZZES for real-world photo slots. Never make the photograph a trophy, cup, medal, ball or other object and ask which competition or award it stands for. A game-native upload slot may show an authentic map, character, weapon or interface element when its family calls for one.',
  'ANSWERS THAT CAN CHANGE MUST BE PINNED TO A MOMENT IN THE PROMPT. Who someone plays for, who manages a club, who is captain, who holds a record — all of these change, and an item that was right when written becomes wrong in play. Either ask for something that cannot change (a name, a nationality, a birthplace, the city a stadium stands in, a finished event) or name the season, the year or the event inside the prompt itself: "مين درّب هذا النادي موسم 2015-16؟", "من درّب هذا الفريق في نهائي 2005؟". Put that same anchor in `timeAnchor`. Never write "currently", "now", "this season", "الحين", "حاليًا" or "هذا الموسم": an unpinned changeable answer is not allowed at all.',
  'The moment is not a clue about the subject: it says which fact is being asked, not who is pictured. What the prompt may never carry is anything that would answer it with the picture removed — an epithet, a nickname, a hint of the era or the club. Pin to seasons and events people remember, not to an arbitrary year.',
  'For a default picture slot, the subject must be something a real photograph of already exists: a named person, club, stadium, vehicle, place, object or work. Give its exact encyclopedia name in `imageSubject`. For Picture: UPLOAD REQUIRED, give the precise identity of the authentic game asset or scene to be supplied by a reviewer. Never invent a scene or ask the engine to draw one.',
  'The picture must not answer the question in writing. List in `imageMustNotShow` whatever would: for a completion item that is the answer itself appearing as readable text; for a recognition item it is the name on a shirt, a caption, a scoreboard, a spelled-out badge.',
  `The prompt is under ${BOMB_MAX_PROMPT_LENGTH} characters and is one plain spoken question. No scene-setting, no clauses, no "which of the following".`,
  'The answer is typed and graded by text match, so it must be ONE short canonical name — the shortest name people actually use for it. Not a sentence, not a list.',
  'If two correct players would plausibly type genuinely different words, the item has no stable written answer. Replace it.',
  'Grading folds أ/إ/آ, ة/ه, ى/ي, diacritics, punctuation, case and a leading ال, so never spend an accepted answer on those. List only forms that differ as words.',
  'A number is a fine answer (owner, 2026-11-30): grading folds ٧ and 7 to one numeral, so the player may type either script. Write it once, in whichever script reads naturally, and do not spend a second accepted answer on the other one.',
  'DIFFICULTY HAS ONE TARGET: someone who follows this Scope well — not an expert, not a casual — should need two or three seconds of thought and then know it. If that person answers before the picture has finished loading, it is too easy: drop it or change the angle. If they would have to guess, look it up, or be a specialist, it is too hard: drop it. A world-famous face asked "who is this?" is too easy; the same face asked where he moved from is about right. An obscure squad player is too hard from any angle.',
  'Vary the subjects across the batch: do not return several items about the same person, club or place.',
  'An answer is still ONE short name whatever the angle: a club, a country, a city, a person. If the honest answer is a number, a date or a sentence, pick another angle.',
].join('\n');
/** What a من أول نغمة pre-auction clue tells the table (roadmap §16.6). */
export const FIRST_NOTE_CLUE_KINDS = [
  'artist',
  'year',
  'album',
  'era',
  'other',
] as const;
export type FirstNoteClueKind = (typeof FIRST_NOTE_CLUE_KINDS)[number];
/** The label a clue kind is shown under, above the clue itself. */
export const FIRST_NOTE_CLUE_LABELS: Record<FirstNoteClueKind, string> = {
  artist: 'الفنان',
  year: 'سنة الإصدار',
  album: 'الألبوم',
  era: 'الحقبة',
  other: 'التلميح',
};
/**
 * A clue the model wrote with its own label in front («الفنان: عايض»): the
 * card already shows the label above it, so it read twice.
 */
export function withoutClueLabel(clue: string | undefined): string | undefined {
  const stripped = clue
    ?.replace(
      /^\s*(الفنانة|الفنان|المطربة|المطرب|سنة الإصدار|السنة|الألبوم|الحقبة|التلميح)\s*[:：\-–—]\s*/u,
      '',
    )
    .trim();
  return stripped || undefined;
}
/**
 * The oldest release year a من أول نغمة song may have (owner, 2026-12-08: the
 * first engine batch came back old and dull). The auction is about a song the
 * table hears on the radio today, not the canon.
 */
export const FIRST_NOTE_MIN_RELEASE_YEAR = 2015;
/** Songs from this year on count as current, for the trend tier. */
export const FIRST_NOTE_TREND_FROM_YEAR = 2024;
/** The player-facing prompt every من أول نغمة item carries. */
export const FIRST_NOTE_PROMPT_AR = 'وش اسم الأغنية؟';
export const FIRST_NOTE_CANDIDATE_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  required: ['candidates'],
  properties: {
    candidates: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: [
          'concept',
          'songTitle',
          'songTitleAr',
          'artist',
          'artistAr',
          'releaseYear',
          'clueKind',
          'contextualClue',
          'acceptedAnswers',
          'factualClaims',
        ],
        properties: {
          concept: {
            type: 'string',
            description:
              'Why this song belongs in this Scope and why a follower of it knows it within a few seconds of hearing it.',
          },
          songTitle: {
            type: 'string',
            description:
              'The song title as a music store lists it, in Latin script (transliterated for an Arabic song: "Al Amaken"). Used to find the official recording.',
          },
          songTitleAr: {
            type: 'string',
            description:
              'The song title in Arabic script as fans write it. For a song known only by an English title, the English title again.',
          },
          artist: {
            type: 'string',
            description:
              'The performing artist as a music store lists them, in Latin script ("Mohammed Abdu").',
          },
          artistAr: {
            type: 'string',
            description: 'The performing artist in Arabic script.',
          },
          releaseYear: {
            type: 'integer',
            description: `The year the original recording was released. ${FIRST_NOTE_MIN_RELEASE_YEAR} or later; an older song is rejected.`,
          },
          clueKind: {
            type: 'string',
            enum: [...FIRST_NOTE_CLUE_KINDS],
            description:
              'What the pre-auction clue tells: artist, year (release year), album, era (decade or period), or other.',
          },
          contextualClue: {
            type: 'string',
            description:
              'The one Arabic clue shown before bidding ("محمد عبده", "2004", "التسعينات"). Short. It must give enough context to bid on and must NOT contain the title or any word of it, nor make the title derivable without hearing the song.',
          },
          acceptedAnswers: {
            type: 'array',
            minItems: 1,
            maxItems: 10,
            items: { type: 'string' },
            description:
              'The song title, graded by text match. First the title as fans write it in Arabic, then genuinely different forms a correct player would type: a well-known short form, the English title for a song known by it. Never the artist. Do not list variants that differ only in أ/إ/آ, ة/ه, ى/ي, diacritics, punctuation, case or a leading ال — grading folds those.',
          },
          factualClaims: {
            type: 'array',
            items: { type: 'string' },
            description:
              'The claims the item rests on: who performs the song, and the fact the clue states.',
          },
        },
      },
    },
  },
};
/**
 * The same item for a song the model names in a Scope of classics: the year
 * is the original release, with no recent-songs floor.
 */
export const FIRST_NOTE_OPEN_CANDIDATE_SCHEMA: Record<string, unknown> =
  (() => {
    const schema = JSON.parse(JSON.stringify(FIRST_NOTE_CANDIDATE_SCHEMA)) as {
      properties: {
        candidates: {
          items: { properties: Record<string, { description?: string }> };
        };
      };
    };
    const fields = schema.properties.candidates.items.properties;
    fields.releaseYear.description =
      "The year the song was FIRST released by the singer who made it famous, never a reissue's year.";
    fields.songTitle.description =
      'The song title in Latin script (transliterated: "Al Amaken").';
    // Spares: the same item with its fame, taken by a slot whose song is
    // held back (`OPEN_SONG_SPARES`).
    const item = schema.properties.candidates.items as unknown as {
      required: string[];
      properties: Record<string, unknown>;
    };
    (schema as unknown as { required: string[] }).required = [
      'candidates',
      'spares',
    ];
    (schema.properties as Record<string, unknown>).spares = {
      type: 'array',
      description:
        'Spare songs under the same rules, by singers used nowhere else in the reply. A slot whose song cannot be used takes the first spare of its fame.',
      items: {
        ...item,
        required: ['fame', ...item.required],
        properties: {
          fame: {
            type: 'string',
            enum: ['icon', 'known'],
            description: 'ICON or KNOWN, as the slots define them.',
          },
          ...item.properties,
        },
      },
    };
    return schema;
  })();
export const FIRST_NOTE_TASK_GUIDANCE = [
  '## FIRST NOTE TASK',
  `من أول نغمة is an auction. Both teams see one clue, then bid on how few seconds of the song they need to name it (${FIRST_NOTE_MAX_BID_SECONDS} at most). The winner hears exactly that many seconds and types the title.`,
  'Each item is ONE real, released song. You write no question: you choose the song, its clue and its accepted answers. The engine fetches the official recording and cuts the clip itself.',
  `RECENT SONGS ONLY: every song was released in ${FIRST_NOTE_MIN_RELEASE_YEAR} or later. No classics, no golden-era songs, nothing older however famous: the table must hear a song they play today. Put the year in releaseYear.`,
  `Each slot names its fame tier in its Direction; follow it. TREND — a current song (${FIRST_NOTE_TREND_FROM_YEAR} or later) that is everywhere right now: TikTok sounds, radio, weddings this season. BIG HIT — a song from ${FIRST_NOTE_MIN_RELEASE_YEAR} on that almost everyone who follows this Scope knows. MID FAME — a song from ${FIRST_NOTE_MIN_RELEASE_YEAR} on that fans know well but that was not the year's biggest hit: the one that makes bidding a gamble.`,
  'Never an album track only a specialist knows, in any tier.',
  "Name the ORIGINAL studio recording by its performing artist. Never a cover, remix, live version or a song known mainly through someone else's version.",
  'Vary the clue across the batch: artist, release year, album, era. Not every item the artist. The clue is what makes bidding a judgement call, so it must narrow the field without naming the song: never a word of the title, never a lyric, never a clue that only fits one song.',
  'Vary the songs too: no two items by the same artist in one batch unless the Scope is about one artist, and spread the eras.',
  'The answer is the song title, typed. If the song is known by two genuinely different titles, list both. If people would not agree on how to write its title, choose another song.',
].join('\n');
/**
 * من أول نغمة with a song catalog: the engine lists the store's songs of the
 * Scope's chosen artists and the model picks one by id. Title, artist, year
 * and clip all come from that one track.
 */
/** من أول نغمة from a theme list: the model chooses, the engine writes. */
export const FIRST_NOTE_THEME_CANDIDATE_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  required: ['candidates'],
  properties: {
    candidates: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['concept', 'themeId', 'clueKind', 'factualClaims'],
        properties: {
          concept: {
            type: 'string',
            description:
              'Why someone who grew up on Spacetoon names this cartoon within a few seconds of its theme.',
          },
          themeId: {
            type: 'string',
            description: 'The id of the chosen theme in the THEME LIST ("T07").',
          },
          clueKind: {
            type: 'string',
            enum: ['artist', 'other'],
            description:
              'artist only where the THEME LIST allows it; other everywhere.',
          },
          factualClaims: {
            type: 'array',
            minItems: 1,
            items: { type: 'string' },
          },
        },
      },
    },
  },
};
export const FIRST_NOTE_CATALOG_CANDIDATE_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  required: ['candidates'],
  properties: {
    candidates: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: [
          'concept',
          'songId',
          'songTitleAr',
          'clueKind',
          'contextualClue',
          'acceptedAnswers',
          'factualClaims',
        ],
        properties: {
          concept: {
            type: 'string',
            description:
              'Why a follower of this Scope knows this song within a few seconds of hearing it.',
          },
          songId: {
            type: 'string',
            description:
              'The id of the chosen song in the SONG CATALOG ("S07").',
          },
          songTitleAr: {
            type: 'string',
            description:
              'The song title in Arabic script as fans write it. For a song known only by an English title, the English title again.',
          },
          clueKind: {
            type: 'string',
            enum: [...FIRST_NOTE_CLUE_KINDS],
            description:
              'artist or year: the engine writes the clue from the catalog. album: only when the album is a real album, not a single. era: CLASSIC songs only. other: a short fact about the song.',
          },
          contextualClue: {
            type: 'string',
            description:
              'The clue text for album, era or other ("الثمانينات"). For artist or year write the same thing the catalog shows; the engine replaces it. Never a word of the title, never a label like «الفنان:».',
          },
          acceptedAnswers: {
            type: 'array',
            minItems: 1,
            maxItems: 10,
            items: { type: 'string' },
            description:
              'The song title, graded by text match. First the title as fans write it in Arabic, then genuinely different forms a correct player would type. Never the artist. The engine adds the store title itself.',
          },
          factualClaims: {
            type: 'array',
            items: { type: 'string' },
            description:
              'The claims the item rests on: who performs the song, and the fact the clue states.',
          },
        },
      },
    },
  },
};
export const FIRST_NOTE_CATALOG_TASK_GUIDANCE = [
  '## FIRST NOTE TASK',
  `من أول نغمة is an auction. Both teams see one clue, then bid on how few seconds of the song they need to name it (${FIRST_NOTE_MAX_BID_SECONDS} at most). The winner hears exactly that many seconds and types the title.`,
  'Each item is ONE song from the SONG CATALOG below, named by its id. You write no question: you choose the song, its clue and its accepted answers. The engine takes the clip from that exact recording.',
  "Each slot names its fame tier in its Direction (TREND, BIG HIT, MID FAME, CLASSIC); choose from that tier's list. Prefer the songs people actually know: a hit, never an album filler track.",
  'Clues: artist (the engine writes the artist name), year (the engine writes the store year; never for CLASSIC songs), album (only a real album, not a single), era (CLASSIC songs only, as a decade: «الثمانينات»), other (a short fact). Vary the clue kind across the batch. A clue never holds a word of the title, a lyric, or a label like «الفنان:».',
  'Vary the artists: no two items by the same artist in one batch.',
  'The answer is the song title, typed. If people would not agree on how to write its title in Arabic, choose another song.',
].join('\n');
/**
 * من أول نغمة from a pinned song list («زمن الطيبين»): classics, no tiers by
 * year, no store year or album as a clue, one song per singer.
 */
export const FIRST_NOTE_PINNED_TASK_GUIDANCE = [
  '## FIRST NOTE TASK',
  `من أول نغمة is an auction. Both teams see one clue, then bid on how few seconds of the song they need to name it (${FIRST_NOTE_MAX_BID_SECONDS} at most). The winner hears exactly that many seconds and types the title.`,
  'Each item is ONE song from the SONG CATALOG below, named by its id. These are classics a person pinned to one recording; the engine cuts a clip of the singer that does not sing the title.',
  "Each slot names its fame in its Direction (ICON or KNOWN); choose from that fame's list. ICON: a song today's 20–35 year-olds know even if they never lived it. KNOWN: a song those raised on it with their parents know.",
  'Clues: artist (the engine writes the singer), era (only where the catalog lists one; the engine writes the decade), other (the colour and country of the song, e.g. «طرب كويتي», «طرب حضرمي»). Never a year, never an album, never a word of the title or a lyric, never a label like «الفنان:».',
  'One song per singer first; a singer twice only once every singer of that fame in the catalog has a song in the batch. Never one song twice.',
  'The answer is the song title; the catalog gives it. Add only other names fans really use for it.',
].join('\n');
/** Steps a slider may fall back to, roundest first. */
const CLOSEST_ROUND_STEPS = [
  1000, 500, 250, 200, 100, 50, 25, 20, 10, 5, 2, 1,
] as const;
/**
 * The step a derived مين أقرب answer can actually be reached on.
 *
 * When the answer is computed from the prompt — 22 teams home and away is 462
 * matches — the answer is fixed and only the step is a choice. A model that
 * picks a tidy step of 10 for a range starting at 50 has authored a slider
 * that cannot land on its own answer, and the screen rightly blocks it; the
 * first real عالم الألغاز batch lost four of five candidates that way. The
 * Skill's rule for this case is "change the step, never move an endpoint,
 * never round the answer", and that rule is arithmetic, so it is applied here
 * rather than asked of the model: the roundest step, no coarser than the one
 * stated, that reaches both the answer and the far end of the range.
 *
 * Returns nothing for values that are not whole numbers or a range that is
 * not a range — those are left exactly as stated for the screen to judge.
 */
export function settleClosestGrid(input: {
  min: number;
  max: number;
  step: number;
  correctValue: number;
}): { step: number; stepsFromMin: number } | undefined {
  const { min, max, step, correctValue } = input;
  if (
    ![min, max, correctValue].every(Number.isInteger) ||
    !(step > 0) ||
    max <= min ||
    correctValue < min ||
    correctValue > max
  )
    return undefined;
  const reaches = (candidate: number) =>
    (correctValue - min) % candidate === 0 && (max - min) % candidate === 0;
  const settled =
    Number.isInteger(step) && reaches(step)
      ? step
      : CLOSEST_ROUND_STEPS.find(
          (candidate) => candidate <= step && reaches(candidate),
        );
  // A stated step below 1 (0.5) has no rounder step under it; whole numbers
  // are always reachable in ones.
  const resolved = settled ?? 1;
  return { step: resolved, stepsFromMin: (correctValue - min) / resolved };
}
/**
 * Extends a candidate generation schema with an explicit `slotIndex` property
 * for jobs with pinned creative slots. Preserves strict-mode requirements by
 * marking the property in `required` and keeping `additionalProperties: false`.
 */
export function schemaWithCreativeSlots(
  baseSchema: Record<string, unknown>,
): Record<string, unknown> {
  const candidatesProp = (
    baseSchema.properties as {
      candidates: {
        type: string;
        items: {
          type: string;
          additionalProperties: boolean;
          required: string[];
          properties: Record<string, unknown>;
        };
      };
    }
  ).candidates;
  const baseItems = candidatesProp.items;
  return {
    ...baseSchema,
    properties: {
      ...(baseSchema.properties as Record<string, unknown>),
      candidates: {
        ...candidatesProp,
        items: {
          ...baseItems,
          required: ['slotIndex', ...baseItems.required],
          properties: {
            slotIndex: {
              type: 'integer',
              description:
                '0-based index of the assigned creative slot (from 0 to count-1) matching the slot directive in the prompt.',
            },
            ...baseItems.properties,
          },
        },
      },
    },
  };
}
/**
 * What the Skills cannot say generically, said once for Closest.
 *
 * The Skill text is already in the prompt verbatim; this restates only the two
 * rules a generator most often breaks — author the span before looking at the
 * answer, and make the target reachable on the step grid — plus the Scope's
 * intent, so the batch does not drift into arithmetic drills.
 */
/**
 * Originality, stated last for every mechanic.
 *
 * Position is the point. Closest carried this inside its own task block and so
 * ended on it; the multiple-choice path had no task guidance at all, so an RYO
 * prompt finished on three generic lines and its nearest mention of retired
 * subjects sat thousands of characters earlier, inside a Scope file. The Phase
 * 2m pilot returned three verbatim copies of that Scope's worked examples.
 *
 * One block, appended to every prompt, so neither mechanic depends on where a
 * document happened to say it — and so there is one place to change it.
 */
export const ORIGINALITY_GUIDANCE = [
  'ORIGINALITY — read this before you write anything.',
  '',
  'You have been shown worked examples, in the mechanic profile and in the Scope',
  'exemplars. They are there to teach you which PROPERTIES make an item work:',
  'the shape of a good misconception, what makes a distractor plausible, where',
  'the uncertainty should sit. Study them for that.',
  '',
  'Every example you have been shown is a RETIRED SUBJECT. It has already been',
  'authored and is not available. Specifically:',
  '  - do not copy or paraphrase an example question;',
  '  - do not reuse its subject, its answer target, or its option set;',
  '  - do not reproduce one with a value, a name or a number changed;',
  '  - do not keep its concept and merely reword the prompt. Superficial wording',
  '    changes do not make an item new, and a reviewer reads the concept too.',
  '',
  'Author genuinely new questions inside this same World, Scope and mechanic,',
  'carrying the same properties the examples demonstrate. Everything else still',
  'applies: the answer must be factually defensible, the distractors genuinely',
  'plausible, and the uncertainty real enough that the opposing team has a',
  'decision to make.',
  '',
  'If a concept you are considering is one of the examples, discard it and think',
  'of another. That is the work.',
].join('\n');
/**
 * What the Skills cannot say generically, said once for RYO.
 *
 * The multiple-choice path previously appended nothing, so its prompt ended on
 * generic formatting instructions while Closest ended on mechanic rules.
 */
/**
 * إكس أو المتحرك candidates: the اقرأ خصمك shape without its bet.
 *
 * `estimatedConfidence` is the Steal/Trust hypothesis, and the screen reads it
 * as one. A Moving XO item carries no such bet, so the field is not asked for
 * rather than asked for and ignored.
 */
export const MOVING_XO_CANDIDATE_SCHEMA: Record<string, unknown> = (() => {
  const ryoItem = (
    (RYO_CANDIDATE_SCHEMA.properties as Record<string, unknown>).candidates as {
      items: Record<string, unknown>;
    }
  ).items;
  const { estimatedConfidence: _bet, ...properties } =
    ryoItem.properties as Record<string, unknown>;
  void _bet;
  return {
    ...RYO_CANDIDATE_SCHEMA,
    properties: {
      candidates: {
        type: 'array',
        items: {
          ...ryoItem,
          required: (ryoItem.required as string[]).filter(
            (field) => field !== 'estimatedConfidence',
          ),
          properties: {
            ...properties,
            concept: {
              type: 'string',
              description:
                'The puzzle in one line, before any wording exists: what the team works out, and the natural mistake a rushed team makes.',
            },
            options: {
              type: 'array',
              minItems: 4,
              maxItems: 4,
              items: {
                type: 'object',
                additionalProperties: false,
                required: ['id', 'label'],
                properties: {
                  id: { type: 'string' },
                  label: { type: 'string' },
                },
              },
            },
          },
        },
      },
    },
  };
})();
export const MOVING_XO_TASK_GUIDANCE = [
  'GAMEPLAY-FIRST INTENT. This is a turn of X-O. One team is on turn, sees the',
  'puzzle on the shared screen and taps one of three text buttons on a phone.',
  'Right: they play a move on the board. Wrong: the turn passes and they play',
  'nothing. There is no bet and no opponent prediction — only: can this team',
  'work it out, together, before the clock runs out?',
  '',
  'THE CLOCK. A team has about fifteen seconds. Everything is read aloud once',
  'and solved in the head:',
  '  - the prompt is at most two short sentences, in plain Arabic;',
  '  - at most three numbers or three named things to hold in mind;',
  '  - one step of insight, or two short steps — never a chain;',
  '  - each option is a few words at most, readable at a glance on a phone.',
  'If the fair way to solve it needs a pen, it is the wrong puzzle for this mechanic.',
  '',
  'Author each item in this order, and fill the schema fields in this order:',
  '  1. concept — the puzzle and the natural mistake, before any wording exists.',
  '  2. prompt, then exactly four options and correctOptionId.',
  '  3. distractorRationale — one entry per INCORRECT option: the specific mistake that produces it.',
  '  4. factualClaims — the derivation that proves the correct option, step by step, and why each other option fails.',
  '',
  'SOLVED, NOT RECALLED. Everything needed is in the prompt or is something',
  'every player knows. A team that has never heard of the subject must still be',
  'able to answer. No trivia, no dates, no records.',
  '',
  'EXACTLY ONE OPTION IS RIGHT. Solve the puzzle yourself from the prompt alone',
  'and check all four options against it. If a second option can be defended',
  'by any reasonable reading, rewrite the prompt until it cannot.',
  '',
  'EACH WRONG OPTION IS A REAL MISTAKE. It is the answer a specific, natural',
  'slip produces — the rushed reading, the off-by-one, the trap the puzzle',
  'sets. An option nobody would pick turns four choices into three.',
  '',
  'FAIR TO GUESS, WORTH SOLVING. One in four is luck; the puzzle must reward',
  'the team that thinks. Never make the correct option stand out by length,',
  'by being the middle value, or by being the only "careful" wording, and vary',
  'which position holds it across the batch.',
  '',
  'Text only. The prompt must not refer to a picture, a shape or a diagram:',
  'you draw nothing. A pattern is written with words or emoji in the prompt itself.',
  '',
  'DRAWN BY THE ENGINE. A slot whose Direction begins DRAWN BY THE ENGINE is not',
  'yours to author: the engine draws its picture, writes its question and sets',
  'its answer, and discards whatever you return for it. For such a slot return',
  'the shortest valid item you can and spend no thought on it.',
].join('\n');
/**
 * اقرأ خصمك inside عالم الألغاز — owner decision 2026-11-25.
 *
 * Everywhere else the item itself is pitched to be hard to call. Here the
 * owner wants the opposite: the same plain "you know it or you don't"
 * question the knowledge Worlds ask («ما اسم هذه اللعبة؟»), so that all the
 * doubt sits between the two teams. This replaces the general guidance and
 * its difficulty mix rather than adding to them — the two contradict.
 */
export const PUZZLES_RYO_TASK_GUIDANCE = [
  'GAMEPLAY-FIRST INTENT. One team answers on a phone; the other team does not',
  'answer — it bets, blind, on whether they got it right: Steal or Trust. In this',
  'World the bet is a read of PEOPLE, not of the question. The item is direct and',
  'fair; what the other team must work out is whether this team really knew it',
  'or is acting sure.',
  '',
  'So write the plain question, the kind asked across a table:',
  '  - one direct question with one plain answer — a team either has it at once or is guessing, and knows which;',
  '  - medium leaning EASY. An easy item is good here: it makes the other team hesitate ("surely they got that… did they?");',
  '  - NEVER a trap. No trick wording, no catch, no "the obvious answer is wrong". A team fooled by the item has nothing to bluff;',
  '  - NEVER a multi-step puzzle. One look, one recall, or one short sum in the head;',
  '  - a short prompt — one sentence where possible.',
  '',
  'Riddles, proverbs and everyday word knowledge ARE allowed for this mechanic in',
  'this World, although they are known rather than worked out. Use only the ones',
  'people really say and really know; a rare one is a lottery, not a read.',
  '',
  'Author each item in this order, and fill the schema fields in this order:',
  '  1. concept — the plain thing being asked, before any wording exists.',
  '  2. prompt, then exactly four options and correctOptionId.',
  '  3. distractorRationale — one entry per INCORRECT option: why a guessing team might pick it.',
  '  4. estimatedConfidence — aim for "likely". "even" is fine. Never "unlikely" or "near-impossible".',
  '  5. factualClaims — the fact, the sum or the accepted wording that proves the correct option.',
  '',
  'EXACTLY ONE OPTION IS RIGHT, and nobody could argue for another: no riddle',
  'with two accepted answers, no proverb with two common endings, no word with',
  'two fair opposites among the options.',
  '',
  'THE WRONG OPTIONS ARE WHAT A GUESSER PICKS. Same kind of thing as the answer,',
  'same length, same register. A team that does not know must have a real one-',
  'in-four hope — that hope is what lets it act confident. Never put the answer',
  'inside the prompt, and vary which position holds it across the batch.',
  '',
  'Text only. Nothing is drawn yet.',
].join('\n');
export const RYO_TASK_GUIDANCE = [
  'GAMEPLAY-FIRST INTENT. Design the Steal/Trust decision before choosing the',
  'question. The subject must come from the resolved World and Scope, but the',
  'reason this item exists is that an opposing team must predict whether the',
  'answering team will get it right.',
  '',
  'This mechanic is a bet, not a quiz. The opposing team does not answer — they',
  'choose Steal or Trust, blind, betting on whether the answering team gets it',
  'right. A failed steal costs them a point, so the bet has to be hard to call.',
  '',
  'Author each item in this order, and fill the schema fields in this order:',
  '  1. concept — the knowledge or misconception the item turns on, before any wording exists.',
  '  2. prompt, then exactly 4 options ("a", "b", "c", "d") and correctOptionId.',
  '  3. distractorRationale — EXACTLY 3 entries (one per INCORRECT option ONLY, keyed by its id, saying why a real player might pick it). NEVER include correctOptionId in distractorRationale.',
  '  4. estimatedConfidence — one of near-certain / likely / even / unlikely / near-impossible, with a line of reasoning.',
  '  5. factualClaims — one or more concise statements asserting the answer-critical fact or logical derivation that proves the correct option. For knowledge questions, state the verifiable real-world fact. For self-contained puzzles or wordplay, state the definitive rule, mathematical calculation, or lexical derivation.',
  '',
  'THE CERTAINTY TEST. Would a reasonable opposing team have to think about Steal',
  'or Trust? If almost everyone knows the answer they always steal; if almost',
  'nobody does they always trust. Either way the decision answers itself and the',
  'item is wasted. Aim for "likely" or "even".',
  '',
  'Difficulty changes the knowledge demand and how plausible the alternatives',
  'feel. It must never come from ambiguity, trick wording, an unstated criterion',
  'or a disputable answer. Easy, medium and relatively difficult items all have',
  'to be clear, fair and factually defensible. Difficulty is not proof that the',
  'opponent-prediction decision will work; apply the certainty test separately.',
  '',
  'Every option must be defensible. If you cannot say in one sentence why a real',
  'player might choose an incorrect option, that option is filler — replace it',
  'rather than writing a better sentence for it. Three obviously-wrong options',
  'turn a hard question into an easy one.',
  '',
  'THE 40-80% CONFIDENCE SWEET SPOT (BLUFF TENSION).',
  'The core mechanic of Read-Your-Opponent is opponent prediction, not trivia recall.',
  'If answering team certainty is near 100% (e.g. elementary plurals like "كتاب -> كتب" or',
  '"طفل -> أطفال", universally known facts, or obvious common sense), the opponent always',
  'steals with zero hesitation. The game collapses.',
  'If answering team certainty is near 0% (obscure facts no human knows), the opponent',
  'always trusts. The game collapses.',
  'Every valid item MUST land in the contested 40-80% confidence sweet spot ("likely" or "even"),',
  'where the answering team might know it or might fall for a plausible misconception.',
  '',
  'NEGATIVE ANTI-PATTERNS (THESE ARE REJECTED AUTOMATICALLY):',
  '  - NEVER write elementary school grammar or common vocabulary (FAIL: "جمع كتاب؟ كتب").',
  '  - NEVER write unsolvable anagrams (FAIL: Clue letters "ن م ب ج" but answer is "منجا" — missing "ا" and dropping "ب"). Clue letters must match answer letters with 100% multiset precision.',
  '  - NEVER leak the answer in the prompt text (FAIL: Clue asks "ما الحيوان في جملة طائر العصفور يغرد؟" with answer "العصفور"). The answer must never appear in the prompt.',
].join('\n');
export const CLOSEST_TASK_GUIDANCE = [
  'GAMEPLAY-FIRST INTENT. Design the estimation conversation before choosing the',
  'fact or writing the prompt. The item should give ordinary players plausible',
  'competing guesses, something to discuss, and a meaningful slider decision.',
  'Keep internal reasoning concise so all requested items fit comfortably inside the output token budget.',
  '',
  'Author each item in this order, and fill the schema fields in this order:',
  '  1. concept — the idea, before any wording or number. Then apply the anchor test below.',
  '  2. answerBasis — "reasoning" or "knowledge-anchored" (see 3 below).',
  '  3. playerReasoningStrategy — how a player WITHOUT the exact answer still gets close.',
  '  4. prompt — the Arabic question. For "reasoning" it must carry every number the strategy needs.',
  '  5. domainDescription, min, max, step — the natural span for this KIND of quantity, decided WITHOUT looking at the answer.',
  '  6. correctValue, then stepsFromMin — compute correctValue = min + stepsFromMin * step and check it holds exactly.',
  '  7. factualClaims — one or more concise statements asserting the exact quantity, record, or derivation proving the correct value. For knowledge questions, state the verifiable real-world fact. For reasoning problems, state the derivation.',
  '',
  'TWO VALID DIRECTIONS. Closest takes both, and neither is lesser:',
  '  - knowledge-anchored — the answer is a real quantity. A team that knows it wins; a team',
  '    that reasons from ordinary familiarity lands close. A factual answer is NOT a defect.',
  '  - reasoning — the prompt supplies what is needed and the answer is derived from it.',
  'Check the World and Scope sections: most Worlds permit both, some permit only one.',
  'If a Scope restricts you to reasoning, a knowledge question is good work in the wrong place.',
  '',
  'Do not author a worksheet problem that supplies every number and the exact',
  'operation, leaving only straightforward arithmetic. A reasoning prompt may',
  'supply necessary information, but the play must still be estimation,',
  'visualisation, comparison or approximation with room for competing guesses.',
  '',
  'THE ANCHOR TEST. Before writing anything else, answer: does a team that does NOT',
  'know the exact answer still have somewhere to stand — familiarity with the subject,',
  'or information you supplied? If neither, the question is a lottery. Discard it.',
  'The test is not "is the answer a fact". It is "is there a way in".',
  '',
  'Three concepts that are always rejected, whatever the subject:',
  '  - an answer that MOVES (a career total, a current record, a count that grows with new discoveries) — it cannot be graded once it drifts. Pin it to a stated date or choose another quantity;',
  '  - an undefined comparison set ("the average of major cities") — if the set is not stated, the question has no answer;',
  '  - a subject so specialist that only an enthusiast could place it at all.',
  '',
  'Never centre the range on the answer, never stretch an endpoint to admit it, and never derive bounds from a tolerance.',
  'If the answer does not land on the grid, change the STEP to another the domain justifies — never move an endpoint, never round the answer.',
  'Prefer one shared span across comparable questions over a bespoke range per item.',
  'Numbers should be reasonable to reach on a phone slider: aim for a span the step divides into at least a few dozen positions, not three or four.',
  '',
  'FIVE AUTHORABLE SLIDERS. Set sliderMode for every item to match its Direction:',
  '  - numeric-references — REQUIRED whenever Direction begins SLIDER: numeric-references (NEVER emit numeric-range for such a slot). The player reads a numeric scale whose ends show named examples and their true values. min/max are those examples’ values, leftAnchor/rightAnchor name them (non-empty Arabic labels). The target is a third comparable quantity in the same unit and context. The prompt names the target and measurement but does not state its value. Put all three measured facts in factualClaims (at least 3 claims: left reference, right reference, target) for source review. The two references must be real, independently verifiable and distinct; never derive endpoints from the answer.',
  '  - between-anchors — REQUIRED whenever Direction begins SLIDER: between-anchors (NEVER emit numeric-range for such a slot).',
  '  - colour-hue — REQUIRED whenever Direction begins SLIDER: colour-hue (NEVER emit numeric-range for such a slot). The player sees the retrieved picture in colour for 3 seconds, then it turns greyscale and they pick the exact hue on a 0..360° colour wheel. Pick ONE vivid, unmistakably chromatic visible part (red, orange, yellow, green, cyan, blue, purple, pink — NEVER black, white, grey, silver, or brown!). Fill imageSubject/imageSubjectAr/imageKind/imageAltText AND colourTargetPart (identifying the exact visible garment/hair/eye/hat part), set min: 0, max: 360, step: 1, correctValue: approximate integer hue 0..359 (the engine measures the exact pixel hue from the retrieved picture), stepsFromMin: correctValue, unit: "", leftAnchor: "", rightAnchor: "", displayFormat: "number", and leave all voice/audio fields empty/0. Never state the colour name in the prompt!',
  '  - voice-mimic — REQUIRED whenever Direction begins SLIDER: voice-mimic (NEVER emit numeric-range for such a slot). Players listen to a short iconic voice clip (3-8s) and record their own imitation; AI scores similarity 0..100%. Ask players in lively Saudi Arabic to imitate an unforgettable, globally famous short shout, jutsu/attack cry, or signature laugh that exists as a recognizable short clip (NEVER obscure dialogue). Set min: 0, max: 100, step: 1, correctValue: 100, stepsFromMin: 100, unit: "%", displayFormat: "number", leftAnchor: "", rightAnchor: "", colourTargetPart: "", fill voiceClipKind ("speech" or "sound-effect"), voiceMaxRecordSeconds (5..8), voiceCharacterOrSource, voiceReferenceTranscript, AND audioSubject/audioSubjectAr/audioCue/audioSourceContext (leave image fields empty). Write audioSubject and audioCue in clean English + canonical Japanese Romaji (NEVER Arabic or split jutsu names — e.g. audioSubject: "Kakashi Hatake", audioCue: "Kakashi shouting Raikiri"; audioSubject: "Sasuke Uchiha", audioCue: "Sasuke shouting Chidori"; audioSubject: "Pain", audioCue: "Pain shouting Shinra Tensei").',
  '  - numeric-range — the default ONLY when Direction does NOT begin with SLIDER: numeric-references, SLIDER: between-anchors, SLIDER: colour-hue, or SLIDER: voice-mimic. leftAnchor, rightAnchor, colourTargetPart, and all voice/audio fields are empty (0 for voiceMaxRecordSeconds).',
  'A between-anchors item is a POSITION question. The player sees a bare line with a label at each end and NO numbers, and places a mark where the thing falls:',
  '  - the line is a rich, well-known continuous order with at least 20 distinct positions — e.g., days of the year (1..365), letters of the alphabet (1..28), or a canonical story/series timeline (such as episode or chapter progression from a famous early event to a famous late event). NEVER use tiny discrete lists (like 1..7) or cyclical 1..12 character birthday months;',
  '  - leftAnchor is the thing/event at min and rightAnchor the thing/event at max, each a short Arabic label («1 يناير» ↔ «31 ديسمبر», or «مهمة أرض الأمواج» ↔ «نهاية حرب النينجا الرابعة»). The prompt names both ends in the same words;',
  '  - correctValue is the position of the asked thing/event in that order, step is 1, unit is empty;',
  '  - the prompt never states a position, a count, a fraction, or a self-answering ordinal clue ("directly before/after the Nth...") — the player has no number to read, so a number or ordinal relation in the prompt is either a leak or noise;',
  '  - NEVER pick a thing that falls in the middle fifth of the line, and avoid the two ends: a mark left in the centre must not win. Good targets sit clearly off-centre and still take thought to place;',
  '  - the asked thing must have ONE fixed position everyone would accept (a fixed calendar date, a letter in the standard order, or a canonical episode/chapter milestone in the story). A lunar-calendar date moves — never use one.',
  '',
  'DRAWN BY THE ENGINE. A slot whose Direction begins DRAWN BY THE ENGINE is not yours to author: the engine draws its picture and sets its answer itself, and discards whatever you return for it. For such a slot return the shortest valid item you can (a one-line prompt, numeric-range, min 0, max 100, step 1, correctValue 1) and spend no thought on it.',
].join('\n');
import {
  GenerationPlannerService,
  GenerationPlan,
} from './generation-planner.service';
import { isRecognitionMechanic } from '../domain/duplicate-rule';
import {
  formatOwnerRejections,
  type OwnerRejection,
} from '../domain/owner-rejections';
export interface GenerateInput {
  jobId: string;
  leaseEpoch: number;
  attempt: number;
  context: ResolvedAuthoringContext;
  count: number;
  generationSpec?: GenerationSpecification;
  difficulty?: RyoRequestedDifficulty | string | null;
  batchGuidance?: string | null;
  generationPlan?: GenerationPlan | null;
  /** Prompts already in this Scope's library; see `formatExistingContent`. */
  existingPrompts?: readonly string[];
  /** The Scope's answer-library names; see `formatAnswerLibrary`. */
  answerLibrary?: readonly AnswerLibraryPromptEntry[];
  /** Odd piece only: cars the owner's photo library can supply. */
  vehiclePhotoLibrary?: readonly VehiclePhotoHostSummary[];
  /**
   * `metadata.entityId` of what the library already holds, so a number taken
   * from a dataset is not asked again in a later batch.
   */
  existingEntityIds?: readonly string[];
  /** رسالة من المسافر: places an earlier batch refused, drawn last. */
  triedEntityIds?: readonly string[];
  /** Recent «ممل» / «غامض» rejections; see `formatOwnerRejections`. */
  ownerRejections?: readonly OwnerRejection[];
  /**
   * A replacement round: `count` candidates written after the ones the job
   * already holds. `generationPlan.slots` are the round's own, in order.
   */
  replacement?: {
    round: number;
    /** Ordinal of the round's first candidate. */
    firstOrdinal: number;
    /** The pinned plan's slot each candidate of the round stands in for. */
    slotIndexes: readonly number[];
  };
}
/**
 * The ledger id of a replacement round's one paid call. The round is part of
 * it, so a job that comes back after a crash can tell which rounds it has
 * already paid for (`replacementReservationPrefix`).
 */
export const replacementReservationPrefix = (
  jobId: string,
  round: number,
): string => `${jobId}:generation:r${round}:`;
export const replacementReservationId = (
  jobId: string,
  round: number,
  attempt: number,
): string => `${replacementReservationPrefix(jobId, round)}${attempt}`;
export const EXISTING_CONTENT_MAX_ITEMS = 80;
export const EXISTING_CONTENT_MAX_CHARS = 160;
/**
 * The questions this Scope already holds, as a list the generator must not
 * repeat.
 *
 * The screen has always rejected a repeat — but only after it was paid for.
 * A generator that is never shown the library walks straight back to the
 * same handful of natural examples (the first Puzzles re-run re-authored
 * «الرقم 7 من 1 إلى 300» and «30 واحد في قروب» number for number), and each
 * one costs a candidate. Showing it the list is what makes the second batch
 * different from the first.
 *
 * Newest last and capped: the most recent items are the ones a model is most
 * likely to produce again.
 */
export function formatExistingContent(
  prompts: readonly string[] | undefined,
  /** `subjects`: a recognition challenge, where the answer IS the question. */
  kind: 'questions' | 'subjects' = 'questions',
): string | undefined {
  const seen = new Set<string>();
  const lines: string[] = [];
  for (const raw of prompts ?? []) {
    const line = String(raw ?? '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!line || seen.has(line)) continue;
    seen.add(line);
    lines.push(
      line.length > EXISTING_CONTENT_MAX_CHARS
        ? `${line.slice(0, EXISTING_CONTENT_MAX_CHARS)}…`
        : line,
    );
  }
  if (!lines.length) return undefined;
  return [
    '## ALREADY IN THE LIBRARY — DO NOT REPEAT',
    ...(kind === 'subjects'
      ? [
          'These answer subjects are already used for this challenge in this',
          'Scope. The picture or sound IS the question here, so a candidate',
          'whose answer is any of them — under any spelling, nickname or',
          'wording — is rejected automatically and wasted. A line that ends in',
          'a presentation, like (close-up), is used up for that presentation',
          'only. Choose OTHER subjects:',
        ]
      : [
          'These questions already exist in this Scope for this challenge. A candidate that asks any of',
          'them again is rejected automatically and wasted — and so is the same',
          'question with the wording changed, and the same scenario with the same',
          'numbers. Author NEW items: a different scenario and different numbers',
          'from every line below. The same answer is fine when the question is',
          'genuinely another one.',
        ]),
    ...lines.slice(-EXISTING_CONTENT_MAX_ITEMS).map((line) => `  - ${line}`),
  ].join('\n');
}
/** One answer-library name as the generator is shown it. */
export interface AnswerLibraryPromptEntry {
  key: string;
  label: string;
  kind?: string;
}
export const ANSWER_LIBRARY_PROMPT_MAX_ITEMS = 400;
/**
 * The Scope's answer-library names, compactly, so a Combo candidate whose
 * answer is one of them names its key (answer autocomplete, 2026-12-05).
 * One line per name: `key | label | kind`.
 */
export function formatAnswerLibrary(
  entries: readonly AnswerLibraryPromptEntry[] | undefined,
): string | undefined {
  if (!entries?.length) return undefined;
  const lines = entries
    .slice(0, ANSWER_LIBRARY_PROMPT_MAX_ITEMS)
    .map(
      (entry) =>
        `  - ${entry.key} | ${entry.label}${entry.kind ? ` | ${entry.kind}` : ''}`,
    );
  return [
    '## ANSWER LIBRARY (key | name | kind)',
    'Players answer by picking a name from this list. When your answer is one of these names, set answerKey to its key exactly as written and answerKind to its kind. When it is not in the list, leave both empty. Never invent a key.',
    ...lines,
  ].join('\n');
}
export interface BuildPromptOptions {
  existingPrompts?: readonly string[];
  ownerRejections?: readonly OwnerRejection[];
  /** من أول نغمة only: the songs this batch picks from. */
  songCatalog?: FirstNoteSongCatalog | null;
  /**
   * من أول نغمة only: the pinned songs of the Scope cannot fill the batch,
   * so the model names the songs itself; see `first-note-open-songs.ts`.
   */
  openSongs?: OpenSongsBatch | null;
  /** من أول نغمة only: the Scope asks a closed list of cartoon themes. */
  themes?: ThemeBatch | null;
  /** رسالة من المسافر only: the places drawn for the slots, in order. */
  travelPlans?: readonly TravelCallPlan[] | null;
  /** Odd piece only: cars the owner's photo library can supply. */
  vehiclePhotoLibrary?: readonly VehiclePhotoHostSummary[];
  /** Combo only: the Scope's answer-library names; see `formatAnswerLibrary`. */
  answerLibrary?: readonly AnswerLibraryPromptEntry[];
  difficulty?: RyoRequestedDifficulty | string | null;
  ryoDifficultyTargets?: Readonly<RyoDifficultyTargets> | null;
  batchGuidance?: string | null;
  generationPlan?: GenerationPlan | null;
}
export function buildRyoDifficultyGuidance(
  difficulty: RyoRequestedDifficulty = 'mixed',
  targetsOverride?: Readonly<RyoDifficultyTargets> | null,
  fallbackResolver?: () => RyoDifficultyTargets,
): string {
  const targets =
    targetsOverride ??
    (difficulty === 'mixed'
      ? (fallbackResolver?.() ?? DEFAULT_RYO_DIFFICULTY_TARGETS)
      : resolveEffectiveRyoDifficultyTargets(difficulty)!);
  return [
    'EXPERIMENTAL DIFFICULTY MIX — batch guidance, not a quality score:',
    ...(difficulty !== 'mixed'
      ? [`  - requested difficulty mode: ${difficulty}`]
      : []),
    `  - easy: ${targets.easy}%`,
    `  - medium: ${targets.medium}%`,
    `  - relatively difficult: ${targets.relativelyDifficult}%`,
    'Aim for this mix across batches; do not force exact quotas in a small batch.',
    'These targets are configurable and unvalidated. They do not measure player',
    'performance and do not override the certainty, clarity or fairness rules.',
  ].join('\n');
}
/** The generation prompt and where its repeating parts end. */
export interface GenerationPromptParts {
  prompt: string;
  /** Everything before the batch's own part. */
  stable: string;
  cacheablePrefixLengths: number[];
}

/** Scope knowledge without its family blocks, and those blocks. */
function splitKnowledgeFamilies(knowledge: string): {
  prose: string;
  families: string[];
} {
  const families: string[] = [];
  const prose = knowledge.replace(
    /```akwaan-families\s*\n[\s\S]*?\n```/g,
    (block) => {
      families.push(block);
      return '';
    },
  );
  return { prose, families };
}

/** The mechanic's task guidance: what never changes, and what a batch sets. */
function taskGuidanceOf(
  context: Pick<ResolvedAuthoringContext, 'mechanicKey' | 'worldKey'>,
  answerMode: GeneratorAnswerMode,
  options: BuildPromptOptions | undefined,
  ryoDifficulty: RyoRequestedDifficulty,
  fallbackTargetsResolver?: () => RyoDifficultyTargets,
): { stable: string[]; batch: string[] } {
  const always = (...stable: Array<string | null | undefined>) => ({
    stable: stable.filter((text): text is string => Boolean(text)),
    batch: [],
  });
  if (answerMode === 'closest') return always(CLOSEST_TASK_GUIDANCE);
  if (answerMode === 'odd_piece') {
    return always(
      ODD_PIECE_TASK_GUIDANCE,
      formatVehiclePhotoLibrary(options?.vehiclePhotoLibrary),
    );
  }
  if (answerMode === 'match') {
    if (context.mechanicKey === BOMB_SLUG) return always(BOMB_TASK_GUIDANCE);
    if (context.mechanicKey === QASSA_ATHAR_SLUG) {
      return always(QASSA_ATHAR_TASK_GUIDANCE);
    }
    if (context.mechanicKey !== FIRST_NOTE_SLUG) {
      return always(COMBO_TASK_GUIDANCE);
    }
    if (options?.themes) {
      return {
        stable: [themeTaskGuidance(FIRST_NOTE_MAX_BID_SECONDS)],
        batch: [formatThemeBatch(options.themes.entries)],
      };
    }
    if (options?.openSongs) {
      return {
        stable: [],
        batch: [
          openSongGuidance({
            maxBidSeconds: FIRST_NOTE_MAX_BID_SECONDS,
            maxOriginalYear: options.openSongs.scope.maxOriginalYear,
            singers: [
              ...new Set(
                options.openSongs.scope.songs.map((song) => song.artist.nameAr),
              ),
            ],
            used: usedSongLabels(
              options.openSongs.scope,
              options.openSongs.usedEntityIds,
            ),
            latinSingers: showsLatinSingers(options.openSongs.scopeKey),
            spares: OPEN_SONG_SPARES,
            pinned: (options.openSongs.pins ?? []).map((song) => song.pinned!),
          }),
        ],
      };
    }
    if (options?.songCatalog?.songs.length) {
      return {
        stable: [
          options.songCatalog.songs.some((song) => song.pinned)
            ? FIRST_NOTE_PINNED_TASK_GUIDANCE
            : FIRST_NOTE_CATALOG_TASK_GUIDANCE,
        ],
        batch: [formatFirstNoteSongCatalog(options.songCatalog)],
      };
    }
    return always(FIRST_NOTE_TASK_GUIDANCE);
  }
  if (answerMode === 'travel_call') {
    return {
      stable: [TRAVEL_CALL_TASK_GUIDANCE],
      batch: [formatTravelCallPlaces(options?.travelPlans ?? [])],
    };
  }
  if (context.mechanicKey === MOVING_XO_SLUG) {
    return always(MOVING_XO_TASK_GUIDANCE);
  }
  if (context.mechanicKey === MARHALA_SLUG)
    return always(MARHALA_TASK_GUIDANCE);
  if (context.worldKey === 'puzzles') return always(PUZZLES_RYO_TASK_GUIDANCE);
  return {
    stable: [RYO_TASK_GUIDANCE],
    batch: [
      buildRyoDifficultyGuidance(
        ryoDifficulty,
        options?.ryoDifficultyTargets,
        fallbackTargetsResolver,
      ),
    ],
  };
}

/**
 * Shared canonical prompt composer used by both `CandidateGeneratorService`
 * and `EngineJobAdminService` preflight/submit cost estimation so token
 * estimates and actual execution reservations derive from the exact same text.
 *
 * The parts that repeat come first, so a provider can cache them: the
 * mechanic's, then the cell's, then the batch's own (its families, count,
 * plan, guidance, avoid list and rejections).
 */
export function composeGenerationPromptParts(
  context: Pick<
    ResolvedAuthoringContext,
    'mechanicKey' | 'worldKey' | 'scopeKey'
  > &
    Partial<
      Pick<
        ResolvedAuthoringContext,
        | 'global'
        | 'mechanic'
        | 'world'
        | 'scope'
        | 'knowledge'
        | 'exemplars'
        | 'canonicalFamilies'
      >
    >,
  count: number,
  // `top_5` reaches here only to keep the request hash honest: every family of
  // it is composed, so the batch is fullyComposed and the model is never
  // called. The prompt it builds is never sent.
  answerMode: GeneratorAnswerMode = 'multiple_choice',
  options?: BuildPromptOptions,
  fallbackTargetsResolver?: () => RyoDifficultyTargets,
): GenerationPromptParts {
  const resolvedDifficulty =
    answerMode === 'closest'
      ? resolveRequestedDifficulty('closest', options?.difficulty)
      : answerMode === 'match'
        ? // Match mechanics have separate authoring difficulty contracts.
          resolveRequestedDifficulty(
            context.mechanicKey === BOMB_SLUG ||
              context.mechanicKey === FIRST_NOTE_SLUG
              ? context.mechanicKey
              : 'combo',
            options?.difficulty,
          )
        : answerMode === 'odd_piece'
          ? resolveRequestedDifficulty('odd-piece', options?.difficulty)
          : answerMode === 'travel_call'
            ? resolveRequestedDifficulty(TRAVEL_CALL_SLUG, options?.difficulty)
          : // Three mechanics author in options. اقرأ خصمك and المرحلة each
          // take their own difficulty mix; إكس أو المتحرك has one level.
          resolveRequestedDifficulty(
            context.mechanicKey === MOVING_XO_SLUG
              ? MOVING_XO_SLUG
              : context.mechanicKey === MARHALA_SLUG
                ? MARHALA_SLUG
                : 'read-your-opponent',
            options?.difficulty,
          );
  const normalizedGuidance = normalizeBatchGuidance(options?.batchGuidance);
  const planner = new GenerationPlannerService();
  const generationPlan =
    options?.generationPlan ??
    planner.plan({
      worldKey: context.worldKey ?? '',
      scopeKey: context.scopeKey ?? '',
      mechanicKey: context.mechanicKey ?? '',
      count,
      difficulty: resolvedDifficulty,
      batchGuidance: normalizedGuidance,
    });
  const formattedPlan = planner.formatPlanForPrompt(generationPlan, {
    // A Scope about a game asks for its pictures from inside the game.
    pictureSubject: context.canonicalFamilies?.pictureSubject,
    // A Music Scope's clips are parts of real songs the engine fetches.
    audioSource: context.canonicalFamilies?.audioSource,
  });
  const assignedFamilyKeys = new Set(
    (generationPlan.slots ?? [])
      .map((slot) => slot.familyKey)
      .filter((key): key is string => Boolean(key)),
  );
  const { prose, families } = splitKnowledgeFamilies(
    assignedFamilyKeys.size > 0
      ? filterKnowledgeToAssignedFamilies(
          context.knowledge ?? '',
          assignedFamilyKeys,
        )
      : (context.knowledge ?? ''),
  );
  const guidance = taskGuidanceOf(
    context,
    answerMode,
    options,
    (resolvedDifficulty ?? 'mixed') as RyoRequestedDifficulty,
    fallbackTargetsResolver,
  );
  // What every batch of this mechanic shares, whatever its Scope.
  const mechanic = [
    '# AKWAAN AUTHORING CONTEXT',
    '## 1. GLOBAL GOVERNANCE',
    context.global ?? '',
    `## 2. MECHANIC PROFILE (${context.mechanicKey})`,
    context.mechanic ?? '',
  ];
  // What every batch of this World, Scope and mechanic shares.
  const cell = [
    `## 3. WORLD (${context.worldKey})`,
    context.world ?? '',
    `## 4. SCOPE (${context.scopeKey})`,
    context.scope ?? '',
    '## 5. SCOPE KNOWLEDGE',
    prose,
    ...(context.exemplars ? ['## 6. EXEMPLARS', context.exemplars] : []),
    '## TASK',
    answerMode === 'odd_piece'
      ? 'Return JSON matching the provided schema. No commentary.'
      : 'Return JSON matching the provided schema. Arabic prompt text. No commentary.',
    // خمّن المخفي: the prompt is the animal's name, which is the answer.
    ...(answerMode === 'odd_piece' || context.mechanicKey === QASSA_ATHAR_SLUG
      ? []
      : ['The correct answer must never appear in the prompt text.']),
    ...guidance.stable,
    // Combo only: the names a player can pick from, so the answer is linked to
    // its library key at authoring time.
    ...(answerMode === 'match' &&
    context.mechanicKey !== BOMB_SLUG &&
    context.mechanicKey !== FIRST_NOTE_SLUG &&
    context.mechanicKey !== MARHALA_SLUG &&
    context.mechanicKey !== MOVING_XO_SLUG &&
    context.mechanicKey !== QASSA_ATHAR_SLUG &&
    formatAnswerLibrary(options?.answerLibrary)
      ? [formatAnswerLibrary(options?.answerLibrary) as string]
      : []),
  ];
  const batch = [
    // The families' descriptions, cut to the ones this batch was given.
    ...families,
    `Author exactly ${count} candidate items for the mechanic above, inside this Scope.`,
    formattedPlan,
    ...guidance.batch,
    ...(normalizedGuidance
      ? [
          [
            '## OPERATOR BATCH GUIDANCE (SUBORDINATE TO CANONICAL RULES)',
            'The following operator batch guidance narrows topic emphasis or framing within the resolved World and Scope only.',
            'It is strictly subordinate to the Global Governance, Mechanic Profile, World Profile, Scope Profile, Scope Knowledge, and Effective Rules above.',
            'If any instruction in this batch guidance conflicts with canonical mechanic, World, Scope, or schema rules, obey the canonical rules and ignore the conflicting instruction.',
            `<batch_guidance>\n${normalizedGuidance}\n</batch_guidance>`,
          ].join('\n'),
        ]
      : []),
    ...[
      formatExistingContent(
        options?.existingPrompts,
        isRecognitionMechanic(context.mechanicKey) ? 'subjects' : 'questions',
      ),
      formatOwnerRejections(
        options?.ownerRejections,
        new Set(
          (options?.generationPlan?.slots ?? []).map((slot) => slot.familyKey),
        ),
      ),
    ].filter((section): section is string => Boolean(section)),
    // Last, deliberately: the instruction a generator is most likely to act
    // on is the one it read most recently.
    ORIGINALITY_GUIDANCE,
  ];
  const join = (sections: string[]) => sections.join('\n\n');
  const stable = `${join([...mechanic, ...cell])}\n\n`;
  return {
    prompt: stable + join(batch),
    stable,
    cacheablePrefixLengths: [join(mechanic).length + 2, stable.length],
  };
}
/** The prompt alone; see `composeGenerationPromptParts`. */
export function composeGenerationPrompt(
  ...input: Parameters<typeof composeGenerationPromptParts>
): string {
  return composeGenerationPromptParts(...input).prompt;
}
/**
 * Estimates generation prompt tokens from prompt character length for preflight reservations.
 *
 * Calibrated against real pilot usage data (where 90,519 characters produced 42,064
 * prompt tokens, reflecting ~2.15 chars/token for Arabic text, system guidelines, and JSON schemas).
 * Uses a conservative 2.0 characters per token to ensure preflight budget reservations safely
 * account for byte-pair tokenization overhead.
 *
 * Note: A character-based estimate is a preflight reservation guideline, not a guaranteed provider
 * billing ceiling. Providers bill on their own tokenizer metrics returned in completion usage.
 */
export function estimateGenerationPromptTokens(prompt: string): number {
  const trimmed = prompt?.trim() ?? '';
  if (!trimmed) return 0;
  return Math.ceil(trimmed.length / 2.0);
}
export {
  MAX_BATCH_GUIDANCE_LENGTH,
  RYO_REQUESTED_DIFFICULTIES,
  type RyoRequestedDifficulty,
};
export interface GeneratedCandidate {
  candidateId: string;
  ordinal: number;
  draft: Record<string, unknown>;
  factualClaims: string[];
}
/** Authoring rationale. Not a ContentItem field and never published. */
export interface CandidateAuthoring {
  concept?: string;
  /**
   * خمّن المخفي: what the model said about the animal beyond the item — the
   * Scope it placed it in (screened against the job's) and its English name.
   */
  qassaAthar?: { scopeKey?: string; nameEn?: string };
  /** RYO: why each *incorrect* option is plausible, keyed by option id. */
  distractorRationale?: { optionId: string; why: string }[];
  /** RYO: an authoring hypothesis about table difficulty, never a measurement. */
  estimatedConfidence?: { band: string; why: string };
  /** الكومبو: why the item sits on the stage it claims. */
  stageJustification?: string;
  /** المرحلة: why the elected risk band fits this knowledge depth. */
  difficultyJustification?: string;
  /**
   * The real picture this item needs, for discovery and review.
   *
   * Every القنبلة item has one. On the other mechanics it is there only for a
   * slot whose assigned family is an image family — «قميص أي موسم» under مين
   * أقرب needs the shirt as much as under القنبلة.
   */
  mediaIntent?: CandidateMediaIntent;
  /** Exact original clip a reviewer must upload for an audio family. */
  audioIntent?: CandidateAudioIntent;
  /** من أول نغمة: the year the song came out, held to a floor by the screen. */
  releaseYear?: number;
  /**
   * من أول نغمة from the song catalog: the floor `releaseYear` is held to for
   * this song's fame tier. `null` means none (the classic tier).
   */
  releaseYearFloor?: number | null;
  /** من أول نغمة: the model named this song itself (the pins ran out). */
  openSong?: boolean;
  /** من أول نغمة: the fame tier of the catalog song chosen. */
  fameTier?: string;
  /** من أول نغمة, pinned song: its registry key (`first-note-songs.ts`). */
  pinnedSong?: string;
  /** The question states only what the pinned registry records. */
  factsFromBank?: boolean;
  /** من أول نغمة, theme list: the theme's key (`first-note-themes.data.ts`). */
  theme?: string;
  /** A sourced original release year, never the store's. */
  originalYear?: number;
  originalYearSource?: string;
  /**
   * من أول نغمة: the model named a song id the batch's catalog does not hold.
   * The item is held back; the rest of the batch is not.
   */
  songCatalogMiss?: string;
  /**
   * من أول نغمة, model-named songs: this slot's own song was held back for
   * this reason and a spare took its place.
   */
  spareFor?: string;
  /**
   * من أول نغمة, a pinned Scope: this slot's own song (a song the model named,
   * or one held back) gave way to an unused pin, which the engine wrote
   * itself; the reason it gave way.
   */
  pinFor?: string;
  /** For `colour-hue` Closest items: visible part whose hex hue is measured from the retrieved picture. */
  colourTargetPart?: string;
  /** Which Closest direction this item takes. Absent on pre-2g candidates. */
  answerBasis?: 'reasoning' | 'knowledge-anchored';
  playerReasoningStrategy?: string;
  domainDescription?: string;
  /** Bank-Direct fast path: constructed deterministically from a catalog bank entry without an LLM call. */
  bankDirect?: boolean;
  /** «تقليد الصوت»: the pinned clip's registry key (voice-mimic-clips.data.ts). */
  pinnedVoiceMimicClip?: string;
  /** The model's own claim that correctValue = min + stepsFromMin * step. */
  stepsFromMin?: number;
  assignedSlot?: {
    slotIndex: number;
    familyKey: string;
    familyNameAr?: string;
    /** What the catalogue calls this family's modality; 'image' needs one. */
    familyModality?: string;
    imageAcquisition?: 'retrieve' | 'upload';
    imagePartCount?: number;
    mode?: string;
    difficulty?: string;
    cognitiveTask?: string;
  };
}
/**
 * What the model wrote about the picture or sound it asked for: the words
 * that decide what a player would see or hear.
 */
const shownIntentWords = (authoring?: CandidateAuthoring): string[] => {
  const { mediaIntent, audioIntent } = authoring ?? {};
  return [
    mediaIntent?.subject,
    mediaIntent?.subjectAr,
    audioIntent?.subject,
    audioIntent?.subjectAr,
  ].filter((value): value is string => Boolean(value));
};
/**
 * The authoring without the model's remarks on an item whose note was about
 * something else: its reasons and its estimate, the picture's description,
 * and, on a text question, the whole picture or sound it asked for.
 */
const withoutModelRemarks = (
  authoring: CandidateAuthoring | undefined,
  textSlot: boolean,
): CandidateAuthoring => {
  const kept = { ...(authoring ?? {}) };
  delete kept.distractorRationale;
  delete kept.estimatedConfidence;
  delete kept.difficultyJustification;
  if (textSlot) {
    delete kept.mediaIntent;
    delete kept.audioIntent;
  } else if (kept.mediaIntent) {
    kept.mediaIntent = { ...kept.mediaIntent };
    delete kept.mediaIntent.altText;
  }
  return kept;
};
/** Trimmed string, or undefined for anything empty or non-string. */
const text = (raw: unknown): string | undefined =>
  typeof raw === 'string' && raw.trim() ? raw.trim() : undefined;
/**
 * The picture intent a candidate carries, or nothing.
 *
 * Nothing is the ordinary answer: most slots in a batch are text families and
 * answer the image fields with empty values. A missing or empty subject is
 * therefore not an error here — it says "this question is not about a
 * picture", and the candidate stands. Only القنبلة treats an empty subject as
 * a parse failure, because there every item is about a picture; see
 * `parseBomb`, which builds its intent itself for that reason.
 *
 * The slot is `item-image` because that is the one gameplay image slot
 * `MEDIA_REQUIREMENTS` registers, and `mediaIntentOf` matches an intent to a
 * slot by key: an intent filed under any other name is read as absent and the
 * picture is never searched for.
 */
export interface AuthoredImageFields {
  imageSubject?: unknown;
  imageSubjectAr?: unknown;
  imageKind?: unknown;
  imageMustNotShow?: unknown;
  imageAltText?: unknown;
  imageParts?: unknown;
  imageAssemblyInstruction?: unknown;
}

export function imageIntentFrom(
  value: AuthoredImageFields,
): CandidateMediaIntent | undefined {
  const subject = text(value.imageSubject);
  if (!subject) return undefined;
  const kind = text(value.imageKind);
  return {
    slotKey: 'item-image',
    subject,
    ...(text(value.imageSubjectAr)
      ? { subjectAr: text(value.imageSubjectAr) }
      : {}),
    // An unknown kind is not worth losing the item over; it only tunes search.
    kind: (BOMB_IMAGE_KINDS as readonly string[]).includes(kind ?? '')
      ? (kind as BombImageKind)
      : 'other',
    mustNotShow: (Array.isArray(value.imageMustNotShow)
      ? value.imageMustNotShow
      : []
    )
      .map((entry) => text(entry))
      .filter((entry): entry is string => Boolean(entry)),
    ...(text(value.imageAltText) ? { altText: text(value.imageAltText) } : {}),
    ...(Array.isArray(value.imageParts)
      ? {
          parts: value.imageParts
            .map((part) => text(part))
            .filter((part): part is string => Boolean(part)),
        }
      : {}),
    ...(text(value.imageAssemblyInstruction)
      ? { assemblyInstruction: text(value.imageAssemblyInstruction) }
      : {}),
  };
}
/**
 * `{ mediaIntent }` when the candidate named a picture, `{}` when it did not.
 *
 * A spread rather than a call at each site, so an authoring block reads as one
 * list of fields and the intent is built exactly once.
 */
export const imageIntentFields = (
  value: AuthoredImageFields,
): { mediaIntent?: CandidateMediaIntent } => {
  const mediaIntent = imageIntentFrom(value);
  return mediaIntent ? { mediaIntent } : {};
};
/** A من أول نغمة batch whose songs the model names; see `parseFirstNoteOpen`. */
export interface OpenSongsBatch {
  scopeKey: string;
  scope: FirstNoteSongScope;
  usedEntityIds: readonly string[];
  /** The fame each slot asks for; a spare of the same fame replaces it. */
  slotFames?: readonly (FirstNoteSongFame | null)[];
  /**
   * The Scope's unused pins, read from the store, when they are too few for
   * the batch (owner, 2026-12-15): they fill their slots first and the model
   * names songs only for the slots left.
   */
  pins?: FirstNoteSongCatalog['songs'];
}
/** A من أول نغمة batch over a theme list; see `parseFirstNoteTheme`. */
export interface ThemeBatch {
  scopeKey: string;
  entries: readonly ThemeBatchEntry[];
  /** What the reviewer's YouTube search adds to the cartoon's name. */
  searchSuffixAr: string;
}
interface ParsedCandidate {
  draft: Record<string, unknown>;
  factualClaims: string[];
  authoring?: CandidateAuthoring;
  /**
   * The model's item as it came, for a slot whose draft the engine builds
   * from the model's words and its own facts (an FC card question).
   */
  raw?: unknown;
}
/**
 * Turns an authoring context into structured candidates.
 *
 * Three things it deliberately does not do: call a live provider (Phase 1b runs
 * on `FakeAiProvider`), write a ContentItem, or spend without a reservation.
 * The budget call is not a formality — wiring it now is what stops a later
 * "just for testing" live call from bypassing the cap, because there is no code
 * path that reaches a provider without one.
 */
@Injectable()
export class CandidateGeneratorService {
  private readonly logger = new Logger(CandidateGeneratorService.name);
  constructor(
    @InjectModel(EngineCandidateDocument.name)
    private readonly candidates: Model<EngineCandidateDocument>,
    private readonly jobs: GenerationJobService,
    private readonly budget: EngineBudgetService,
    private readonly config: ConfigService,
    @Optional()
    @Inject(ENGINE_AI_PROVIDER)
    private readonly provider?: AiProvider,
    @Optional() private readonly composedVisuals?: ComposedVisualService,
    @Optional() private readonly fcCards?: FcCardQuestionService,
    @Optional() private readonly sourcedNumbers?: SourcedNumberQuestionService,
    @Optional() private readonly craftingGrids?: MinecraftCraftingQuestionService,
    @Optional() private readonly songCatalogs?: FirstNoteSongCatalogService,
    @Optional() private readonly songLengths?: SongLengthQuestionService,
    @Optional() private readonly dishes?: LaTahriqhaDishService,
    @Optional() private readonly recipes?: RecipeQuestionService,
    @Optional() private readonly bombPictures?: BombPictureService,
    @Optional() private readonly travelPlaces?: TravelCallPlaceService,
  ) {}
  maxBatchSize(): number {
    return resolveMaxBatchSize(this.config);
  }
  private batchSize(requested: number): number {
    return validateTargetCount(requested, this.maxBatchSize());
  }
  resolveSpecification(input: {
    context: ResolvedAuthoringContext;
    targetCount: number;
    difficulty?: unknown;
    batchGuidance?: unknown;
  }): GenerationSpecification {
    return buildGenerationSpecification({
      config: this.config,
      context: input.context,
      targetCount: input.targetCount,
      difficulty: input.difficulty,
      batchGuidance: input.batchGuidance,
    });
  }
  /** Stable across regeneration: same job, same slot, same context → same id. */
  private candidateId(
    jobId: string,
    ordinal: number,
    contextHash: string,
  ): string {
    return createHash('sha256')
      .update(`${jobId}:${ordinal}:${contextHash}`)
      .digest('hex')
      .slice(0, 32);
  }
  /**
   * Output tokens allowed per candidate, overridable per deployment.
   *
   * The default suits a non-reasoning model, where the whole allowance becomes
   * visible content. A reasoning model spends part of it thinking — the same
   * `max_tokens` bounds both — so it needs a larger figure to return three
   * complete candidates. The number still feeds the reservation and the
   * request from one place, so raising it raises the money reserved and the
   * ceiling sent together, and the cap stays a real cap.
   */
  private outputTokensPerCandidate(): number {
    return resolveOutputTokensPerCandidate(this.config);
  }
  private ryoDifficultyTargets(): RyoDifficultyTargets {
    try {
      return resolveRyoMixedDifficultyTargets(this.config);
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        (error as { code?: string }).code === 'RYO_DIFFICULTY_TARGETS_INVALID'
      ) {
        throw new CandidateParseError(
          'RYO_DIFFICULTY_TARGETS_INVALID',
          `${RYO_DIFFICULTY_CONFIG_KEYS.easy}, ${RYO_DIFFICULTY_CONFIG_KEYS.medium} and ${RYO_DIFFICULTY_CONFIG_KEYS.relativelyDifficult} must be non-negative numbers totalling 100`,
        );
      }
      throw error;
    }
  }
  buildPrompt(
    context: ResolvedAuthoringContext,
    count: number,
    answerMode: GeneratorAnswerMode = 'multiple_choice',
    options?: BuildPromptOptions,
  ): string {
    return composeGenerationPrompt(context, count, answerMode, options, () =>
      this.ryoDifficultyTargets(),
    );
  }
  /**
   * Generate and persist a batch.
   *
   * Every provider call is fenced by the job lease and preceded by a budget
   * reservation whose id encodes the attempt — so a retry is charged, and a
   * worker that lost its lease is refused before it can spend.
   */
  async generate(input: GenerateInput): Promise<GeneratedCandidate[]> {
    if (!(await this.jobs.holdsLease(input.jobId, input.leaseEpoch))) {
      throw new LeaseLostError(input.jobId, input.leaseEpoch);
    }
    const spec = input.generationSpec;
    const replacement = input.replacement;
    // What the round's draws are seeded from. A replacement drawn from the
    // job's own seed would be handed the very items that were just dropped.
    const seedId = replacement
      ? `${input.jobId}:r${replacement.round}`
      : input.jobId;
    const count = spec
      ? validateTargetCount(
          replacement ? input.count : spec.targetCount,
          Math.max(this.maxBatchSize(), spec.targetCount),
        )
      : this.batchSize(input.count);
    const answerMode = generatorAnswerModeFor(input.context.mechanicKey);
    if (!answerMode) {
      // Refuse rather than emit a shape the compatibility policy would reject
      // after the call has already been paid for.
      throw new CandidateParseError(
        'MECHANIC_NOT_GENERATABLE',
        `no authored answer mode for mechanic "${input.context.mechanicKey}"`,
      );
    }
    if (spec && spec.answerMode !== answerMode) {
      throw new CandidateParseError(
        'ANSWER_MODE_DRIFT',
        `generationSpec answerMode "${spec.answerMode}" does not match canonical answerMode "${answerMode}" for mechanic "${input.context.mechanicKey}"`,
      );
    }
    const activePromptVersion = promptVersionFor(
      input.context.mechanicKey,
    ) as string;
    if (spec && spec.promptVersion !== activePromptVersion) {
      throw new CandidateParseError(
        'PROMPT_VERSION_DRIFT',
        `generationSpec promptVersion "${spec.promptVersion}" does not match active generator promptVersion "${activePromptVersion}"`,
      );
    }
    const resolvedDifficulty = resolveRequestedDifficulty(
      input.context.mechanicKey,
      spec !== undefined ? spec.difficulty : input.difficulty,
    );
    const normalizedGuidance = normalizeBatchGuidance(
      spec !== undefined ? spec.batchGuidance : input.batchGuidance,
    );
    const provider = this.provider;
    if (!provider) {
      throw new Error('No AiProvider is bound; refusing to generate');
    }
    if (
      input.generationPlan?.slots &&
      input.generationPlan.slots.length < count
    ) {
      throw new CandidateParseError(
        'PLAN_SLOT_COUNT_MISMATCH',
        `pinned generation plan declares ${input.generationPlan.slots.length} slots but requested count is ${count}`,
      );
    }
    // A batch whose every slot is drawn by the engine has nothing for a
    // model to write: what it returned would be discarded slot by slot. So
    // nobody is asked, nothing is reserved, and the batch costs nothing.
    const plannedSlots = input.generationPlan?.slots ?? [];
    // A song-length slot is the engine's too: its question and answer come
    // from the store track (`SongLengthQuestionService`).
    const fullyComposed =
      plannedSlots.length >= count &&
      plannedSlots
        .slice(0, count)
        .every(
          (slot) =>
            (Boolean(this.composedVisuals) &&
              isComposedFamily(slot.familyKey)) ||
            isSongLengthSlot(input.context.mechanicKey, slot.familyKey),
        );
    // FC card questions (video-games/fifa): the engine picks each slot's
    // card and answer BEFORE the model is asked, so the model words a
    // question about a card that exists, and nothing is spent on a batch
    // whose cards cannot be found.
    const fcSlots = plannedSlots.slice(0, count);
    const hasFcSlots = fcSlots.some((slot) => isFcCardFamily(slot?.familyKey));
    if (hasFcSlots && !this.fcCards) {
      throw new CandidateParseError(
        'FC_CARD_ENGINE_NOT_CONFIGURED',
        'an FC card family was planned and no FC card service is bound',
      );
    }
    const fc =
      hasFcSlots && this.fcCards
        ? await this.fcCards.planBatch({
            jobId: seedId,
            mechanicKey: input.context.mechanicKey,
            scopeKey: input.context.scopeKey,
            slots: fcSlots,
          })
        : { plans: new Map(), unplanned: [] as number[] };
    if (fc.unplanned.length) {
      throw new CandidateParseError(
        'FC_CARD_PLAN_UNAVAILABLE',
        `no FC27 card fits slot(s) ${fc.unplanned.join(', ')} — the deck is empty, its layers are not stored, or the angle is not approved to generate`,
      );
    }
    // «مين أقرب» numbers from a sourced dataset (GTA prices): the engine
    // picks the record and the answer before the model is asked, exactly as
    // for an FC card, so no number is ever the model's.
    const hasSourcedSlots = fcSlots.some((slot) =>
      sourcedNumberFamilyOf(
        input.context.scopeKey,
        slot?.familyKey,
        input.context.mechanicKey,
      ),
    );
    if (hasSourcedSlots && !this.sourcedNumbers) {
      throw new CandidateParseError(
        'SOURCED_NUMBERS_NOT_CONFIGURED',
        'a family whose numbers come from a dataset was planned and no sourced-number service is bound',
      );
    }
    const sourced =
      hasSourcedSlots && this.sourcedNumbers
        ? this.sourcedNumbers.planBatch({
            jobId: seedId,
            mechanicKey: input.context.mechanicKey,
            scopeKey: input.context.scopeKey,
            slots: fcSlots,
            usedEntityIds: input.existingEntityIds,
          })
        : { plans: new Map(), unplanned: [] as number[] };
    if (sourced.unplanned.length) {
      throw new CandidateParseError(
        'SOURCED_NUMBERS_EXHAUSTED',
        `no unused verified record fits slot(s) ${sourced.unplanned.join(', ')} — the dataset is missing, holds no verified record for the template, or every one is already in the library`,
      );
    }
    // القنبلة in a Scope that holds a list of pictured subjects: the engine
    // draws the subject and its owner-chosen picture before the model is
    // asked. A Scope with no list plans nothing here.
    const pictures: {
      plans: Map<number, BombPicturePlan>;
      unplanned: number[];
    } = this.bombPictures
      ? this.bombPictures.planBatch({
          jobId: seedId,
          worldKey: input.context.worldKey ?? '',
          scopeKey: input.context.scopeKey,
          mechanicKey: input.context.mechanicKey,
          slots: fcSlots,
          usedEntityIds: input.existingEntityIds,
        })
      : { plans: new Map(), unplanned: [] };
    if (pictures.unplanned.length) {
      this.logger.log(
        JSON.stringify({
          event: 'bomb_pictures_open_fallback',
          world: input.context.worldKey ?? '',
          scope: input.context.scopeKey,
          plannedCount: pictures.plans.size,
          openFallbackSlots: pictures.unplanned.length,
        }),
      );
    }
    // A family whose catalog carries a bank of fixed items (family-bank.ts):
    // the engine draws the entry before the model is asked and writes what it
    // fixes afterwards. Families without one are untouched.
    const bank = planFamilyBank({
      families: input.context.canonicalFamilies?.families ?? [],
      slots: fcSlots,
      seed: seedId,
      used: new Set(input.existingEntityIds ?? []),
      mechanicKey: input.context.mechanicKey,
      freshOnly: Boolean(input.generationSpec?.automatic),
    });
    // A slot whose own template had no entry left drew one of another
    // template of its family: it is written in that template now — its fixed
    // question, slider and picture settings — exactly as the allocator would
    // have written it there, so the screen holds the item to the right one.
    for (const [ordinal, banked] of bank.plans) {
      if (!banked.variantKey) continue;
      const slot = fcSlots[ordinal];
      const family = input.context.canonicalFamilies?.families?.find(
        (candidate) => candidate.familyKey === banked.familyKey,
      );
      const variant = family?.variants?.find(
        (candidate) => candidate.key === banked.variantKey,
      );
      if (!slot || !family || !variant) continue;
      const fields = slotTemplateFields({
        family,
        variant,
        mechanicKey: input.context.mechanicKey,
        mode: slot.mode,
      });
      // Settings the old template set and the new one does not are dropped.
      delete slot.evidenceType;
      delete slot.imageAcquisition;
      delete slot.imagePartCount;
      delete slot.recipeImage;
      delete slot.closestSliderMode;
      delete slot.variantPrompt;
      Object.assign(slot, fields.evidence, fields.template, {
        creativeAngle: fields.creativeAngle,
      });
    }
    if (bank.unplanned.length) {
      throw new CandidateParseError(
        'FAMILY_BANK_EXHAUSTED',
        `no unused bank entry fits slot(s) ${bank.unplanned.join(', ')} — the family's bank holds no entry for the template, or the batch asks for more than it holds`,
      );
    }
    // Bank-Direct fast path: when every slot in a Bomb text-card batch is
    // backed by a fully specified catalog bank entry (fixed variantPrompt,
    // explicit cardText, accepted answers, >= 2 sourced readings, and subject),
    // the engine constructs the candidates deterministically without calling
    // the LLM or reserving/settling budget. A picture the engine draws itself
    // («علم الدولة» beside «عملة الدولة») needs no writer either. Any other
    // mixed batch stays on the LLM path.
    const bankDirectBombTextCards =
      !fullyComposed &&
      input.context.mechanicKey === BOMB_SLUG &&
      count > 0 &&
      fcSlots.length === count &&
      fcSlots.every((slot, ordinal) => {
        if (isComposedFamily(slot?.familyKey))
          return Boolean(this.composedVisuals);
        if (slot?.evidenceType !== 'none') return false;
        if (!slot.variantPrompt?.trim()) return false;
        const banked = bank.plans.get(ordinal);
        if (!banked) return false;
        const { entry } = banked;
        return (
          Boolean(bankEntryCardText(entry)) &&
          (entry.accepted?.length ?? 0) > 0 &&
          (entry.readings?.length ?? 0) >= 2 &&
          (entry.subject?.length ?? 0) > 0
        );
      });
    // «مين أقرب» Bank-Direct: every slot of a text batch is a bank entry that
    // fixes the whole item — the question, the number, the slider (its mode
    // the slot's own) and the sourced readings that state it. The engine
    // writes each item from its entry; nobody is asked and nothing is spent.
    const bankDirectClosest =
      !fullyComposed &&
      answerMode === 'closest' &&
      count > 0 &&
      fcSlots.length === count &&
      fcSlots.every((slot, ordinal) => {
        if (slot?.evidenceType !== 'none') return false;
        if (isComposedFamily(slot.familyKey)) return false;
        if (isSongLengthSlot(input.context.mechanicKey, slot.familyKey))
          return false;
        const banked = bank.plans.get(ordinal);
        if (!banked || !isClosestBankDirectEntry(banked.entry)) return false;
        return (
          (slot.closestSliderMode ?? 'numeric-range') ===
          familyBankSliderMode(banked.entry.slider!)
        );
      });
    // «اقرأ خصمك» Bank-Direct: every slot of the batch is a picture the engine
    // draws or a bank entry that fixes the whole question, its options and why
    // each wrong one is wrong.
    // Its wording was approved, so nobody is asked to word it again.
    const bankDirectRyo =
      !fullyComposed &&
      input.context.mechanicKey === 'read-your-opponent' &&
      count > 0 &&
      fcSlots.length === count &&
      fcSlots.every((slot, ordinal) => {
        // Drawn by the engine: it needs no writer either.
        if (isComposedFamily(slot?.familyKey))
          return Boolean(this.composedVisuals);
        if (slot?.evidenceType !== 'none') return false;
        const banked = bank.plans.get(ordinal);
        return Boolean(banked && isRyoBankDirectEntry(banked.entry));
      });
    // «تقليد الصوت» from the Scope's pinned clips (voice-mimic-clips.data.ts):
    // a voice-mimic slot takes an unused clip a person chose and timed, and
    // its item is the engine's. A slot the Scope has no clip left for stays
    // the model's, as every voice-mimic slot was before.
    const voiceMimicOrdinals =
      answerMode === 'closest'
        ? fcSlots
            .map((slot, ordinal) =>
              slot?.closestSliderMode === 'voice-mimic' &&
              // A slot another engine path already draws stays its own.
              !isSongLengthSlot(input.context.mechanicKey, slot.familyKey) &&
              !(this.composedVisuals && isComposedFamily(slot.familyKey))
                ? ordinal
                : -1,
            )
            .filter((ordinal) => ordinal >= 0)
        : [];
    const pinnedVoice = voiceMimicOrdinals.length
      ? planPinnedVoiceMimicClips({
          clips: pinnedVoiceMimicClipsForScope(input.context.scopeKey),
          ordinals: voiceMimicOrdinals,
          seed: seedId,
          usedEntityIds: input.existingEntityIds,
        })
      : { plans: new Map<number, PinnedVoiceMimicClip>(), unplanned: [] };
    const allPinnedVoice =
      count > 0 && fcSlots.length === count && pinnedVoice.plans.size === count;
    // «كم مدة الأغنية؟»: the engine picks the store track and its duration
    // is the answer, before the model is asked; the question is the
    // engine's too, so the model's slot is a placeholder.
    const songLengthOrdinals = fcSlots
      .map((slot, ordinal) =>
        isSongLengthSlot(input.context.mechanicKey, slot?.familyKey)
          ? ordinal
          : -1,
      )
      .filter((ordinal) => ordinal >= 0);
    if (songLengthOrdinals.length && !this.songLengths) {
      throw new CandidateParseError(
        'SONG_LENGTH_NOT_CONFIGURED',
        'a song-length slot was planned and no song-length service is bound',
      );
    }
    const songLength: {
      plans: Map<number, SongLengthPlan>;
      unplanned: number[];
    } =
      songLengthOrdinals.length && this.songLengths
        ? await this.songLengths.planBatch({
            jobId: seedId,
            scopeKey: input.context.scopeKey,
            ordinals: songLengthOrdinals,
            usedEntityIds: input.existingEntityIds,
          })
        : { plans: new Map(), unplanned: [] };
    if (songLength.unplanned.length) {
      throw new CandidateParseError(
        'SONG_LENGTH_CATALOG_EXHAUSTED',
        `no unused store track with a length fits slot(s) ${songLength.unplanned.join(', ')} — the Scope has no song catalog, the store returned none, or every one is already in the library`,
      );
    }
    // Recipe compositor: a family or template with `recipeImage` — the
    // Minecraft Crafting grid (D-127), Resident Evil's item combining — has
    // its recipe and hidden spot picked from the Scope's dataset before the
    // model is asked, and its picture drawn by the engine. A slot it cannot
    // fill refuses the batch here, before any spend.
    const hasRecipeSlots = fcSlots.some((slot) => isRecipeSlot(slot));
    if (hasRecipeSlots && !this.recipes) {
      throw new CandidateParseError(
        'RECIPE_IMAGE_NOT_CONFIGURED',
        'a recipe slot was planned and no recipe service is bound',
      );
    }
    const recipeSlots =
      hasRecipeSlots && this.recipes
        ? this.recipes.planBatch({
            jobId: seedId,
            slots: fcSlots,
            usedEntityIds: input.existingEntityIds,
            mechanicKey: input.context.mechanicKey,
          })
        : {
            plans: new Map<number, PlannedRecipe>(),
            unplanned: [] as number[],
            unplannedCraftingGrids: [] as number[],
          };
    // A Crafting grid keeps its own refusal (D-127), which Admin knows.
    if (recipeSlots.unplannedCraftingGrids.length) {
      throw new CandidateParseError(
        'CRAFTING_GRID_EXHAUSTED',
        `no unused recipe fits slot(s) ${recipeSlots.unplannedCraftingGrids.join(', ')} — the dataset is missing or every askable slot is already in the library`,
      );
    }
    if (recipeSlots.unplanned.length) {
      throw new CandidateParseError(
        'RECIPE_IMAGE_EXHAUSTED',
        `no unused recipe fits slot(s) ${recipeSlots.unplanned.join(', ')} — the dataset is missing, has no drawable recipe for the hidden spot, or every one is already in the library`,
      );
    }
    // لا تحرقها: every dish comes from a verified record of the Scope. A batch
    // the records cannot fill is refused here, by name, before anything is
    // stored — never handed to a model to fill from memory.
    const dishSlots = fcSlots.filter((slot) =>
      isLaTahriqhaDishFamily(slot?.familyKey),
    ).length;
    if (dishSlots && this.composedVisuals) {
      try {
        (this.dishes ?? new LaTahriqhaDishService(this.config)).assertCanFill({
          scopeKey: input.context.scopeKey,
          dishSlots,
          usedEntityIds: input.existingEntityIds,
        });
      } catch (error) {
        if (error instanceof LaTahriqhaDishUnavailableError) {
          throw new CandidateParseError(error.code, error.message);
        }
        throw error;
      }
    }
    // رسالة من المسافر: every slot's place comes from the Scope's checked
    // list, with its article. A list the batch has used up is refused here,
    // by name, before any spend.
    let travelPlans: TravelCallPlan[] | null = null;
    if (answerMode === 'travel_call') {
      if (!this.travelPlaces) {
        throw new CandidateParseError(
          'TRAVEL_CALL_NOT_CONFIGURED',
          'a travel-call batch was asked for and no places service is bound',
        );
      }
      try {
        travelPlans = await this.travelPlaces.planBatch({
          seed: seedId,
          scopeKey: input.context.scopeKey,
          count,
          usedEntityIds: input.existingEntityIds,
          triedEntityIds: input.triedEntityIds,
        });
      } catch (error) {
        if (error instanceof TravelCallPlaceUnavailableError) {
          throw new CandidateParseError(error.code, error.message);
        }
        throw error;
      }
    }
    // Every place of the batch is ready: the list holds all of its words.
    const allPlacesReady =
      travelPlans !== null && travelPlans.every(({ article }) => !article);
    const skipModel =
      fullyComposed ||
      bankDirectBombTextCards ||
      bankDirectClosest ||
      bankDirectRyo ||
      allPinnedVoice ||
      allPlacesReady;
    // من أول نغمة: the songs come from the store's catalogue of the Scope's
    // chosen artists, read before the model is asked. A Scope with chosen
    // artists whose catalogue cannot be read fails here, before any spend,
    // rather than letting the model name songs from memory.
    let songCatalog: FirstNoteSongCatalog | null = null;
    let openSongs: OpenSongsBatch | null = null;
    const firstNoteSlotFames = openSongSlotFames(
      Array.from(
        { length: count },
        (_, ordinal) => plannedSlots[ordinal]?.variantKey,
      ),
    );
    let themes: ThemeBatch | null = null;
    // A theme Scope («سبيستون») asks its own closed list: no store, no
    // model-named songs. A list too short for the batch fails here, before
    // any spend.
    const themeScope =
      input.context.mechanicKey === FIRST_NOTE_SLUG
        ? firstNoteThemesOf(input.context.scopeKey)
        : null;
    if (themeScope) {
      const entries = themeBatchEntries(
        input.context.scopeKey,
        themeScope,
        input.existingEntityIds,
      );
      if (
        !themesCoverBatch(
          entries,
          plannedSlots.slice(0, count).map((slot) => slot?.variantKey),
          count,
        )
      ) {
        throw new CandidateParseError(
          'FIRST_NOTE_THEMES_EXHAUSTED',
          `the Scope's theme list has ${entries.length} unused themes, too few for this batch's ${count} slots and their fame`,
        );
      }
      themes = {
        scopeKey: input.context.scopeKey,
        entries,
        searchSuffixAr: themeScope.searchSuffixAr,
      };
    } else if (
      input.context.mechanicKey === FIRST_NOTE_SLUG &&
      this.songCatalogs?.covers(input.context.scopeKey)
    ) {
      songCatalog = await this.songCatalogs.build({
        scopeKey: input.context.scopeKey,
        count,
        variantKeys: plannedSlots
          .slice(0, count)
          .map((slot) => slot?.variantKey),
        usedEntityIds: input.existingEntityIds,
      });
      // A pinned Scope whose unused pins cannot fill this batch: the pins
      // still fill the slots they can, and only the slots left go to songs
      // the model names, whose recording the reviewer picks on YouTube
      // (partial fill, owner 2026-12-15; until then such a batch went
      // wholly to the model's songs, and a Scope of seven singers never
      // spent its pins in a batch of ten). Before 2026-12-11 such a batch
      // came back short and failed whole (CANDIDATE_COUNT_INVALID).
      const pinned = firstNoteSongsOf(input.context.scopeKey);
      const pins = songCatalog?.songs.filter((song) => song.pinned) ?? [];
      if (
        pinned &&
        pinnedSlotsCovered(
          pins.map((song) => song.pinned!),
          firstNoteSlotFames,
        ) < count
      ) {
        songCatalog = null;
        openSongs = {
          scopeKey: input.context.scopeKey,
          scope: pinned,
          usedEntityIds: input.existingEntityIds ?? [],
          slotFames: firstNoteSlotFames,
          ...(pins.length ? { pins } : {}),
        };
      } else if (!songCatalog) {
        throw new CandidateParseError(
          'FIRST_NOTE_CATALOG_UNAVAILABLE',
          'the store returned no usable song for any chosen artist of this Scope',
        );
      }
    }
    const promptPlan =
      (fc.plans.size ||
        sourced.plans.size ||
        recipeSlots.plans.size ||
        pictures.plans.size ||
        pictures.unplanned.length ||
        songLength.plans.size ||
        pinnedVoice.plans.size ||
        bank.plans.size) &&
      input.generationPlan?.slots
        ? {
            ...input.generationPlan,
            slots: input.generationPlan.slots.map((slot, ordinal) => {
              if (songLength.plans.has(ordinal))
                return {
                  ...slot,
                  creativeAngle: this.songLengths!.brief(),
                };
              if (pinnedVoice.plans.has(ordinal))
                return {
                  ...slot,
                  creativeAngle:
                    'DRAWN BY THE ENGINE — return the shortest valid placeholder for this slot; it is discarded.',
                };
              const picture = pictures.plans.get(ordinal);
              if (picture)
                return {
                  ...slot,
                  variantPrompt: picture.record.prompt,
                  creativeAngle: `${slot.creativeAngle}\n    ${this.bombPictures!.brief(picture)}`,
                };
              // A listed family's slot no picked picture was left for: the
              // model names one of the list's subjects (#641 fallback).
              const openPicture = pictures.unplanned.includes(ordinal)
                ? this.bombPictures?.openBrief({
                    worldKey: input.context.worldKey ?? '',
                    scopeKey: input.context.scopeKey,
                    familyKey: slot?.familyKey,
                    variantKey: slot?.variantKey,
                  })
                : null;
              if (openPicture)
                return {
                  ...slot,
                  creativeAngle: `${slot.creativeAngle}\n    ${openPicture}`,
                };
              const banked = bank.plans.get(ordinal);
              if (banked)
                return {
                  ...slot,
                  creativeAngle: `${slot.creativeAngle}\n    ${familyBankBrief(banked.entry)}`,
                };
              const numbers = sourced.plans.get(ordinal);
              if (numbers)
                return {
                  ...slot,
                  creativeAngle: `${slot.creativeAngle}\n    ${this.sourcedNumbers!.brief(numbers)}`,
                };
              const drawn = recipeSlots.plans.get(ordinal);
              if (drawn) {
                const { imageAcquisition: _drawnRecipe, ...kept } = slot;
                void _drawnRecipe;
                return {
                  ...kept,
                  evidenceType: 'none' as const,
                  creativeAngle: `${slot.creativeAngle}\n    ${this.recipes!.brief(drawn)}`,
                };
              }
              const plan = fc.plans.get(ordinal);
              if (!plan) return slot;
              // The card is drawn by the engine: no picture to name, so the
              // slot reads as a text slot to the model.
              const { imageAcquisition: _ignored, ...rest } = slot;
              void _ignored;
              return {
                ...rest,
                evidenceType: 'none' as const,
                creativeAngle: `${slot.creativeAngle}\n    ${this.fcCards!.brief(plan)}`,
              };
            }),
          }
        : input.generationPlan;
    const promptOptions: BuildPromptOptions = {
      difficulty: resolvedDifficulty,
      ryoDifficultyTargets: spec?.ryoDifficultyTargets,
      batchGuidance: normalizedGuidance,
      generationPlan: promptPlan,
      existingPrompts: input.existingPrompts,
      ownerRejections: input.ownerRejections,
      answerLibrary: input.answerLibrary,
      vehiclePhotoLibrary: input.vehiclePhotoLibrary,
      songCatalog,
      openSongs,
      themes,
      travelPlans,
    };
    const { prompt, stable, cacheablePrefixLengths } =
      composeGenerationPromptParts(
        input.context,
        count,
        answerMode,
        promptOptions,
        () => this.ryoDifficultyTargets(),
      );
    // Reserved *and* sent, so actual output cost cannot exceed what the cap
    // approved. Sized with headroom: a bound tight enough to truncate the JSON
    // mid-batch would waste the whole paid call, which is the more expensive
    // failure of the two.
    const perCandidateTokens =
      spec?.outputTokensPerCandidate ?? this.outputTokensPerCandidate();
    // Model-named songs come with spares, written in the same reply: their
    // tokens are reserved and sent with the rest.
    const outputTokenBudget =
      ((replacement ? undefined : spec?.maxOutputTokens) ??
        generationMaxOutputTokens(
          count,
          perCandidateTokens,
          resolveReasoningEffort(this.config),
        )) + (openSongs ? OPEN_SONG_SPARES * perCandidateTokens : 0);
    const reservationId = replacement
      ? replacementReservationId(input.jobId, replacement.round, input.attempt)
      : `${input.jobId}:generation:${input.attempt}`;
    const providerName =
      spec?.provider ??
      this.config.get<string>('ENGINE_PROVIDER_NAME') ??
      'fake';
    const model =
      (spec &&
        generationModelFor(
          spec,
          input.context.canonicalFamilies?.families,
          fcSlots,
          count,
        )) ??
      this.config.get<string>('ENGINE_GENERATION_MODEL') ??
      'fake-model';
    const promptVersion = spec?.promptVersion ?? activePromptVersion;
    const omitTemperature =
      spec?.omitTemperature ?? resolveOmitTemperature(this.config);
    const temperature = omitTemperature
      ? undefined
      : (spec?.temperature ??
        resolveGenerationTemperature(this.config) ??
        DEFAULT_GENERATION_TEMPERATURE);
    const reasoningEffort =
      spec !== undefined
        ? spec.reasoningEffort
        : resolveReasoningEffort(this.config);
    if (!skipModel) {
      await this.budget.reserve({
        reservationId,
        jobId: input.jobId,
        stage: 'generation',
        provider: providerName,
        model,
        // A token estimate from characters. Crude, and deliberately generous:
        // under-reserving is what lets a bill land above the cap.
        expected: {
          promptTokens: estimateGenerationPromptTokens(prompt),
          cacheablePromptTokens: estimateGenerationPromptTokens(stable),
          maxOutputTokens: outputTokenBudget,
        },
      });
    }
    const hasCreativeSlots = Boolean(input.generationPlan?.slots?.length);
    const baseSchema =
      answerMode === 'closest'
        ? CLOSEST_CANDIDATE_SCHEMA
        : answerMode === 'match'
          ? input.context.mechanicKey === BOMB_SLUG
            ? BOMB_CANDIDATE_SCHEMA
            : input.context.mechanicKey === QASSA_ATHAR_SLUG
              ? QASSA_ATHAR_CANDIDATE_SCHEMA
            : input.context.mechanicKey === FIRST_NOTE_SLUG
              ? themes
                ? FIRST_NOTE_THEME_CANDIDATE_SCHEMA
                : songCatalog
                ? FIRST_NOTE_CATALOG_CANDIDATE_SCHEMA
                : openSongs
                  ? FIRST_NOTE_OPEN_CANDIDATE_SCHEMA
                  : FIRST_NOTE_CANDIDATE_SCHEMA
              : COMBO_CANDIDATE_SCHEMA
          : answerMode === 'odd_piece'
            ? ODD_PIECE_CANDIDATE_SCHEMA
            : answerMode === 'travel_call'
              ? TRAVEL_CALL_CANDIDATE_SCHEMA
            : input.context.mechanicKey === MOVING_XO_SLUG
            ? MOVING_XO_CANDIDATE_SCHEMA
            : input.context.mechanicKey === MARHALA_SLUG
              ? MARHALA_CANDIDATE_SCHEMA
              : RYO_CANDIDATE_SCHEMA;
    const responseSchema = hasCreativeSlots
      ? schemaWithCreativeSlots(baseSchema)
      : baseSchema;
    let raw = '';
    let providerDiagnostics: Record<string, unknown> | undefined;
    let providerUsage:
      | { promptTokens?: number; completionTokens?: number; totalTokens?: number }
      | undefined;
    if (!skipModel) {
      try {
        const result = await provider.generateText({
          model,
          promptVersion,
          prompt,
          cacheablePrefixLengths,
          responseSchema,
          omitTemperature,
          ...(temperature !== undefined ? { temperature } : {}),
          ...(reasoningEffort ? { reasoningEffort } : {}),
          // The same number that was reserved. Sending it makes the reservation
          // an actual ceiling rather than a guess: without `max_tokens` the
          // provider may bill for more output than the budget committed, and the
          // cap is checked when money is reserved, not when it is settled.
          maxOutputTokens: outputTokenBudget,
          timeoutMs: GENERATION_REQUEST_TIMEOUT_MS,
        });
        raw = result.text;
        providerDiagnostics = (
          result as { diagnostics?: Record<string, unknown> }
        ).diagnostics;
        providerUsage = result.usage;
        await this.budget.settle({
          reservationId,
          usage: result.usage,
          // Measured, not inferred: reasoning-token splits and the provider's
          // own cost figure. Recorded beside the settlement so a reasoning
          // model's spend is auditable without re-deriving it from totals.
          ...(providerDiagnostics ? { diagnostics: providerDiagnostics } : {}),
        });
      } catch (error) {
        // An ambiguous failure is charged, not retried blindly: the provider may
        // have billed us. The job's bounded attempts decide whether anything is
        // tried again, and that retry carries a different reservation id.
        //
        // The exception is a provider that answered and declined — an HTTP error
        // carrying an error body. No inference ran, so nothing was billed, and
        // charging the reservation would overstate spend by its full amount.
        // The flag is set by the adapter and read structurally rather than by
        // matching on error types, so no infrastructure class leaks in here; an
        // unexplained failure has no flag and stays billable.
        //
        // A completed request that ran out of output tokens before producing any
        // visible content is neither: the provider reported the finish and the
        // usage, so the cost is a fact. It settles at that usage and fails
        // deterministically — the identical call would exhaust the identical
        // ceiling, so retrying could only spend the same money again.
        const exhausted = outputTokensExhaustion(error);
        if (exhausted) {
          await this.budget.settle({
            reservationId,
            usage: exhausted.usage,
            diagnostics: { ...exhausted.evidence },
          });
          throw new ProviderOutputTokensExhaustedError(
            'generation',
            exhausted.evidence,
          );
        }
        const providerRejected =
          (error as { definitelyNotBilled?: unknown })?.definitelyNotBilled ===
          true;
        const evidence = providerEvidenceOf(error);
        await this.budget.settle({
          reservationId,
          ...(providerRejected
            ? { providerRejected: true }
            : { timedOut: true }),
          // Recorded beside the conservative settlement; never changes the charge.
          ...(evidence ? { diagnostics: { ...evidence } } : {}),
        });
        throw new AmbiguousProviderOutcomeError(
          'generation',
          error instanceof Error ? error.message : String(error),
        );
      }
    }
    // Re-check the lease *after* the call: a slow call may have outlived it,
    // and persisting candidates under a lost lease is how two workers write
    // conflicting batches for one job.
    if (!(await this.jobs.holdsLease(input.jobId, input.leaseEpoch))) {
      throw new LeaseLostError(input.jobId, input.leaseEpoch);
    }
    // القنبلة text cards (D-140): the slot's family or variant declared
    // `evidenceType: "none"`, so its question is one text the engine draws
    // as the item's picture, and the model names no picture for it.
    const bombTextCards = new Set(
      plannedSlots
        .slice(0, count)
        .map((slot, ordinal) =>
          isBombTextCard({
            mechanicKey: input.context.mechanicKey,
            familyModality: slot?.evidenceType,
          })
            ? ordinal
            : -1,
        )
        .filter((ordinal) => ordinal >= 0),
    );
    const parsed: ParsedCandidate[] =
      fullyComposed || allPinnedVoice || allPlacesReady
        ? Array.from({ length: count }, () => ({
            draft: {},
            factualClaims: [],
          }))
        : bankDirectClosest || bankDirectRyo
          ? fcSlots.map((slot, ordinal) => {
              // Drawn below, with its own options.
              if (isComposedFamily(slot.familyKey))
                return { draft: {}, factualClaims: [] };
              const { entry } = bank.plans.get(ordinal)!;
              return bankDirectRyo
                ? this.bankDirectRyoCandidate(entry, `${seedId}:${ordinal}`)
                : this.bankDirectClosestCandidate(entry);
            })
          : bankDirectBombTextCards
            ? fcSlots.map((slot, ordinal) => {
                // Drawn below, with its own answer.
                if (isComposedFamily(slot.familyKey))
                  return { draft: {}, factualClaims: [] };
                const entry = bank.plans.get(ordinal)!.entry;
                const cardText = bankEntryCardText(entry)!;
                const slotPrompt = slot.variantPrompt!.trim();
                return {
                  factualClaims: familyBankClaims(entry),
                  draft: {
                    prompt: { ar: slotPrompt },
                    answerPayload: {
                      mode: 'match',
                      acceptedAnswers: [...entry.accepted!],
                    },
                    mechanicPayload: {
                      bombTextCard: { text: cardText },
                    },
                  },
                  authoring: {
                    concept: `«${entry.subject![0]}» — ${entry.brief}`,
                    angle: 'identify',
                    bankDirect: true,
                  },
                };
              })
            : this.parse(raw, count, answerMode, {
                requireSlotIdentity: hasCreativeSlots,
                mechanicKey: input.context.mechanicKey,
                songCatalog,
                openSongs,
                themes,
                firstNoteSlotFames,
                // The slots the engine draws. Their model output is discarded a few
                // lines below, so holding it to the mechanic's contract can only
                // throw away the rest of a paid batch.
                composedOrdinals: new Set(
                  plannedSlots
                    .slice(0, count)
                    .map((slot, ordinal) =>
                      this.composedVisuals && isComposedFamily(slot?.familyKey)
                        ? ordinal
                        : -1,
                    )
                    .filter((ordinal) => ordinal >= 0)
                    .concat([...fc.plans.keys()])
                    .concat([...sourced.plans.keys()])
                    .concat([...recipeSlots.plans.keys()])
                    .concat([...songLength.plans.keys()])
                    .concat([...pinnedVoice.plans.keys()])
                    .concat([...(travelPlans ?? []).keys()]),
                ),
                rawOrdinals: new Set([
                  ...fc.plans.keys(),
                  ...sourced.plans.keys(),
                  ...recipeSlots.plans.keys(),
                  ...songLength.plans.keys(),
                  ...(travelPlans ?? []).keys(),
                ]),
                bombTextCardOrdinals: bombTextCards,
                providerDiagnostics,
                providerUsage,
              });
    const travelPlacesWritten =
      travelPlans && this.travelPlaces
        ? await this.travelPlaces.write({
            jobId: input.jobId,
            reservationKey: reservationId,
            writer: {
              model,
              provider: providerName,
              maxOutputTokens: (places) =>
                generationMaxOutputTokens(
                  places,
                  perCandidateTokens,
                  reasoningEffort,
                ),
              omitTemperature,
              temperature,
              reasoningEffort,
            },
            scopeKey: input.context.scopeKey,
            plans: travelPlans,
            raws: parsed.map((candidate) => candidate.raw),
          })
        : null;
    // The checks above are calls of their own, and may outlive the lease.
    if (
      travelPlacesWritten &&
      !(await this.jobs.holdsLease(input.jobId, input.leaseEpoch))
    ) {
      throw new LeaseLostError(input.jobId, input.leaseEpoch);
    }
    if (songCatalog && this.songCatalogs) {
      await this.withArabicSongNames(parsed, this.songCatalogs, songCatalog);
    }
    if (input.context.mechanicKey === MARHALA_SLUG) {
      // A replacement round fills the bands the dropped questions left, not a
      // mix of its own; each slot still holds its candidate to its band.
      const quotas =
        resolvedDifficulty === 'mixed' && !replacement
          ? new GenerationPlannerService().plan({
              worldKey: input.context.worldKey,
              scopeKey: input.context.scopeKey,
              mechanicKey: MARHALA_SLUG,
              count,
              difficulty: 'mixed',
            }).difficultyQuotas
          : null;
      const actual: Record<string, number> = { easy: 0, medium: 0, hard: 0 };
      parsed.forEach((candidate, ordinal) => {
        // The engine set this band itself, from the slot's.
        const fcPlan = fc.plans.get(ordinal);
        if (fcPlan) {
          actual[fcPlan.band] += 1;
          return;
        }
        // So did the recipe compositor, for a recipe slot.
        const recipeBand = recipeSlots.plans.get(ordinal)?.marhalaBand;
        if (recipeBand) {
          actual[recipeBand] += 1;
          return;
        }
        if (
          fullyComposed ||
          (this.composedVisuals &&
            isComposedFamily(plannedSlots[ordinal]?.familyKey))
        )
          return;
        const band = (
          candidate.draft.mechanicPayload as { marhalaDifficulty?: string }
        ).marhalaDifficulty;
        const expected =
          resolvedDifficulty === 'mixed'
            ? plannedSlots[ordinal]?.difficulty
            : resolvedDifficulty;
        if (expected && band !== expected) {
          throw new CandidateParseError(
            'MARHALA_DIFFICULTY_MISMATCH',
            `candidate ${ordinal} has ${band}; expected ${expected}`,
          );
        }
        if (isMarhalaDifficulty(band)) {
          actual[band] += 1;
        }
      });
      if (
        quotas &&
        !fullyComposed &&
        !Object.entries(quotas).every(
          ([band, expected]) => actual[band] === expected,
        )
      ) {
        throw new CandidateParseError(
          'MARHALA_DIFFICULTY_DISTRIBUTION_INVALID',
          'candidate bands do not match the planned mixed distribution',
        );
      }
    }
    const saved: GeneratedCandidate[] = [];
    const effectiveContextHash = spec?.contextHash ?? input.context.contextHash;
    for (let ordinal = 0; ordinal < parsed.length; ordinal += 1) {
      let { draft, factualClaims, authoring } = parsed[ordinal];
      const jobOrdinal = (replacement?.firstOrdinal ?? 0) + ordinal;
      const candidateId = this.candidateId(
        input.jobId,
        jobOrdinal,
        effectiveContextHash,
      );
      const assignedSlot = input.generationPlan?.slots?.[ordinal];
      // A composed family has no author: the engine draws the picture and
      // the answer from one value, and what the model wrote for this slot is
      // discarded. Seeded by job and ordinal, so a recovered job redraws the
      // same items.
      let composedMedia:
        { mediaPlan: unknown[]; mediaReviewRevision: number } | undefined;
      let composed: ComposedCandidate | undefined;
      if (this.composedVisuals && isComposedFamily(assignedSlot?.familyKey)) {
        composed = await this.composedVisuals.compose(
          assignedSlot.familyKey,
          `${seedId}:${ordinal}`,
          {
            mechanicKey: input.context.mechanicKey,
            scopeKey: input.context.scopeKey,
          },
          assignedSlot.variantKey,
          // The pool is walked from one place per job, so fourteen slots
          // drawn from six lineups are fourteen different boards until the
          // six run out — not five distinct ones and nine repeats.
          {
            seed: seedId,
            // A flag is asked once and a Scope has few, so its place is among
            // the batch's flags: by the whole batch's places one would repeat.
            ordinal:
              assignedSlot.familyKey === COUNTRY_FLAG_FAMILY
                ? (input.generationPlan?.slots ?? [])
                    .slice(0, ordinal)
                    .filter((slot) => slot.familyKey === COUNTRY_FLAG_FAMILY)
                    .length
                : isWalkedFamily(assignedSlot.familyKey)
                  ? // Each of its templates walks a list of its own.
                    (input.generationPlan?.slots ?? [])
                      .slice(0, ordinal)
                      .filter(
                        (slot) =>
                          slot.familyKey === assignedSlot.familyKey &&
                          slot.variantKey === assignedSlot.variantKey,
                      ).length
                  : ordinal,
            // A dish or a flag already in the library is not drawn again.
            usedEntityIds: input.existingEntityIds,
          },
        );
        draft = composed.draft;
        factualClaims = composed.factualClaims;
        authoring = composed.authoring;
        if (composed.mediaPlan) {
          composedMedia = {
            mediaPlan: composed.mediaPlan,
            mediaReviewRevision: composed.mediaReviewRevision ?? 1,
          };
        }
      }
      const sourcedPlan = sourced.plans.get(ordinal);
      if (sourcedPlan && this.sourcedNumbers) {
        const built = this.sourcedNumbers.build({
          plan: sourcedPlan,
          raw: parsed[ordinal].raw,
        });
        draft = built.draft;
        factualClaims = built.factualClaims;
        authoring = built.authoring as CandidateAuthoring;
      }
      const picturePlan = pictures.plans.get(ordinal);
      if (picturePlan && this.bombPictures) {
        const built = this.bombPictures.build({
          plan: picturePlan,
          draft: draft as Record<string, unknown>,
          authoring: authoring as Record<string, unknown> | undefined,
        });
        draft = built.draft as typeof draft;
        factualClaims = built.factualClaims;
        authoring = built.authoring as CandidateAuthoring;
      } else if (this.bombPictures && pictures.unplanned.includes(ordinal)) {
        // An open item of a listed family: the list's names, and a stamp
        // the screen refuses a wrong or unlisted subject on.
        const reviewed = this.bombPictures.reviewOpen({
          worldKey: input.context.worldKey ?? '',
          scopeKey: input.context.scopeKey,
          mechanicKey: input.context.mechanicKey,
          familyKey: assignedSlot?.familyKey,
          draft: draft as Record<string, unknown>,
          authoring: authoring as Record<string, unknown> | undefined,
        });
        if (reviewed) {
          draft = reviewed.draft as typeof draft;
          authoring = reviewed.authoring as CandidateAuthoring;
        }
      }
      const lengthPlan = songLength.plans.get(ordinal);
      if (lengthPlan && this.songLengths) {
        const built = await this.songLengths.build(lengthPlan);
        draft = built.draft;
        factualClaims = built.factualClaims;
        authoring = built.authoring as CandidateAuthoring;
      }
      const pinnedClip = pinnedVoice.plans.get(ordinal);
      if (pinnedClip) {
        const built = this.pinnedVoiceMimicCandidate(pinnedClip);
        draft = built.draft;
        factualClaims = built.factualClaims;
        authoring = built.authoring as CandidateAuthoring;
      }
      const recipePlan = recipeSlots.plans.get(ordinal);
      if (recipePlan && this.recipes) {
        const built = await this.recipes.build({
          planned: recipePlan,
          raw: parsed[ordinal].raw,
          target: {
            mechanicKey: input.context.mechanicKey,
            scopeKey: input.context.scopeKey,
          },
          seed: `${seedId}:${ordinal}`,
        });
        draft = built.draft;
        factualClaims = built.factualClaims;
        authoring = built.authoring as CandidateAuthoring;
        if (built.mediaPlan) {
          composedMedia = {
            mediaPlan: built.mediaPlan,
            mediaReviewRevision: built.mediaReviewRevision ?? 1,
          };
        }
      }
      const travelPlace = travelPlacesWritten?.[ordinal];
      if (travelPlace) {
        draft = travelPlace.draft;
        factualClaims = travelPlace.factualClaims;
        authoring = travelPlace.authoring as unknown as CandidateAuthoring;
      }
      const fcPlan = fc.plans.get(ordinal);
      if (fcPlan && this.fcCards) {
        const built = await this.fcCards.build({
          plan: fcPlan,
          raw: parsed[ordinal].raw,
          seed: `${seedId}:${ordinal}`,
          target: {
            mechanicKey: input.context.mechanicKey,
            scopeKey: input.context.scopeKey,
          },
        });
        draft = built.draft;
        factualClaims = built.factualClaims;
        authoring = built.authoring as CandidateAuthoring;
        if (built.mediaPlan) {
          composedMedia = {
            mediaPlan: built.mediaPlan,
            mediaReviewRevision: built.mediaReviewRevision ?? 1,
          };
        }
      }
      // A Bomb text card: the engine draws the card's content as the item's
      // picture, stored and governed like any composed Bomb picture; the
      // prompt stays the short question above it (D-140).
      if (bombTextCards.has(ordinal)) {
        const card = this.composedVisuals
          ? await this.composedVisuals.drawBombTextCard(
              bombTextCardText(draft),
              {
                mechanicKey: input.context.mechanicKey,
                scopeKey: input.context.scopeKey,
              },
            )
          : { failureReason: 'COMPOSED_VISUAL_NOT_CONFIGURED' as const };
        if (card.media) draft = { ...draft, media: card.media };
        authoring = {
          ...(authoring ?? {}),
          bombTextCard: {
            kind: card.kind ?? null,
            ...(card.size ? { size: card.size, lines: card.lines } : {}),
          },
          // Read by the screen: the picture is the engine's, and an item
          // without it is blocked.
          composedVisual: {
            familyKey: assignedSlot?.familyKey ?? 'bomb-text-card',
            variant: 'bomb-text-card',
            variantKey: 'bomb-text-card',
            ...(card.failureReason
              ? { failureReason: card.failureReason }
              : {}),
          },
        } as CandidateAuthoring;
        if (card.governed) {
          composedMedia = {
            mediaPlan: card.governed.mediaPlan,
            mediaReviewRevision: card.governed.mediaReviewRevision || 1,
          };
        }
      }
      const slotFamily = assignedSlot
        ? input.context.canonicalFamilies?.families?.find(
            (family) => family.familyKey === assignedSlot.familyKey,
          )
        : undefined;
      // A close-up and a full photo of one animal are two questions where
      // the Scope's catalog says so (owner, animals/wild, 2026-12-11). The
      // presentation is the family's, written by the engine: what the model
      // put in its own payload under that name is never kept.
      draft = withSubjectPresentation(draft, slotFamily?.subjectPresentation);
      // The bank entry drawn for this slot: its question, options or number
      // replace the model's (family-bank.ts), and the entry is the item's
      // identity, so the library is not asked it twice.
      const banked = bank.plans.get(ordinal);
      let bankSubject: FamilyBankSubjectStamp | undefined;
      if (banked) {
        const written = draft;
        // The item is the entry's, not the model's: a draft about another
        // subject is refused by the screen, never written over (round 3:
        // a gorilla question saved with a hyena concept and hyena claims).
        // A question the slot's template fixed is not the model's to word,
        // so only the concept is held to the subject (the same sentence the
        // screen holds the item to, below).
        // A text question shows no picture, so one the model asked for is
        // not held against it; it is dropped below when the note was off.
        const textSlot = assignedSlot?.evidenceType === 'none';
        bankSubject = familyBankSubjectCheck(
          banked.entry,
          {
            concept: (authoring as { concept?: unknown } | undefined)?.concept,
            prompt: written.prompt,
            shown: textSlot ? [] : shownIntentWords(authoring),
          },
          fcPlan?.fixedPrompt ??
            picturePlan?.record.prompt ??
            assignedSlot?.variantPrompt,
        );
        // The note was about something else and the bank fixed the question:
        // nothing the model wrote beside that note is kept.
        if (bankSubject?.ignoredConcept !== undefined) {
          authoring = withoutModelRemarks(authoring, textSlot);
        }
        // The concept is the entry's brief and the claims the fact check
        // reads are the sources' own words, never the model's paraphrase
        // («commonly cited as about 62 km/h»).
        // The part of a photo whose colour is the answer is the entry's too.
        const { colourTargetPart } = banked.entry;
        authoring = {
          ...(authoring ?? {}),
          concept: banked.entry.brief,
          ...(colourTargetPart ? { colourTargetPart } : {}),
        } as typeof authoring;
        factualClaims = familyBankClaims(banked.entry);
        draft = applyFamilyBankEntry(
          draft,
          banked.entry,
          `${seedId}:${ordinal}`,
        );
        const rationale = (authoring as { distractorRationale?: unknown })
          ?.distractorRationale;
        // The grid arithmetic the screen checks is the engine's number's now.
        const { slider, correctValue } = banked.entry;
        if (slider && correctValue !== undefined) {
          authoring = {
            ...(authoring ?? {}),
            stepsFromMin: Math.round((correctValue - slider.min) / slider.step),
          } as typeof authoring;
        }
        const entryRationale = familyBankRationale(banked.entry, draft);
        if (entryRationale) {
          authoring = {
            ...(authoring ?? {}),
            distractorRationale: entryRationale,
          } as typeof authoring;
        } else if (banked.entry.options && rationale !== undefined) {
          authoring = {
            ...(authoring ?? {}),
            distractorRationale: remapDistractorRationale(
              rationale,
              written,
              draft,
            ),
          } as typeof authoring;
        }
        draft = {
          ...draft,
          metadata: {
            ...((draft.metadata as Record<string, unknown> | undefined) ?? {}),
            entityId: familyBankEntityId(banked.familyKey, banked.entry.key),
          },
        };
      }
      // What keeps two questions out of one challenge is the bank's to say, or
      // the engine's own drawing's.
      draft = withDrawTags(draft, banked?.entry.tags ?? composed?.drawTags);
      // A picture family's names and difficulty are the catalog's
      // (catalog-answers.ts): the model only chose which animal.
      let catalogAnswer: CatalogAnswerStamp | undefined;
      let catalogSearch: string | undefined;
      let catalogCloseUpPart: string | undefined;
      // A bank entry Data rated carries its own difficulty (family-bank.ts).
      let slotDifficulty =
        banked?.entry.difficulty ??
        composed?.difficulty ??
        assignedSlot?.difficulty;
      const answerPayload = draft.answerPayload as
        { mode?: unknown; acceptedAnswers?: unknown } | undefined;
      if (slotFamily?.answers?.length && answerPayload?.mode === 'match') {
        const match = matchCatalogAnswer(
          Array.isArray(answerPayload.acceptedAnswers)
            ? answerPayload.acceptedAnswers
            : [],
          slotFamily.answers,
        );
        if (match.status === 'matched') {
          draft = {
            ...draft,
            answerPayload: {
              ...answerPayload,
              acceptedAnswers: catalogAcceptedAnswers(match.entry),
            },
          };
          slotDifficulty = catalogDifficulty(
            match.entry,
            assignedSlot?.variantKey,
            assignedSlot?.difficulty,
          );
          catalogSearch = match.entry.search;
          catalogCloseUpPart = match.entry.closeUpPart;
          catalogAnswer = { status: 'matched', answer: match.entry.answer };
        } else {
          catalogAnswer =
            match.status === 'ambiguous'
              ? { status: 'ambiguous', candidates: match.answers }
              : { status: 'unknown' };
        }
      }
      const slotVariant = slotFamily?.variants?.find(
        (variant) => variant.key === assignedSlot?.variantKey,
      );
      const mergedAuthoring = {
        ...(authoring ?? {}),
        ...(banked ? { familyBankEntry: banked.entry.key } : {}),
        ...(bankSubject ? { familyBankSubject: bankSubject } : {}),
        ...(catalogAnswer ? { catalogAnswer } : {}),
        ...(assignedSlot
          ? {
              assignedSlot: {
                slotIndex:
                  replacement?.slotIndexes[ordinal] ?? assignedSlot.slotIndex,
                familyKey: assignedSlot.familyKey,
                familyNameAr: assignedSlot.familyNameAr,
                // Read downstream by the media contract: a family whose
                // modality is a picture must be asked for one.
                ...(assignedSlot.familyModality
                  ? { familyModality: assignedSlot.familyModality }
                  : {}),
                ...(assignedSlot.evidenceType
                  ? { evidenceType: assignedSlot.evidenceType }
                  : {}),
                ...(assignedSlot.imageAcquisition
                  ? { imageAcquisition: assignedSlot.imageAcquisition }
                  : {}),
                ...(assignedSlot.imagePartCount
                  ? { imagePartCount: assignedSlot.imagePartCount }
                  : {}),
                ...(assignedSlot.closestSliderMode
                  ? { closestSliderMode: assignedSlot.closestSliderMode }
                  : {}),
                mode: assignedSlot.mode,
                difficulty: slotDifficulty,
                cognitiveTask: assignedSlot.cognitiveTask,
                // The template the slot was written in: what the next
                // batch reads to choose a different one.
                // A drawn picture subject carries its own template.
                ...(picturePlan?.record.variant || assignedSlot.variantKey
                  ? {
                      variantKey:
                        picturePlan?.record.variant ?? assignedSlot.variantKey,
                    }
                  : {}),
                // The sentence the template fixed, so the screen can tell a
                // written question from the one it was asked for.
                // An FC walkout fixes its own question by the card's
                // gender («مين هذي اللاعبة؟»), and the screen holds the
                // item to that one.
                ...(fcPlan?.fixedPrompt ||
                picturePlan?.record.prompt ||
                assignedSlot.variantPrompt
                  ? {
                      variantPrompt:
                        fcPlan?.fixedPrompt ??
                        picturePlan?.record.prompt ??
                        assignedSlot.variantPrompt,
                    }
                  : {}),
              },
            }
          : {}),
      };
      // A Scope about a game wants its pictures from inside the game. The
      // prompt already says so; the search and the vision check that run
      // later read it from here, so a found real-world photograph of the
      // thing the game modelled is refused rather than attached (staging job
      // 6b12e5bea5c86bd1e5fef490: Call of Duty weapons came back as Commons
      // photos of strangers, a tulip and a seascape).
      const pictureSubject = input.context.canonicalFamilies?.pictureSubject;
      const intent = (mergedAuthoring as { mediaIntent?: unknown }).mediaIntent;
      if (pictureSubject && intent && typeof intent === 'object') {
        (mergedAuthoring as { mediaIntent?: unknown }).mediaIntent = {
          ...(intent as Record<string, unknown>),
          pictureSubject: {
            realm: pictureSubject.realm,
            title: pictureSubject.title,
            ...(pictureSubject.titleAr
              ? { titleAr: pictureSubject.titleAr }
              : {}),
            ...(pictureSubject.fandomWiki
              ? { fandomWiki: pictureSubject.fandomWiki }
              : {}),
            // What the screen needs to refuse a subject with no usable
            // picture; the reasons stay in the prompt.
            ...(pictureSubject.unpicturable?.length
              ? {
                  unpicturable: pictureSubject.unpicturable.map(
                    ({ kind, terms }) => ({ kind, terms }),
                  ),
                }
              : {}),
          },
        };
      }
      // A bank entry's picture is looked up in the media library by the
      // entry's own names before the model's wording of the subject (GTA prod
      // 2026-12-13: «Ganton locator map GTA San Andreas» missed the Admin's
      // «Ganton» map). See `familyBankLibraryNames`.
      const bankIntent = (mergedAuthoring as { mediaIntent?: unknown })
        .mediaIntent;
      if (banked && bankIntent && typeof bankIntent === 'object') {
        const { names, aliases } = familyBankLibraryNames(banked.entry);
        // What the picture must show, and must not, is the entry's to say.
        const { pictureShows, pictureHides } = banked.entry;
        if (names.length || aliases.length || pictureShows || pictureHides) {
          (mergedAuthoring as { mediaIntent?: unknown }).mediaIntent = {
            ...(bankIntent as Record<string, unknown>),
            ...(names.length ? { libraryNames: names } : {}),
            ...(aliases.length ? { libraryAliases: aliases } : {}),
            ...(pictureShows ? { mustShow: pictureShows } : {}),
            ...(pictureHides ? { mustNotShow: pictureHides } : {}),
          };
        }
      }
      // What the catalog says of this family's pictures, for the search and
      // the vision check: real photographs only, one part filling the frame
      // for a detail template, and the species' plain name to search a
      // close-up with (animals/wild round 2). A full photo is not given the
      // bare name: Wikidata would answer it with the species' one catalogue
      // photo and attach it unseen-for-pose ahead of the posed ones.
      //
      // Animals prod-1 (2026-12-12): the part, the species and the close-up
      // itself now reach the vision check for every close-up, not only the
      // `detail` templates (requiredPart was empty on 11 of 12, and a
      // peacock head passed for a feather eye). A full photo of a real-photo
      // family searches the catalog's species name after the model's own
      // subject («Dromedary kneeling» found no camel): every such picture is
      // looked at before it is attached, so the species' one catalogue photo
      // cannot be attached unseen any more.
      const closeUpFamily = slotFamily?.subjectPresentation === 'close-up';
      const closeUpSearch =
        catalogSearch && closeUpFamily ? `${catalogSearch} close-up` : undefined;
      const speciesSearch =
        catalogSearch && slotFamily?.photographOnly && !closeUpFamily
          ? catalogSearch
          : undefined;
      const pictureIntent = (mergedAuthoring as { mediaIntent?: unknown })
        .mediaIntent;
      if (
        pictureIntent &&
        typeof pictureIntent === 'object' &&
        (slotFamily?.photographOnly ||
          slotVariant?.pictureFraming === 'detail' ||
          closeUpSearch)
      ) {
        (mergedAuthoring as { mediaIntent?: unknown }).mediaIntent = {
          ...(pictureIntent as Record<string, unknown>),
          ...(slotFamily?.photographOnly ? { photographOnly: true } : {}),
          ...(slotFamily?.photographOnly && catalogSearch
            ? { species: catalogSearch }
            : {}),
          ...(slotVariant?.pictureFraming === 'detail'
            ? { partFillsFrame: true }
            : {}),
          ...(closeUpFamily && slotFamily?.photographOnly
            ? { closeUp: true }
            : {}),
          // The part the catalog says this animal's close-up shows: the
          // vision check refuses a picture without it (round 3, prod-1).
          ...(catalogCloseUpPart &&
          (slotVariant?.pictureFraming === 'detail' ||
            (closeUpFamily && slotFamily?.photographOnly))
            ? { requiredPart: catalogCloseUpPart }
            : {}),
          ...(closeUpSearch
            ? { searchPhrases: [closeUpSearch] }
            : speciesSearch
              ? { searchPhrases: [speciesSearch] }
              : {}),
        };
      }
      // The Scope says where its sounds come from: its Fandom wiki (D-130),
      // a song's store preview (Music), or YouTube for a game (2026-12-12).
      const audio = (mergedAuthoring as { audioIntent?: unknown }).audioIntent;
      if (audio && typeof audio === 'object') {
        (mergedAuthoring as { audioIntent?: unknown }).audioIntent =
          withCatalogAudioSource(
            audio as Record<string, unknown>,
            input.context.canonicalFamilies,
          );
      }
      const candidateAuthoring =
        Object.keys(mergedAuthoring).length > 0 ? mergedAuthoring : null;
      // Whoever wrote the answers (model, bank, catalog or compositor), the
      // stored draft lists each one once.
      draft = withDistinctAcceptedAnswers(draft);
      // Upsert on (jobId, ordinal): a recovered job refills the same slots
      // instead of growing a second batch.
      await this.candidates
        .updateOne(
          { jobId: input.jobId, ordinal: jobOrdinal },
          {
            $set: {
              candidateId,
              status: 'generated',
              draft,
              findings: [],
              contextHash: effectiveContextHash,
              promptVersion,
              provider: providerName,
              model,
              attempt: input.attempt,
              failureReason: null,
              factualClaims,
              authoring: candidateAuthoring,
              factVerification: null,
              qualityEvaluation: null,
              compatibilityEvaluation: null,
              reviewRevision: 0,
              reviewStatus: 'pending',
              humanAssessment: null,
              reviewDecision: null,
              reviewEvents: [],
              publishedContentItemId: null,
              writeEpoch: input.leaseEpoch,
              ...(composedMedia ?? {}),
            },
          },
          { upsert: true },
        )
        .exec();
      saved.push({
        candidateId,
        ordinal: jobOrdinal,
        draft,
        factualClaims,
      });
    }
    return saved;
  }
  /**
   * Parse the structured response, strictly.
   *
   * A model that returns prose, truncated JSON or the wrong shape is a failed
   * generation, not something to repair by guessing. Phase 1c owns repair.
   */
  /**
   * One Closest candidate, parsed strictly.
   *
   * Shape only — range/step/target coherence is the deterministic screen's job
   * and the compatibility policy's after that. Parsing refuses non-finite
   * numbers here because a NaN would otherwise travel all the way to a Mongo
   * document before anything noticed.
   */
  /**
   * الكومبو: a staged, text-matched answer.
   *
   * The stage and the accepted answers are both refused rather than repaired.
   * A stage outside 1-4 cannot be guessed back into range, and an empty or
   * over-long answer list is a broken grading contract, not a formatting slip:
   * either one would reach a player's phone as a question that can never be
   * answered correctly.
   */
  private parseCombo(item: unknown): ParsedCandidate {
    const value = item as AuthoredImageFields & {
      concept?: unknown;
      comboStage?: unknown;
      stageJustification?: unknown;
      prompt?: unknown;
      acceptedAnswers?: unknown;
      answerKey?: unknown;
      answerKind?: unknown;
      factualClaims?: unknown;
    };
    const factualClaims = Array.isArray(value.factualClaims)
      ? value.factualClaims.filter(
          (claim): claim is string =>
            typeof claim === 'string' && Boolean(claim.trim()),
        )
      : [];
    if (!factualClaims.length) {
      throw new CandidateParseError(
        'CANDIDATE_FACTUAL_CLAIMS_REQUIRED',
        'every candidate must state its answer-critical claim',
      );
    }
    const stage = value.comboStage;
    if (
      typeof stage !== 'number' ||
      !Number.isInteger(stage) ||
      stage < 1 ||
      stage > 4
    ) {
      throw new CandidateParseError(
        'COMBO_STAGE_INVALID',
        'comboStage must be an integer from 1 to 4',
      );
    }
    // Two spellings the grader cannot tell apart are one answer, so the
    // duplicate check folds them the way grading does — إشبيلية and اشبيلية
    // differ by a hamza and nothing else. A lowercase key kept both, and the
    // screen then killed the item for repeating its own answer (owner,
    // 2026-11-28). The authored spelling of the first is what is kept.
    const seen = new Set<string>();
    const acceptedAnswers: string[] = [];
    for (const raw of Array.isArray(value.acceptedAnswers)
      ? value.acceptedAnswers
      : []) {
      const answer = text(raw);
      if (!answer) continue;
      const key = normalizeAnswer(answer);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      acceptedAnswers.push(answer);
    }
    if (
      !acceptedAnswers.length ||
      acceptedAnswers.length > COMBO_MAX_ACCEPTED_ANSWERS
    ) {
      throw new CandidateParseError(
        'COMBO_ACCEPTED_ANSWERS_INVALID',
        `acceptedAnswers must hold 1 to ${COMBO_MAX_ACCEPTED_ANSWERS} distinct non-empty answers`,
      );
    }
    return {
      factualClaims,
      draft: {
        prompt: { ar: typeof value.prompt === 'string' ? value.prompt : '' },
        answerPayload: { mode: 'match', acceptedAnswers },
        mechanicPayload: {
          comboStage: stage,
          // The answer's library link, when the generator named one. Kept
          // normalized so it compares with library keys; whether it exists in
          // the library is the screen's question, not the parser's.
          ...(text(value.answerKey) && normalizeAnswer(text(value.answerKey)!)
            ? {
                answerKey: normalizeAnswer(text(value.answerKey)!),
                ...(text(value.answerKind)
                  ? { answerKind: text(value.answerKind) }
                  : {}),
              }
            : {}),
        },
      },
      authoring: {
        ...(text(value.concept) ? { concept: text(value.concept) } : {}),
        ...(text(value.stageJustification)
          ? { stageJustification: text(value.stageJustification) }
          : {}),
        // An image family under this mechanic: the picture the question is
        // about, so discovery has a subject to search for instead of waiting
        // on a hand upload. Absent on a text slot, which is most of them.
        ...imageIntentFields(value),
      },
    };
  }
  private parseMarhala(item: unknown): ParsedCandidate {
    const value = item as AuthoredImageFields & {
      audioSubject?: unknown;
      audioSubjectAr?: unknown;
      audioCue?: unknown;
      audioSourceContext?: unknown;
      concept?: unknown;
      marhalaDifficulty?: unknown;
      difficultyJustification?: unknown;
      prompt?: unknown;
      options?: unknown;
      correctOptionId?: unknown;
      distractorRationale?: unknown;
      factualClaims?: unknown;
    };
    const factualClaims = Array.isArray(value.factualClaims)
      ? value.factualClaims.filter(
          (claim): claim is string =>
            typeof claim === 'string' && Boolean(claim.trim()),
        )
      : [];
    if (!factualClaims.length) {
      throw new CandidateParseError(
        'CANDIDATE_FACTUAL_CLAIMS_REQUIRED',
        'every candidate must state its answer-critical claim',
      );
    }
    if (!isMarhalaDifficulty(value.marhalaDifficulty)) {
      throw new CandidateParseError(
        'MARHALA_DIFFICULTY_INVALID',
        'marhalaDifficulty must be easy, medium or hard',
      );
    }
    const difficultyJustification = text(value.difficultyJustification);
    if (!difficultyJustification) {
      throw new CandidateParseError(
        'MARHALA_DIFFICULTY_JUSTIFICATION_REQUIRED',
        'difficultyJustification must explain the chosen risk band',
      );
    }
    const audioSubject = text(value.audioSubject);
    const audioSubjectAr = text(value.audioSubjectAr);
    const audioCue = text(value.audioCue);
    const audioSourceContext = text(value.audioSourceContext);
    if (
      (audioSubject || audioSubjectAr || audioCue || audioSourceContext) &&
      (!audioSubject || !audioCue || !audioSourceContext)
    ) {
      throw new CandidateParseError(
        'MARHALA_AUDIO_INTENT_INCOMPLETE',
        'an audio clip needs its subject, audible cue and exact game context',
      );
    }
    const audioIntent: CandidateAudioIntent | undefined =
      audioSubject && audioCue && audioSourceContext
        ? {
            slotKey: 'item-audio',
            subject: audioSubject,
            cue: audioCue,
            sourceContext: audioSourceContext,
            ...(audioSubjectAr ? { subjectAr: audioSubjectAr } : {}),
          }
        : undefined;
    const choices = settleMarhalaOptions(value);
    return {
      factualClaims,
      draft: {
        prompt: { ar: typeof value.prompt === 'string' ? value.prompt : '' },
        answerPayload: {
          mode: 'multiple_choice',
          options: choices.options.map((option) => ({
            id: option.id,
            label: { ar: option.label },
          })),
          correctOptionId: choices.correctOptionId,
        },
        mechanicPayload: { marhalaDifficulty: value.marhalaDifficulty },
      },
      authoring: {
        ...(text(value.concept) ? { concept: text(value.concept) } : {}),
        difficultyJustification,
        ...(choices.distractorRationale.length
          ? { distractorRationale: choices.distractorRationale }
          : {}),
        ...(audioIntent ? { audioIntent } : {}),
        ...imageIntentFields(value),
      },
    };
  }
  /**
   * One القنبلة candidate, parsed strictly.
   *
   * The picture is part of the item, so a candidate that does not say what its
   * picture shows is refused like one with no answer: there would be nothing to
   * search for, and the item could only ever be finished by hand.
   *
   * The draft carries no `media` yet. The image is found, reviewed and written
   * into the draft by the media stage; until then the canonical media contract
   * holds the candidate back, which is the point.
   *
   * A text-card slot (D-140) is the one exception: its question is one text in
   * `prompt.ar` that the engine draws as the picture, so it names no picture
   * to search for and carries no media intent. Every other rule here holds
   * for it unchanged.
   */
  private parseBomb(item: unknown, textCard = false): ParsedCandidate {
    const value = item as {
      concept?: unknown;
      imageSubject?: unknown;
      imageSubjectAr?: unknown;
      imageKind?: unknown;
      imageMustNotShow?: unknown;
      imageAltText?: unknown;
      imageParts?: unknown;
      imageAssemblyInstruction?: unknown;
      cardText?: unknown;
      prompt?: unknown;
      acceptedAnswers?: unknown;
      factualClaims?: unknown;
      angle?: unknown;
      timeAnchor?: unknown;
    };
    const factualClaims = Array.isArray(value.factualClaims)
      ? value.factualClaims.filter(
          (claim): claim is string =>
            typeof claim === 'string' && Boolean(claim.trim()),
        )
      : [];
    if (!factualClaims.length) {
      throw new CandidateParseError(
        'CANDIDATE_FACTUAL_CLAIMS_REQUIRED',
        'every candidate must state its answer-critical claim',
      );
    }
    const subject = text(value.imageSubject);
    if (!subject && !textCard) {
      throw new CandidateParseError(
        'BOMB_IMAGE_SUBJECT_REQUIRED',
        'every Bomb candidate must name the real subject its picture shows',
      );
    }
    // A text card's content, drawn as its picture; `prompt` is its short ask.
    const cardText = textCard ? text(value.cardText) : undefined;
    if (textCard && !cardText) {
      throw new CandidateParseError(
        'BOMB_TEXT_CARD_TEXT_REQUIRED',
        'a text-card slot must give the content the engine draws in cardText',
      );
    }
    const seen = new Set<string>();
    const acceptedAnswers: string[] = [];
    for (const raw of Array.isArray(value.acceptedAnswers)
      ? value.acceptedAnswers
      : []) {
      const answer = text(raw);
      if (!answer) continue;
      const key = normalizeAnswer(answer);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      acceptedAnswers.push(answer);
    }
    const maxAnswers = bombMaxAnswers(textCard);
    if (!acceptedAnswers.length || acceptedAnswers.length > maxAnswers) {
      throw new CandidateParseError(
        'BOMB_ACCEPTED_ANSWERS_INVALID',
        `acceptedAnswers must hold 1 to ${maxAnswers} distinct non-empty answers`,
      );
    }
    const angle = text(value.angle);
    const kind = text(value.imageKind);
    const mustNotShow = (
      Array.isArray(value.imageMustNotShow) ? value.imageMustNotShow : []
    )
      .map((entry) => text(entry))
      .filter((entry): entry is string => Boolean(entry));
    // A text card has no picture to search for, so it gets no intent at all.
    const mediaIntent: CandidateMediaIntent | undefined =
      textCard || !subject
        ? undefined
        : {
            slotKey: 'item-image',
            subject,
            ...(text(value.imageSubjectAr)
              ? { subjectAr: text(value.imageSubjectAr) }
              : {}),
            // An unknown kind is not worth losing the item over; it only tunes search.
            kind: (BOMB_IMAGE_KINDS as readonly string[]).includes(kind ?? '')
              ? (kind as BombImageKind)
              : 'other',
            mustNotShow,
            ...(text(value.imageAltText)
              ? { altText: text(value.imageAltText) }
              : {}),
            ...(Array.isArray(value.imageParts)
              ? {
                  parts: value.imageParts
                    .map((part) => text(part))
                    .filter((part): part is string => Boolean(part)),
                }
              : {}),
            ...(text(value.imageAssemblyInstruction)
              ? { assemblyInstruction: text(value.imageAssemblyInstruction) }
              : {}),
          };
    return {
      factualClaims,
      draft: {
        prompt: { ar: typeof value.prompt === 'string' ? value.prompt : '' },
        answerPayload: { mode: 'match', acceptedAnswers },
        // The card's content travels with the item, so the stored question
        // keeps what its picture says (D-140).
        ...(cardText
          ? { mechanicPayload: { bombTextCard: { text: cardText } } }
          : {}),
      },
      authoring: {
        ...(text(value.concept) ? { concept: text(value.concept) } : {}),
        // Kept so a reviewer, and the screen, can see what the item set out to
        // ask and which moment its answer is true for.
        ...((BOMB_ANGLES as readonly string[]).includes(angle ?? '')
          ? { angle }
          : {}),
        ...(text(value.timeAnchor)
          ? { timeAnchor: text(value.timeAnchor) }
          : {}),
        ...(mediaIntent ? { mediaIntent } : {}),
      },
    };
  }
  /**
   * من أول نغمة, a song the model named for a pinned Scope whose pins ran
   * out. The item is read as any model-authored song, then tied to the
   * Scope: an identity that survives spelling, no store search, a clip that
   * never sings the title. A song already asked, named twice, sung by a
   * singer already in the batch or newer than the Scope's era holds back
   * that item only.
   */
  private parseFirstNoteOpen(
    item: unknown,
    open: OpenSongsBatch,
    picked: Set<string>,
  ): ParsedCandidate {
    const parsed = this.parseFirstNote(item);
    const value = item as {
      songTitle?: unknown;
      songTitleAr?: unknown;
      artist?: unknown;
      artistAr?: unknown;
      clueKind?: unknown;
      contextualClue?: unknown;
    };
    const answers = (
      (parsed.draft.answerPayload as { acceptedAnswers?: string[] })
        ?.acceptedAnswers ?? []
    ).filter(Boolean);
    const titles = [
      text(value.songTitleAr),
      text(value.songTitle),
      ...answers,
    ].filter((title): title is string => Boolean(title));
    const artists = [text(value.artistAr), text(value.artist)].filter(
      (artist): artist is string => Boolean(artist),
    );
    const entityId = openSongEntityId(open.scopeKey, open.scope, {
      titles,
      singers: artists,
    });
    // One of the batch's unused pins, named by its title: it keeps its
    // verified recording and is written as the pinned path writes it. A
    // singer may give two pins; the singers of the pins are closed to the
    // songs the model names.
    const pin = open.pins?.find(
      (entry) => firstNoteEntityId(entry.track.trackId) === entityId,
    );
    if (
      pin &&
      !open.usedEntityIds.includes(entityId) &&
      !picked.has(entityId)
    ) {
      picked.add(entityId);
      picked.add(`artist:${normalizeAnswer(pin.artist.nameAr)}`);
      return this.firstNoteFromPin(
        pin,
        item as { concept?: unknown; clueKind?: unknown },
        parsed.factualClaims,
        answers,
      );
    }
    const singer = `artist:${normalizeAnswer(artists[0] ?? '')}`;
    const authoring = (parsed.authoring ?? {}) as CandidateAuthoring & {
      releaseYear?: number;
    };
    const year = authoring.releaseYear;
    const ceiling = open.scope.maxOriginalYear;
    const registryPin = openSongPin(open.scope, entityId);
    const latin = showsLatinSingers(open.scopeKey);
    const latinSinger = latin
      ? (registryPin?.artist.name ??
        latinSingerName(open.scopeKey, open.scope, artists))
      : undefined;
    const miss = open.usedEntityIds.includes(entityId)
      ? `${titles[0]} (already asked)`
      : picked.has(entityId)
        ? `${titles[0]} (twice)`
        : picked.has(singer)
          ? `${titles[0]} (singer twice)`
          : ceiling && typeof year === 'number' && year > ceiling
            ? `${titles[0]} (${year}, after ${ceiling})`
            : latin && !latinSinger
              ? `${titles[0]} (no Latin singer name)`
              : '';
    if (!miss) {
      picked.add(entityId);
      picked.add(singer);
    }
    const { minReleaseYear: _floor, ...audioIntent } = (authoring.audioIntent ??
      {}) as CandidateAudioIntent;
    void _floor;
    // The model's year is a claim, not a source: it guards the ceiling above
    // and is never shown as an era or kept as the original year.
    const shown = openSongClue({
      pin: registryPin,
      asked: text(value.clueKind),
      modelClue: withoutClueLabel(text(value.contextualClue)),
      artistAr: artists[0] ?? '',
      latinSinger,
    });
    const mechanicPayload = (parsed.draft.mechanicPayload ?? {}) as Record<
      string,
      unknown
    >;
    return {
      ...parsed,
      draft: {
        ...parsed.draft,
        mechanicPayload: {
          ...mechanicPayload,
          contextualClue: { ar: shown.clue },
          clueLabel: { ar: FIRST_NOTE_CLUE_LABELS[shown.kind] },
        },
        metadata: { entityId },
      },
      authoring: {
        ...authoring,
        // The era is the Scope's ceiling, checked above: the recent-songs
        // floor of the other Music Scopes does not apply.
        releaseYearFloor: null,
        ...(shown.originalYear
          ? {
              originalYear: shown.originalYear.year,
              originalYearSource: shown.originalYear.source,
            }
          : {}),
        openSong: true,
        ...(miss ? { songCatalogMiss: miss } : {}),
        ...(authoring.audioIntent
          ? {
              audioIntent: {
                ...audioIntent,
                cue: "the singer's voice, with no word of the title sung",
                sourceContext: `original recording by ${artists[0] ?? 'the singer'}`,
                skipStore: true,
                avoidSungTitles: [...new Set(titles)],
              },
            }
          : {}),
      },
    };
  }
  /**
   * من أول نغمة, model-named songs: each slot is read, then a slot whose song
   * is held back (already asked, a singer twice, after the era) or cannot be
   * read takes the first valid spare of its fame. A slot no spare can fill
   * keeps its held-back song, or fails the batch as before if it could not
   * be read at all.
   */
  private withOpenSpares(
    items: unknown[],
    spares: unknown,
    open: OpenSongsBatch,
    picked: Set<string>,
    isComposed: (ordinal: number) => boolean,
    discarded: (item?: unknown, ordinal?: number) => ParsedCandidate,
  ): ParsedCandidate[] {
    const results: (ParsedCandidate | CandidateParseError)[] = items.map(
      (item, ordinal) => {
        if (isComposed(ordinal)) return discarded(item, ordinal);
        try {
          return this.parseFirstNoteOpen(item, open, picked);
        } catch (error) {
          if (error instanceof CandidateParseError) return error;
          throw error;
        }
      },
    );
    const pool = (Array.isArray(spares) ? spares : []).slice(
      0,
      OPEN_SONG_SPARES,
    );
    const spent = new Set<number>();
    results.forEach((result, ordinal) => {
      const held =
        result instanceof CandidateParseError
          ? result.message
          : result.authoring?.songCatalogMiss;
      if (!held) return;
      const fame = open.slotFames?.[ordinal] ?? null;
      for (let index = 0; index < pool.length; index += 1) {
        if (spent.has(index)) continue;
        const spare = pool[index] as { fame?: unknown } | null;
        if (fame && spare?.fame !== fame) continue;
        spent.add(index);
        let parsed: ParsedCandidate;
        try {
          parsed = this.parseFirstNoteOpen(spare, open, picked);
        } catch (error) {
          if (error instanceof CandidateParseError) continue;
          throw error;
        }
        if (parsed.authoring?.songCatalogMiss) continue;
        this.logger.log(
          `FIRST_NOTE_OPEN_SPARE: slot ${ordinal} took a spare in place of ${held}`,
        );
        results[ordinal] = {
          ...parsed,
          authoring: { ...parsed.authoring, spareFor: held },
        };
        return;
      }
    });
    const settled = open.pins?.length
      ? this.pinsFirst(results, open.pins, open.slotFames, isComposed)
      : results;
    return settled.map((result) => {
      if (result instanceof CandidateParseError) throw result;
      return result;
    });
  }
  /**
   * من أول نغمة, a pinned Scope (owner, 2026-12-15): a batch spends its
   * unused pins in this order. First one pin of each singer, then a second
   * pin of a singer, and only once every pin is spent a song the model
   * named. The model is told so; this holds it to it. A slot whose song was
   * held back, or that the model gave a song of its own while a pin of its
   * fame is left, takes that pin; then a singer's second pin gives way to a
   * pin of a singer the batch does not have yet. A pin the engine places
   * is written from the registry, its clue the singer.
   */
  private pinsFirst(
    results: (ParsedCandidate | CandidateParseError)[],
    pins: FirstNoteSongCatalog['songs'],
    slotFames: readonly (FirstNoteSongFame | null)[] | undefined,
    isComposed: (ordinal: number) => boolean,
  ): (ParsedCandidate | CandidateParseError)[] {
    const out = [...results];
    const pinOf = (result: ParsedCandidate | CandidateParseError) =>
      result instanceof CandidateParseError ||
      result.authoring?.songCatalogMiss ||
      !result.authoring?.pinnedSong
        ? undefined
        : pins.find(
            (song) => song.pinned!.key === result.authoring!.pinnedSong,
          );
    const spent = new Set<string>();
    const singers = new Map<number, number>();
    const count = (artistId: number, by: number) =>
      singers.set(artistId, (singers.get(artistId) ?? 0) + by);
    for (const result of out) {
      const song = pinOf(result);
      if (!song) continue;
      spent.add(song.pinned!.key);
      count(song.artist.artistId, 1);
    }
    const fits = (song: (typeof pins)[number], ordinal: number) =>
      !slotFames?.[ordinal] || slotFames[ordinal] === song.pinned!.fame;
    const nextPin = (ordinal: number, newSingerOnly: boolean) => {
      const free = pins.filter(
        (song) => !spent.has(song.pinned!.key) && fits(song, ordinal),
      );
      return (
        free.find((song) => !singers.get(song.artist.artistId)) ??
        (newSingerOnly ? undefined : free[0])
      );
    };
    const place = (
      ordinal: number,
      song: (typeof pins)[number],
      reason: string,
    ) => {
      spent.add(song.pinned!.key);
      count(song.artist.artistId, 1);
      const placed = this.firstNoteFromPin(
        song,
        { clueKind: 'artist' },
        [`«${song.pinned!.titleAr}» من غناء ${song.artist.nameAr}`],
        [],
      );
      out[ordinal] = {
        ...placed,
        authoring: { ...placed.authoring, pinFor: reason },
      };
      this.logger.log(
        `FIRST_NOTE_PIN_FIRST: slot ${ordinal} took pin ${song.pinned!.key} in place of ${reason}`,
      );
    };
    // A pin the store could not read, named by the model, is still a pin.
    const registryPin = (result: ParsedCandidate | CandidateParseError) =>
      !(result instanceof CandidateParseError) &&
      !result.authoring?.songCatalogMiss &&
      String(
        (result.draft.metadata as { entityId?: unknown } | undefined)
          ?.entityId ?? '',
      ).startsWith('itunes:track:');
    // A held-back slot, or a song of the model's own, while a pin is left.
    out.forEach((result, ordinal) => {
      if (isComposed(ordinal) || pinOf(result) || registryPin(result)) return;
      const song = nextPin(ordinal, false);
      if (!song) return;
      const reason =
        result instanceof CandidateParseError
          ? result.message
          : (result.authoring?.songCatalogMiss ?? 'a song the model named');
      place(ordinal, song, reason);
    });
    // A singer's second pin, while a singer the batch lacks has one.
    const seen = new Set<number>();
    out.forEach((result, ordinal) => {
      if (isComposed(ordinal)) return;
      const song = pinOf(result);
      if (!song) return;
      if (!seen.has(song.artist.artistId)) {
        seen.add(song.artist.artistId);
        return;
      }
      const fresh = nextPin(ordinal, true);
      if (!fresh) return;
      count(song.artist.artistId, -1);
      spent.delete(song.pinned!.key);
      place(ordinal, fresh, `${song.pinned!.key} (singer twice)`);
      seen.add(fresh.artist.artistId);
    });
    return out;
  }
  /**
   * من أول نغمة: one song. The prompt is fixed — the player always names the
   * song — so the model's work is the song, its clue and its answers. The clip
   * is the opening of the song's store preview, cut to the auction ceiling by
   * the media stage; the auction decides how much of it is heard.
   */
  /**
   * من أول نغمة from a theme list («سبيستون»): the model named a theme by id
   * and a clue kind; the list is the truth for everything else. The answer
   * is the cartoon's name (Arabic, fan forms, original title), the prompt
   * «وش الكرتون؟», the clue the verified voice or the genre. The recording is
   * the reviewer's YouTube pick, and the clip must not sing the cartoon's
   * name. An unknown id or a theme twice holds back that item only.
   */
  private parseFirstNoteTheme(
    item: unknown,
    batch: ThemeBatch,
    picked: Set<string>,
  ): ParsedCandidate {
    const value = (item ?? {}) as {
      concept?: unknown;
      themeId?: unknown;
      clueKind?: unknown;
      factualClaims?: unknown;
    };
    const id = (text(value.themeId) ?? '').toUpperCase();
    const entry = batch.entries.find((candidate) => candidate.id === id);
    if (!entry) {
      throw new CandidateParseError(
        'FIRST_NOTE_THEME_UNKNOWN',
        `theme id "${id}" is not in the batch's theme list`,
      );
    }
    const { theme } = entry;
    const entityId = themeEntityId(batch.scopeKey, theme.key);
    const miss = picked.has(entityId) ? `${theme.titleAr} (twice)` : '';
    picked.add(entityId);
    const seen = new Set<string>();
    const acceptedAnswers: string[] = [];
    for (const answer of themeAnswers(theme)) {
      const key = normalizeAnswer(answer);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      acceptedAnswers.push(answer);
    }
    acceptedAnswers.splice(COMBO_MAX_ACCEPTED_ANSWERS);
    const shown = themeClue(theme, text(value.clueKind));
    const modelClaims = Array.isArray(value.factualClaims)
      ? value.factualClaims.filter(
          (claim): claim is string =>
            typeof claim === 'string' && Boolean(claim.trim()),
        )
      : [];
    const factualClaims = [
      `«${theme.titleAr}» هو الاسم العربي لـ ${theme.originalTitle} كما عُرض على سبيستون`,
      ...(shown.kind === 'artist'
        ? [`شارة «${theme.titleAr}» العربية بصوت ${shown.clue}`]
        : []),
      ...modelClaims,
    ];
    const audioIntent: CandidateAudioIntent = {
      slotKey: FIRST_NOTE_AUDIO_SLOT,
      subject: `${theme.originalTitle} Arabic opening - Spacetoon`,
      subjectAr: `شارة ${theme.titleAr} - ${batch.searchSuffixAr}`,
      cue: "the original Arabic theme as aired, with no word of the cartoon's name sung",
      sourceContext: `original Arabic Spacetoon theme of ${theme.titleAr}${theme.version ? ` (${theme.version})` : ''}; not a remake, cover, piano version or medley`,
      songPreview: true,
      openingClipSeconds: FIRST_NOTE_MAX_BID_SECONDS,
      skipStore: true,
      avoidSungTitles: acceptedAnswers,
    };
    return {
      factualClaims,
      draft: {
        prompt: { ar: FIRST_NOTE_THEME_PROMPT_AR },
        answerPayload: { mode: 'match', acceptedAnswers },
        mechanicPayload: {
          variant: 'first-note',
          contextualClue: { ar: shown.clue },
          clueLabel: { ar: FIRST_NOTE_CLUE_LABELS[shown.kind] },
        },
        metadata: { entityId },
      },
      authoring: {
        ...(text(value.concept) ? { concept: text(value.concept) } : {}),
        // No year floor: every theme is older than the recent-songs rule.
        releaseYearFloor: null,
        ...(theme.originalYear
          ? {
              originalYear: theme.originalYear.year,
              originalYearSource: theme.originalYear.source,
            }
          : {}),
        fameTier: FIRST_NOTE_SONG_FAME_LABELS[theme.fame],
        theme: theme.key,
        ...(miss ? { songCatalogMiss: miss } : {}),
        audioIntent,
      },
    };
  }
  /**
   * خمّن المخفي: one animal, shaped as the item the game reads
   * (`qassa-athar-content.ts`). The claims are the engine's, one per column
   * value, so the fact check sees every value. A record with a missing or
   * out-of-list value is not thrown out here: the deterministic screen holds
   * back that one animal and the rest of the batch stands.
   */
  private parseQassaAthar(item: unknown): ParsedCandidate {
    const proposal = readQassaAtharProposal(item);
    if (!proposal.nameAr) {
      throw new CandidateParseError(
        'QASSA_ATHAR_NAME_REQUIRED',
        'every خمّن المخفي candidate must name its animal',
      );
    }
    const mechanicPayload = qassaAtharPayloadOf(proposal);
    return {
      factualClaims: qassaAtharFactualClaims(proposal, mechanicPayload),
      draft: {
        prompt: { ar: proposal.nameAr },
        answerPayload: {
          mode: 'match',
          acceptedAnswers: qassaAtharAcceptedAnswers(
            proposal.nameAr,
            proposal.aliasesAr,
          ),
        },
        mechanicPayload,
        // The animal is the item's entity: a stored one is never proposed
        // again under the same id (`existingEntityIds`).
        metadata: { entityId: `qassa-athar:${mechanicPayload.animalId}` },
      },
      authoring: {
        ...(proposal.concept ? { concept: proposal.concept } : {}),
        qassaAthar: {
          ...(proposal.scopeKey ? { scopeKey: proposal.scopeKey } : {}),
          ...(proposal.nameEn ? { nameEn: proposal.nameEn } : {}),
        },
      },
    };
  }
  private parseFirstNote(item: unknown): ParsedCandidate {
    const value = item as {
      concept?: unknown;
      songTitle?: unknown;
      songTitleAr?: unknown;
      artist?: unknown;
      artistAr?: unknown;
      releaseYear?: unknown;
      clueKind?: unknown;
      contextualClue?: unknown;
      acceptedAnswers?: unknown;
      factualClaims?: unknown;
    };
    const factualClaims = Array.isArray(value.factualClaims)
      ? value.factualClaims.filter(
          (claim): claim is string =>
            typeof claim === 'string' && Boolean(claim.trim()),
        )
      : [];
    if (!factualClaims.length) {
      throw new CandidateParseError(
        'CANDIDATE_FACTUAL_CLAIMS_REQUIRED',
        'every candidate must state its answer-critical claim',
      );
    }
    const songTitle = text(value.songTitle);
    const artist = text(value.artist);
    if (!songTitle || !artist) {
      throw new CandidateParseError(
        'FIRST_NOTE_SONG_REQUIRED',
        'every من أول نغمة candidate must name its song and artist',
      );
    }
    const clue = withoutClueLabel(text(value.contextualClue));
    if (!clue) {
      throw new CandidateParseError(
        'FIRST_NOTE_CLUE_REQUIRED',
        'every من أول نغمة candidate needs its pre-auction clue',
      );
    }
    const seen = new Set<string>();
    const acceptedAnswers: string[] = [];
    for (const raw of Array.isArray(value.acceptedAnswers)
      ? value.acceptedAnswers
      : []) {
      const answer = text(raw);
      if (!answer) continue;
      const key = normalizeAnswer(answer);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      acceptedAnswers.push(answer);
    }
    if (
      !acceptedAnswers.length ||
      acceptedAnswers.length > COMBO_MAX_ACCEPTED_ANSWERS
    ) {
      throw new CandidateParseError(
        'FIRST_NOTE_ACCEPTED_ANSWERS_INVALID',
        `acceptedAnswers must hold 1 to ${COMBO_MAX_ACCEPTED_ANSWERS} distinct non-empty answers`,
      );
    }
    // A clue holding the title, or a song older than the floor, blocks only
    // that item: the deterministic screen holds it back. Throwing here would
    // fail the whole batch over one bad song.
    const releaseYear =
      typeof value.releaseYear === 'number' &&
      Number.isInteger(value.releaseYear)
        ? value.releaseYear
        : Number.parseInt(String(value.releaseYear ?? ''), 10);
    const clueKind = (FIRST_NOTE_CLUE_KINDS as readonly string[]).includes(
      text(value.clueKind) ?? '',
    )
      ? (text(value.clueKind) as FirstNoteClueKind)
      : 'other';
    const songTitleAr = text(value.songTitleAr);
    const artistAr = text(value.artistAr);
    const audioIntent: CandidateAudioIntent = {
      slotKey: FIRST_NOTE_AUDIO_SLOT,
      subject: `${songTitle} - ${artist}`,
      ...(songTitleAr || artistAr
        ? {
            subjectAr: `${songTitleAr ?? songTitle} - ${artistAr ?? artist}`,
          }
        : {}),
      cue: 'the opening of the official studio recording',
      sourceContext: `official studio recording by ${artist}`,
      songPreview: true,
      openingClipSeconds: FIRST_NOTE_MAX_BID_SECONDS,
      minReleaseYear: FIRST_NOTE_MIN_RELEASE_YEAR,
    };
    return {
      factualClaims,
      draft: {
        prompt: { ar: FIRST_NOTE_PROMPT_AR },
        answerPayload: { mode: 'match', acceptedAnswers },
        mechanicPayload: {
          variant: 'first-note',
          contextualClue: { ar: clue },
          clueLabel: { ar: FIRST_NOTE_CLUE_LABELS[clueKind] },
        },
      },
      authoring: {
        ...(text(value.concept) ? { concept: text(value.concept) } : {}),
        ...(Number.isFinite(releaseYear) ? { releaseYear } : {}),
        audioIntent,
      },
    };
  }
  /**
   * من أول نغمة from the batch's song catalog: the model named a song by id.
   * Title, artist, year and the clip's preview come from that store track;
   * the model's part is the Arabic title, the answers and the clue kind. An
   * id the catalog does not hold, or one already used, holds back that item
   * only.
   */
  private parseFirstNoteFromCatalog(
    item: unknown,
    catalog: FirstNoteSongCatalog,
    picked: Set<string>,
  ): ParsedCandidate {
    const value = item as {
      concept?: unknown;
      songId?: unknown;
      songTitleAr?: unknown;
      clueKind?: unknown;
      contextualClue?: unknown;
      acceptedAnswers?: unknown;
      factualClaims?: unknown;
    };
    const factualClaims = Array.isArray(value.factualClaims)
      ? value.factualClaims.filter(
          (claim): claim is string =>
            typeof claim === 'string' && Boolean(claim.trim()),
        )
      : [];
    if (!factualClaims.length) {
      throw new CandidateParseError(
        'CANDIDATE_FACTUAL_CLAIMS_REQUIRED',
        'every candidate must state its answer-critical claim',
      );
    }
    const songId = (text(value.songId) ?? '').toUpperCase();
    const song = catalog.songs.find((entry) => entry.id === songId);
    const songTitleAr = text(value.songTitleAr);
    const answers = [
      ...(Array.isArray(value.acceptedAnswers) ? value.acceptedAnswers : []),
      ...(song ? [song.track.trackName.replace(/\s*[([].*$/, '')] : []),
    ];
    const seen = new Set<string>();
    const acceptedAnswers: string[] = [];
    for (const raw of answers) {
      const answer = text(raw);
      if (!answer) continue;
      const key = normalizeAnswer(answer);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      acceptedAnswers.push(answer);
    }
    if (!acceptedAnswers.length) {
      throw new CandidateParseError(
        'FIRST_NOTE_ACCEPTED_ANSWERS_INVALID',
        'acceptedAnswers must hold at least one non-empty answer',
      );
    }
    acceptedAnswers.splice(COMBO_MAX_ACCEPTED_ANSWERS);
    // A pinned catalog may ask a singer twice once every singer has a song
    // (owner, 2026-12-15): `pinsFirst` swaps a second song of a singer for
    // an unused singer's pin where one is left.
    const miss = !song
      ? songId || '(none)'
      : picked.has(songId)
        ? `${songId} (twice)`
        : '';
    if (song && !miss) picked.add(songId);
    if (!song || miss) {
      const clue = withoutClueLabel(text(value.contextualClue)) ?? '';
      return {
        factualClaims,
        draft: {
          prompt: { ar: FIRST_NOTE_PROMPT_AR },
          answerPayload: { mode: 'match', acceptedAnswers },
          mechanicPayload: {
            variant: 'first-note',
            contextualClue: { ar: clue },
            clueLabel: { ar: FIRST_NOTE_CLUE_LABELS.other },
          },
        },
        authoring: {
          ...(text(value.concept) ? { concept: text(value.concept) } : {}),
          songCatalogMiss: miss || '(none)',
        },
      };
    }
    if (song.pinned) {
      return this.firstNoteFromPin(
        song,
        value,
        factualClaims,
        acceptedAnswers,
      );
    }
    const { track, artist, tier } = song;
    const isSingle =
      !track.collectionName ||
      /-\s*(single|ep)\s*$/i.test(track.collectionName);
    let clueKind: FirstNoteClueKind = (
      FIRST_NOTE_CLUE_KINDS as readonly string[]
    ).includes(text(value.clueKind) ?? '')
      ? (text(value.clueKind) as FirstNoteClueKind)
      : 'artist';
    // The store's year for an old song is usually a reissue's; an era is
    // vague for anything recent; a single has no album to name.
    if (clueKind === 'year' && (tier === 'classic' || !track.releaseYear))
      clueKind = 'artist';
    if (clueKind === 'era' && tier !== 'classic') clueKind = 'artist';
    if (clueKind === 'album' && isSingle) clueKind = 'artist';
    const modelClue = withoutClueLabel(text(value.contextualClue));
    if (
      (clueKind === 'other' || clueKind === 'era' || clueKind === 'album') &&
      !modelClue
    )
      clueKind = 'artist';
    if (
      clueKind === 'other' &&
      song.latinSinger &&
      clueNamesSinger(modelClue!, artist.nameAr)
    )
      clueKind = 'artist';
    const clue =
      clueKind === 'artist'
        ? (song.latinSinger ?? artist.nameAr)
        : clueKind === 'year'
          ? String(track.releaseYear)
          : modelClue!;
    const audioIntent: CandidateAudioIntent = {
      slotKey: FIRST_NOTE_AUDIO_SLOT,
      subject: `${track.trackName} - ${track.artistName}`,
      subjectAr: `${songTitleAr ?? track.trackName} - ${artist.nameAr}`,
      cue: 'the opening of the official studio recording',
      sourceContext: `store track ${track.trackId} by ${track.artistName}`,
      songPreview: true,
      openingClipSeconds: FIRST_NOTE_MAX_BID_SECONDS,
      songTrack: {
        trackId: track.trackId,
        trackName: track.trackName,
        artistName: track.artistName,
        ...(track.collectionName
          ? { collectionName: track.collectionName }
          : {}),
        previewUrl: track.previewUrl,
        trackViewUrl: track.trackViewUrl,
        ...(track.releaseYear !== undefined
          ? { releaseYear: track.releaseYear }
          : {}),
      },
    };
    return {
      factualClaims,
      draft: {
        prompt: { ar: FIRST_NOTE_PROMPT_AR },
        answerPayload: { mode: 'match', acceptedAnswers },
        mechanicPayload: {
          variant: 'first-note',
          contextualClue: { ar: clue },
          clueLabel: { ar: FIRST_NOTE_CLUE_LABELS[clueKind] },
        },
        metadata: { entityId: firstNoteEntityId(track.trackId) },
      },
      authoring: {
        ...(text(value.concept) ? { concept: text(value.concept) } : {}),
        ...(track.releaseYear !== undefined
          ? { releaseYear: track.releaseYear }
          : {}),
        releaseYearFloor: FIRST_NOTE_TIER_MIN_YEAR[tier],
        fameTier: FIRST_NOTE_TIER_LABELS[tier],
        audioIntent,
      },
    };
  }
  /**
   * من أول نغمة from a pinned song (زمن الطيبين). The registry is the truth:
   * the Arabic title and its other names lead the answers, the clue is the
   * singer, a decade from a sourced original year, or the model's short
   * «other» clue; never the store's year or album, both a reissue's. The clip
   * must avoid the sung title (`avoidSungTitles`).
   */
  private firstNoteFromPin(
    song: FirstNoteSongCatalog['songs'][number],
    value: { concept?: unknown; clueKind?: unknown; contextualClue?: unknown },
    factualClaims: string[],
    modelAnswers: string[],
  ): ParsedCandidate {
    const pin = song.pinned!;
    const { track, artist } = song;
    const answers: string[] = [];
    const seen = new Set<string>();
    for (const answer of [
      pin.titleAr,
      ...(pin.alternates ?? []),
      ...modelAnswers,
      pin.titleStore,
    ]) {
      const key = normalizeAnswer(answer);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      answers.push(answer);
    }
    answers.splice(COMBO_MAX_ACCEPTED_ANSWERS);
    const decade = decadeLabelAr(pin.originalYear?.year);
    const asked = text(value.clueKind);
    const modelClue = withoutClueLabel(text(value.contextualClue));
    const clueKind: FirstNoteClueKind =
      asked === 'era' && decade
        ? 'era'
        : asked === 'other' &&
            modelClue &&
            !(song.latinSinger && clueNamesSinger(modelClue, artist.nameAr))
          ? 'other'
          : 'artist';
    const clue =
      clueKind === 'era'
        ? decade!
        : clueKind === 'other'
          ? modelClue!
          : (song.latinSinger ?? artist.nameAr);
    // Everything the question states is then the registry's own; only a clue
    // the model wrote («other») still has a fact to look up.
    const factsFromBank = clueKind !== 'other';
    const titles = [pin.titleAr, pin.titleStore, ...(pin.alternates ?? [])];
    const audioIntent: CandidateAudioIntent = {
      slotKey: FIRST_NOTE_AUDIO_SLOT,
      subject: `${track.trackName} - ${track.artistName}`,
      subjectAr: `${pin.titleAr} - ${artist.nameAr}`,
      cue: "the singer's voice, with no word of the title sung",
      sourceContext: `pinned store track ${track.trackId} by ${track.artistName}`,
      songPreview: true,
      openingClipSeconds: FIRST_NOTE_MAX_BID_SECONDS,
      songTrack: {
        trackId: track.trackId,
        trackName: track.trackName,
        artistName: track.artistName,
        ...(track.collectionName
          ? { collectionName: track.collectionName }
          : {}),
        previewUrl: track.previewUrl,
        trackViewUrl: track.trackViewUrl,
      },
      avoidSungTitles: titles,
    };
    return {
      factualClaims: factsFromBank
        ? [
            `سجل الأغاني المثبتة (${track.trackViewUrl}): «${pin.titleAr} — ${artist.nameAr}»`,
            ...(clueKind === 'era'
              ? [
                  `${pin.originalYear!.source}: «${pin.titleAr} — ${pin.originalYear!.year}»`,
                ]
              : []),
          ]
        : factualClaims,
      draft: {
        prompt: { ar: FIRST_NOTE_PROMPT_AR },
        answerPayload: { mode: 'match', acceptedAnswers: answers },
        mechanicPayload: {
          variant: 'first-note',
          contextualClue: { ar: clue },
          clueLabel: { ar: FIRST_NOTE_CLUE_LABELS[clueKind] },
        },
        metadata: { entityId: firstNoteEntityId(track.trackId) },
      },
      authoring: {
        ...(text(value.concept) ? { concept: text(value.concept) } : {}),
        // The store year is a reissue's: the tier has no floor, and only a
        // sourced original year is ever carried.
        releaseYearFloor: null,
        ...(pin.originalYear
          ? {
              originalYear: pin.originalYear.year,
              originalYearSource: pin.originalYear.source,
            }
          : {}),
        fameTier: FIRST_NOTE_SONG_FAME_LABELS[pin.fame],
        pinnedSong: pin.key,
        ...(factsFromBank ? { factsFromBank: true } : {}),
        audioIntent,
      },
    };
  }
  /**
   * من أول نغمة from the catalog: the store's Arabic names replace what the
   * model wrote back from Latin letters. The title leads the accepted
   * answers; an album clue names the album as Apple Music writes it, and a
   * single (album named as the song) falls back to the artist.
   */
  private async withArabicSongNames(
    parsed: ParsedCandidate[],
    catalogs: FirstNoteSongCatalogService,
    songCatalog: FirstNoteSongCatalog,
  ): Promise<void> {
    for (const candidate of parsed) {
      const intent = candidate.authoring?.audioIntent;
      const track = intent?.songTrack;
      if (!intent || !track) continue;
      // A pinned song's Arabic title is the registry's, chosen by a person.
      if ((candidate.authoring as { pinnedSong?: unknown }).pinnedSong)
        continue;
      const names = await catalogs.arabicNames(track.trackId);
      const arabic = (value: string | undefined) =>
        value && /[\u0600-\u06FF]/.test(value) ? value : undefined;
      const title = arabic(names.title);
      const album = arabic(names.album);
      const answerPayload = candidate.draft.answerPayload as {
        acceptedAnswers?: string[];
      };
      if (title && answerPayload.acceptedAnswers) {
        const key = normalizeAnswer(title);
        const rest = answerPayload.acceptedAnswers.filter(
          (answer) => normalizeAnswer(answer) !== key,
        );
        answerPayload.acceptedAnswers = [title, ...rest].slice(
          0,
          COMBO_MAX_ACCEPTED_ANSWERS,
        );
        intent.subjectAr = `${title} - ${(intent.subjectAr ?? '').split(' - ').slice(1).join(' - ') || track.artistName}`;
      }
      const mechanicPayload = candidate.draft.mechanicPayload as
        | {
            contextualClue?: { ar?: string };
            clueLabel?: { ar?: string };
          }
        | undefined;
      if (mechanicPayload?.clueLabel?.ar === FIRST_NOTE_CLUE_LABELS.album) {
        const singer =
          songCatalog.songs.find((song) => song.track.trackId === track.trackId)
            ?.latinSinger ??
          (intent.subjectAr ?? '').split(' - ').slice(1).join(' - ');
        const isSingle =
          album &&
          (/-\s*(single|ep)\s*$/i.test(album) ||
            (title && normalizeAnswer(album) === normalizeAnswer(title)));
        if (album && !isSingle) {
          mechanicPayload.contextualClue = { ar: album };
        } else if (singer) {
          mechanicPayload.contextualClue = { ar: singer };
          mechanicPayload.clueLabel = { ar: FIRST_NOTE_CLUE_LABELS.artist };
        }
      }
    }
  }
  private parseOddPiece(item: unknown): ParsedCandidate {
    const value = item as Record<string, unknown>;
    const text = (raw: unknown): string =>
      typeof raw === 'string' ? raw.trim() : '';
    const difficulty = text(value.difficulty);
    if (!['easy', 'medium', 'hard'].includes(difficulty)) {
      throw new CandidateParseError(
        'ODD_PIECE_DIFFICULTY_INVALID',
        'difficulty must be easy, medium, or hard',
      );
    }

    const viewType = text(value.viewType);
    if (
      ![
        'exterior-front',
        'exterior-rear',
        'exterior-side',
        'interior-cockpit',
      ].includes(viewType)
    ) {
      throw new CandidateParseError(
        'ODD_PIECE_VIEW_TYPE_INVALID',
        'viewType must be exterior-front, exterior-rear, exterior-side, or interior-cockpit',
      );
    }

    const targetVehicleIdentity = text(value.targetVehicleIdentity);
    const targetVehicleLabel = text(value.targetVehicleLabel);
    const intruderVehicleIdentity = text(value.intruderVehicleIdentity);
    const intruderVehicleLabel = text(value.intruderVehicleLabel);
    const intruderPartIdentity = text(value.intruderPartIdentity);
    const intruderPartLabel = text(value.intruderPartLabel);
    const targetSearchQuery = text(value.targetSearchQuery);
    const intruderSearchQuery = text(value.intruderSearchQuery);
    const segmentationPrompt = text(value.segmentationPrompt);
    const editInstruction = text(value.editInstruction);

    if (
      !targetVehicleIdentity ||
      !targetVehicleLabel ||
      !intruderVehicleIdentity ||
      !intruderVehicleLabel ||
      !intruderPartIdentity ||
      !intruderPartLabel ||
      !targetSearchQuery ||
      !segmentationPrompt ||
      !editInstruction
    ) {
      throw new CandidateParseError(
        'ODD_PIECE_FIELDS_REQUIRED',
        'odd-piece candidate requires vehicle identities, part identity, and media intent fields',
      );
    }

    if (targetVehicleIdentity === intruderVehicleIdentity) {
      throw new CandidateParseError(
        'ODD_PIECE_IDENTITIES_MUST_DIFFER',
        'target and intruder vehicles must be different identities',
      );
    }

    const factualClaims = buildOddPieceFactualClaims({
      targetVehicleLabel,
      intruderVehicleLabel,
    });
    const promptAr = selectOddPiecePrompt({
      targetVehicleIdentity,
      intruderPartIdentity,
    });

    return {
      factualClaims,
      draft: {
        prompt: { ar: promptAr },
        answerPayload: { mode: 'odd_piece' },
        mechanicPayload: {
          variant: 'odd-piece',
          version: 2,
          difficulty,
          targetVehicleIdentity,
          targetVehicleLabel,
          intruderVehicleIdentity,
          intruderVehicleLabel,
          intruderPartIdentity,
          intruderPartLabel,
        },
      },
      authoring: {
        ...(text(value.concept) ? { concept: text(value.concept) } : {}),
        oddPieceMediaIntent: {
          targetVehicleIdentity,
          targetVehicleLabel,
          intruderVehicleIdentity,
          intruderVehicleLabel,
          intruderPartIdentity,
          intruderPartLabel,
          // A wheel's design only reads from the side or a three-quarter
          // angle; straight-on front/rear photos hide the rim face.
          viewType:
            intruderPartIdentity === 'wheel-rim' ? 'exterior-side' : viewType,
          targetSearchQuery,
          ...(intruderSearchQuery ? { intruderSearchQuery } : {}),
          segmentationPrompt,
          editInstruction,
        },
      } as ParsedCandidate['authoring'],
    };
  }

  /**
   * A «مين أقرب» item written from a bank entry alone (Bank-Direct). The
   * entry is put through the same parser as a model's reply, so a position
   * line, a reference slider and their claims are held to the same rules;
   * the entry itself is then written over the draft per slot, as for any
   * banked slot (`applyFamilyBankEntry`).
   */
  private bankDirectClosestCandidate(entry: FamilyBankEntry): ParsedCandidate {
    const slider = entry.slider!;
    const built = this.parseClosest({
      sliderMode: familyBankSliderMode(slider),
      concept: entry.brief,
      prompt: entry.prompt,
      domainDescription: entry.brief,
      min: slider.min,
      max: slider.max,
      step: slider.step,
      correctValue: entry.correctValue,
      ...(slider.unit ? { unit: slider.unit } : {}),
      leftAnchor: slider.leftAnchor ?? '',
      rightAnchor: slider.rightAnchor ?? '',
      factualClaims: familyBankClaims(entry),
    });
    return {
      ...built,
      authoring: { ...(built.authoring ?? {}), bankDirect: true },
    };
  }

  /**
   * An «اقرأ خصمك» question written from a bank entry alone (Bank-Direct).
   * `seed` is the one the bank step writes the entry over the draft with, so
   * the options stand in one order throughout.
   */
  private bankDirectRyoCandidate(
    entry: FamilyBankEntry,
    seed: string,
  ): ParsedCandidate {
    const draft = applyFamilyBankEntry({}, entry, seed);
    return {
      draft,
      factualClaims: familyBankClaims(entry),
      authoring: {
        concept: entry.brief,
        distractorRationale: familyBankRationale(entry, draft),
        bankDirect: true,
      },
    };
  }

  /**
   * «تقليد الصوت» from a pinned clip (voice-mimic-clips.data.ts): the prompt,
   * the voice and the line are the clip's, and its audio intent carries the
   * one source and window enrichment cuts, with nothing searched or located.
   * Its claims name the registry, the source a person listened to, so the
   * item is not sent to a web search for a clip it cannot hear.
   */
  private pinnedVoiceMimicCandidate(
    clip: PinnedVoiceMimicClip,
  ): ParsedCandidate {
    const sourceUrl = pinnedVoiceMimicSourceUrl(clip);
    const window = `${clip.startSeconds}s +${clip.durationSeconds}s`;
    const built = this.parseClosest({
      sliderMode: 'voice-mimic',
      concept: `«${clip.characterOrSource}» — ${clip.referenceTranscript}`,
      prompt: clip.promptAr,
      audioSubject: clip.characterOrSource,
      audioSubjectAr: clip.characterOrSource,
      audioCue: `the pinned ${clip.clipKind} moment «${clip.referenceTranscript}» (${window})`,
      audioSourceContext: `pinned voice-mimic clip ${clip.key}: ${sourceUrl} from ${window}`,
      voiceClipKind: clip.clipKind,
      voiceMaxRecordSeconds: clip.maxRecordSeconds,
      voiceCharacterOrSource: clip.characterOrSource,
      voiceReferenceTranscript: clip.referenceTranscript,
      factualClaims: [
        `سجل مقاطع تقليد الصوت (${sourceUrl}): «${clip.characterOrSource}»`,
        `سجل مقاطع تقليد الصوت (${sourceUrl}): «${window}: ${clip.referenceTranscript}»`,
      ],
    });
    const authoring = (built.authoring ?? {}) as {
      audioIntent?: CandidateAudioIntent;
    };
    return {
      ...built,
      draft: {
        ...built.draft,
        metadata: {
          ...((built.draft.metadata as Record<string, unknown> | undefined) ??
            {}),
          entityId: pinnedVoiceMimicEntityId(clip.key),
        },
      },
      authoring: {
        ...authoring,
        bankDirect: true,
        pinnedVoiceMimicClip: clip.key,
        ...(authoring.audioIntent
          ? {
              audioIntent: {
                ...authoring.audioIntent,
                pinnedClip: {
                  key: clip.key,
                  ...(clip.source.youtubeVideoId
                    ? { youtubeVideoId: clip.source.youtubeVideoId }
                    : {}),
                  ...(clip.source.itunesTrackId
                    ? { itunesTrackId: clip.source.itunesTrackId }
                    : {}),
                  ...(clip.source.directAudioUrl
                    ? { directAudioUrl: clip.source.directAudioUrl }
                    : {}),
                  ...(clip.source.pageUrl
                    ? { pageUrl: clip.source.pageUrl }
                    : {}),
                  ...(clip.source.licenceNote
                    ? { licenceNote: clip.source.licenceNote }
                    : {}),
                  startSeconds: clip.startSeconds,
                  durationSeconds: clip.durationSeconds,
                },
              },
            }
          : {}),
      },
    };
  }

  private parseClosest(item: unknown): ParsedCandidate {
    const value = item as AuthoredImageFields & {
      concept?: unknown;
      answerBasis?: unknown;
      playerReasoningStrategy?: unknown;
      prompt?: unknown;
      domainDescription?: unknown;
      sliderMode?: unknown;
      leftAnchor?: unknown;
      rightAnchor?: unknown;
      min?: unknown;
      max?: unknown;
      step?: unknown;
      correctValue?: unknown;
      stepsFromMin?: unknown;
      unit?: unknown;
      displayFormat?: unknown;
      colourTargetPart?: unknown;
      voiceClipKind?: unknown;
      voiceMaxRecordSeconds?: unknown;
      voiceCharacterOrSource?: unknown;
      voiceReferenceTranscript?: unknown;
      audioSubject?: unknown;
      audioSubjectAr?: unknown;
      audioCue?: unknown;
      audioSourceContext?: unknown;
      factualClaims?: unknown;
    };
    const num = (raw: unknown, field: string): number => {
      if (typeof raw !== 'number' || !Number.isFinite(raw)) {
        throw new CandidateParseError(
          'CLOSEST_NUMERIC_FIELD_INVALID',
          `${field} must be a finite number`,
        );
      }
      return raw;
    };
    const factualClaims = Array.isArray(value.factualClaims)
      ? (value.factualClaims as unknown[]).filter(
          (claim): claim is string =>
            typeof claim === 'string' && Boolean(claim.trim()),
        )
      : [];
    if (!factualClaims.length) {
      throw new CandidateParseError(
        'CANDIDATE_FACTUAL_CLAIMS_REQUIRED',
        'every candidate must state its answer-critical claim',
      );
    }
    const displayFormat =
      value.displayFormat === 'calendar-year' ? 'calendar-year' : 'number';
    const unit =
      typeof value.unit === 'string' && value.unit.trim()
        ? value.unit.trim()
        : undefined;
    // Absent on replies shaped before the second slider existed: those are
    // ordinary numeric sliders.
    const betweenAnchors = value.sliderMode === 'between-anchors';
    const numericReferences = value.sliderMode === 'numeric-references';
    const colourHue = value.sliderMode === 'colour-hue';
    const voiceMimic = value.sliderMode === 'voice-mimic';

    if (colourHue) {
      const colourTargetPart = text(value.colourTargetPart);
      const imageFields = imageIntentFields(value);
      if (!colourTargetPart) {
        throw new CandidateParseError(
          'CLOSEST_COLOUR_TARGET_PART_REQUIRED',
          'colour-hue candidate must specify colourTargetPart',
        );
      }
      if (!imageFields.mediaIntent) {
        throw new CandidateParseError(
          'CLOSEST_COLOUR_IMAGE_INTENT_REQUIRED',
          'colour-hue candidate must specify imageSubject and imageKind',
        );
      }
      const rawHue =
        typeof value.correctValue === 'number' &&
        Number.isFinite(value.correctValue)
          ? value.correctValue
          : 0;
      const hue = ((Math.round(rawHue) % 360) + 360) % 360;
      return {
        factualClaims,
        draft: {
          prompt: { ar: typeof value.prompt === 'string' ? value.prompt : '' },
          answerPayload: {
            mode: 'closest',
            correctValue: hue,
          },
          mechanicPayload: {
            closestSlider: {
              mode: 'colour-hue',
              min: 0,
              max: 360,
              step: 1,
              revealSeconds: 3,
            },
          },
          metadata: {
            notes: colourTargetNote(colourTargetPart),
          },
        },
        authoring: {
          concept: text(value.concept),
          ...(value.answerBasis === 'reasoning' ||
          value.answerBasis === 'knowledge-anchored'
            ? { answerBasis: value.answerBasis }
            : {}),
          playerReasoningStrategy: text(value.playerReasoningStrategy),
          domainDescription: text(value.domainDescription),
          colourTargetPart,
          ...imageFields,
        },
      };
    }

    if (voiceMimic) {
      const audioSubject = text(value.audioSubject);
      const audioSubjectAr = text(value.audioSubjectAr);
      const audioCue = text(value.audioCue);
      const audioSourceContext = text(value.audioSourceContext);
      if (!audioSubject || !audioCue || !audioSourceContext) {
        throw new CandidateParseError(
          'CLOSEST_VOICE_AUDIO_INTENT_INCOMPLETE',
          'voice-mimic candidate needs audioSubject, audioCue, and audioSourceContext',
        );
      }
      const clipKind =
        value.voiceClipKind === 'sound-effect' ? 'sound-effect' : 'speech';
      const rawSeconds =
        typeof value.voiceMaxRecordSeconds === 'number' &&
        Number.isFinite(value.voiceMaxRecordSeconds)
          ? Math.round(value.voiceMaxRecordSeconds)
          : CLOSEST_VOICE_MIMIC_DEFAULT_MAX_RECORD_SECONDS;
      const maxRecordSeconds = Math.min(10, Math.max(3, rawSeconds));
      const characterOrSource = text(value.voiceCharacterOrSource);
      const referenceTranscript = text(value.voiceReferenceTranscript);
      const audioIntent: CandidateAudioIntent = {
        slotKey: 'item-audio',
        subject: audioSubject,
        cue: audioCue,
        sourceContext: audioSourceContext,
        ...(audioSubjectAr ? { subjectAr: audioSubjectAr } : {}),
      };
      return {
        factualClaims,
        draft: {
          prompt: { ar: typeof value.prompt === 'string' ? value.prompt : '' },
          answerPayload: {
            mode: 'closest',
            correctValue: 100,
          },
          mechanicPayload: {
            closestSlider: {
              mode: 'voice-mimic',
              min: 0,
              max: 100,
              step: 1,
              unit: '%',
              clipKind,
              maxRecordSeconds,
              ...(characterOrSource ? { characterOrSource } : {}),
              ...(referenceTranscript ? { referenceTranscript } : {}),
            },
          },
          metadata: {
            notes: characterOrSource
              ? `Voice mimic: ${characterOrSource}`
              : undefined,
          },
        },
        authoring: {
          concept: text(value.concept),
          ...(value.answerBasis === 'reasoning' ||
          value.answerBasis === 'knowledge-anchored'
            ? { answerBasis: value.answerBasis }
            : {}),
          playerReasoningStrategy: text(value.playerReasoningStrategy),
          domainDescription: text(value.domainDescription),
          audioIntent,
        },
      };
    }
    if (numericReferences && factualClaims.length < 3) {
      throw new CandidateParseError(
        'CLOSEST_REFERENCE_CLAIMS_REQUIRED',
        'numeric references need separate reviewable claims for both anchors and the target',
      );
    }
    const leftAnchor = text(value.leftAnchor) ?? '';
    const rightAnchor = text(value.rightAnchor) ?? '';
    if (
      (betweenAnchors || numericReferences) &&
      (!leftAnchor ||
        !rightAnchor ||
        leftAnchor === rightAnchor ||
        leftAnchor.length > 80 ||
        rightAnchor.length > 80)
    ) {
      throw new CandidateParseError(
        'CLOSEST_SLIDER_ANCHORS_INVALID',
        'a reference slider needs two distinct labels of at most 80 characters',
      );
    }
    const correctValue = num(value.correctValue, 'correctValue');
    const min = num(value.min, 'min');
    const max = num(value.max, 'max');
    if (numericReferences && !(min < correctValue && correctValue < max)) {
      throw new CandidateParseError(
        'CLOSEST_REFERENCE_TARGET_INVALID',
        'the target must fall strictly between the two numeric references',
      );
    }
    const statedStep = num(value.step, 'step');
    const statedStepsFromMin =
      typeof value.stepsFromMin === 'number' &&
      Number.isFinite(value.stepsFromMin)
        ? value.stepsFromMin
        : undefined;
    // A derived answer is whatever the derivation says it is; only the step
    // is a choice. So for a reasoning item the grid is settled here instead
    // of being left to the model's arithmetic. See `settleClosestGrid`.
    // A position line shows the player no numbers at all and counts whole
    // positions, so its step is never a product choice either: it is settled
    // the same way, from the finest step.
    const settled = betweenAnchors
      ? settleClosestGrid({ min, max, step: 1, correctValue })
      : value.answerBasis === 'reasoning'
        ? settleClosestGrid({ min, max, step: statedStep, correctValue })
        : undefined;
    const step = settled?.step ?? statedStep;
    // A reply that stated no stepsFromMin on a grid that was already right
    // keeps none: there is nothing to correct, and nothing was claimed.
    const stepsFromMin =
      settled &&
      (settled.step !== statedStep || statedStepsFromMin !== undefined)
        ? settled.stepsFromMin
        : statedStepsFromMin;
    const gridRepair =
      settled &&
      (settled.step !== statedStep ||
        (statedStepsFromMin !== undefined &&
          settled.stepsFromMin !== statedStepsFromMin))
        ? {
            statedStep,
            ...(statedStepsFromMin !== undefined ? { statedStepsFromMin } : {}),
          }
        : undefined;
    return {
      factualClaims,
      draft: {
        prompt: { ar: typeof value.prompt === 'string' ? value.prompt : '' },
        answerPayload: {
          mode: 'closest',
          correctValue,
          // No tolerance is authored. The Closest runtime never reads it —
          // grading is nearest-wins — so inventing one would add a field that
          // changes nothing and misleads a reviewer.
        },
        mechanicPayload: {
          closestSlider: betweenAnchors
            ? {
                // No unit and no display format: nothing on this slider is
                // ever shown as a number.
                mode: 'between-anchors',
                min,
                max,
                step,
                leftAnchor,
                rightAnchor,
              }
            : {
                mode: 'numeric-range',
                min,
                max,
                step,
                // A calendar year is a value, not an amount: the policy
                // forbids a unit on one, so it is dropped rather than passed
                // through.
                ...(unit && displayFormat !== 'calendar-year' ? { unit } : {}),
                ...(displayFormat === 'calendar-year' ? { displayFormat } : {}),
                ...(numericReferences ? { leftAnchor, rightAnchor } : {}),
              },
        },
        metadata: {
          notes: text(value.domainDescription)
            ? `Domain: ${text(value.domainDescription)}`
            : undefined,
        },
      },
      // Kept beside the draft, never inside it. `CreateContentItemDto` is
      // validated with `forbidNonWhitelisted`, so an extra key on the draft
      // would fail publication — and these are authoring rationale, not
      // gameplay fields. They let the screen check the grid arithmetic the
      // model claims, and let a reviewer read the reasoning that was supposed
      // to justify the item instead of inferring it from the prompt.
      authoring: {
        concept: text(value.concept),
        // Absent on candidates generated before this field existed; the
        // reviewer sees "unstated" rather than a wrong default.
        ...(value.answerBasis === 'reasoning' ||
        value.answerBasis === 'knowledge-anchored'
          ? { answerBasis: value.answerBasis }
          : {}),
        playerReasoningStrategy: text(value.playerReasoningStrategy),
        domainDescription: text(value.domainDescription),
        ...(stepsFromMin !== undefined ? { stepsFromMin } : {}),
        // What the model stated before the grid was settled, kept so a
        // reviewer can see the slider's step is ours and not the model's.
        ...(gridRepair ? { gridRepair } : {}),
        // An image family under this mechanic: the picture the question is
        // about, so discovery has a subject to search for instead of waiting
        // on a hand upload. Absent on a text slot, which is most of them.
        ...imageIntentFields(value),
      },
    };
  }
  public parse(
    raw: string,
    count: number,
    answerMode: GeneratorAnswerMode = 'multiple_choice',
    options?: {
      requireSlotIdentity?: boolean;
      /**
       * Two mechanics share the `match` answer mode. Absent means الكومبو, the
       * first of them, so a caller that predates القنبلة keeps its behaviour.
       */
      mechanicKey?: string;
      /**
       * Slots the engine draws itself, whose model output is discarded.
       *
       * They are still asked for — the prompt asks for N and the reply must
       * line up with the plan — but holding them to their mechanic's contract
       * fails the whole batch over a candidate nobody will ever see. A
       * القنبلة batch of six died on `BOMB_IMAGE_SUBJECT_REQUIRED` for the
       * one composed slot in it: the model was never told that slot's
       * question is a board the engine draws, so it named no picture, and
       * five good candidates and the money spent on them went with it
       * (owner, 2026-12-01).
       */
      composedOrdinals?: ReadonlySet<number>;
      /** Of those, the slots whose raw model item is kept for the engine. */
      rawOrdinals?: ReadonlySet<number>;
      /**
       * القنبلة: the slots that are text cards (D-140), whose question is one
       * text in `prompt.ar` with no picture. Absent means none, so every Bomb
       * item is held to its picture exactly as before.
       */
      bombTextCardOrdinals?: ReadonlySet<number>;
      /** من أول نغمة: the catalog the batch's songs were picked from. */
      songCatalog?: FirstNoteSongCatalog | null;
      /** من أول نغمة: the model named the songs itself. */
      openSongs?: OpenSongsBatch | null;
      /** من أول نغمة: the fame each slot asks for, for a pinned catalog. */
      firstNoteSlotFames?: readonly (FirstNoteSongFame | null)[];
      /** من أول نغمة: the Scope's closed theme list. */
      themes?: ThemeBatch | null;
      providerDiagnostics?: Record<string, unknown>;
      providerUsage?: {
        promptTokens?: number;
        completionTokens?: number;
        totalTokens?: number;
      };
    },
  ): ParsedCandidate[] {
    let payload: unknown;
    try {
      payload = parseCandidateJsonObject(raw);
    } catch (error) {
      const finishReason =
        typeof options?.providerDiagnostics?.finishReason === 'string'
          ? options.providerDiagnostics.finishReason
          : undefined;
      if (finishReason === 'length') {
        throw new ProviderOutputTokensExhaustedError('generation', {
          finishReason,
          ...(typeof options?.providerDiagnostics?.nativeFinishReason ===
          'string'
            ? {
                nativeFinishReason:
                  options.providerDiagnostics.nativeFinishReason,
              }
            : {}),
          ...(typeof options?.providerUsage?.promptTokens === 'number'
            ? { promptTokens: options.providerUsage.promptTokens }
            : {}),
          ...(typeof options?.providerUsage?.completionTokens === 'number'
            ? { completionTokens: options.providerUsage.completionTokens }
            : {}),
          ...(typeof options?.providerDiagnostics?.reasoningTokens === 'number'
            ? { reasoningTokens: options.providerDiagnostics.reasoningTokens }
            : {}),
        });
      }
      const parseErr = error instanceof Error ? error.message : String(error);
      const tail = raw.length > 200 ? raw.slice(-200) : raw;
      throw new CandidateParseError(
        'CANDIDATE_JSON_INVALID',
        `${parseErr} | len=${raw.length} | finish=${finishReason ?? 'unknown'} | completion=${options?.providerUsage?.completionTokens ?? '?'} | tail=${tail}`,
      );
    }
    const candidates = (payload as { candidates?: unknown })?.candidates;
    if (!Array.isArray(candidates)) {
      throw new CandidateParseError(
        'CANDIDATE_SHAPE_INVALID',
        'missing candidates[]',
      );
    }
    if (!candidates.length) {
      throw new CandidateParseError(
        'CANDIDATE_EMPTY',
        'no candidates returned',
      );
    }
    if (candidates.length < count) {
      throw new CandidateParseError(
        'CANDIDATE_COUNT_INVALID',
        `expected exactly ${count} candidate(s), received ${candidates.length}`,
      );
    }
    // Inspect for explicit slot indexing (slotIndex or slotNumber)
    const readSlot = (item: unknown, idx: number): number | null => {
      const itemObj =
        item && typeof item === 'object'
          ? (item as Record<string, unknown>)
          : {};
      const hasSlotIndex =
        itemObj.slotIndex !== undefined && itemObj.slotIndex !== null;
      const hasSlotNumber =
        itemObj.slotNumber !== undefined && itemObj.slotNumber !== null;
      if (!hasSlotIndex && !hasSlotNumber) {
        if (options?.requireSlotIdentity) {
          throw new CandidateParseError(
            'SLOT_IDENTITY_MISSING',
            `Candidate at index ${idx} is missing required slotIndex for pinned creative plan`,
          );
        }
        return null;
      }
      let parsedSlotIndex: number | null = null;
      if (hasSlotIndex) {
        if (
          typeof itemObj.slotIndex !== 'number' ||
          !Number.isInteger(itemObj.slotIndex)
        ) {
          throw new CandidateParseError(
            'SLOT_INDEX_OUT_OF_BOUNDS',
            `slotIndex must be an integer, received ${itemObj.slotIndex}`,
          );
        }
        parsedSlotIndex = itemObj.slotIndex;
      }
      let parsedSlotNumber: number | null = null;
      if (hasSlotNumber) {
        if (
          typeof itemObj.slotNumber !== 'number' ||
          !Number.isInteger(itemObj.slotNumber)
        ) {
          throw new CandidateParseError(
            'SLOT_INDEX_OUT_OF_BOUNDS',
            `slotNumber must be an integer, received ${itemObj.slotNumber}`,
          );
        }
        parsedSlotNumber = itemObj.slotNumber;
      }
      if (parsedSlotIndex !== null && parsedSlotNumber !== null) {
        const normNumber =
          parsedSlotNumber >= 1 && parsedSlotNumber <= count
            ? parsedSlotNumber - 1
            : parsedSlotNumber;
        if (parsedSlotIndex !== normNumber) {
          throw new CandidateParseError(
            'SLOT_INDEX_CONFLICT',
            `Candidate has conflicting slotIndex (${parsedSlotIndex}) and slotNumber (${parsedSlotNumber})`,
          );
        }
      }
      if (parsedSlotIndex !== null) {
        if (parsedSlotIndex >= 0 && parsedSlotIndex < count) {
          return parsedSlotIndex;
        }
        throw new CandidateParseError(
          'SLOT_INDEX_OUT_OF_BOUNDS',
          `slotIndex ${parsedSlotIndex} is out of bounds for batch size ${count}`,
        );
      }
      if (parsedSlotNumber !== null) {
        if (parsedSlotNumber >= 1 && parsedSlotNumber <= count) {
          return parsedSlotNumber - 1;
        }
        if (parsedSlotNumber >= 0 && parsedSlotNumber < count) {
          return parsedSlotNumber;
        }
        throw new CandidateParseError(
          'SLOT_INDEX_OUT_OF_BOUNDS',
          `slotNumber ${parsedSlotNumber} is out of bounds for batch size ${count}`,
        );
      }
      return null;
    };
    /**
     * A reply longer than asked for (21 for 20) used to fail the whole paid
     * batch: five batches died on it in a day (God of War, Overwatch,
     * Minecraft…). It is repaired instead when it can be: the first
     * candidate for each slot is kept, extras and unreadable slots dropped,
     * and the batch goes on only if every slot 0…count-1 is then filled.
     * Fewer candidates than asked, or a slot nobody answered, still fails.
     */
    let pool: unknown[] = candidates;
    let explicitIndices: Array<number | null>;
    if (candidates.length > count) {
      const read = candidates.map((item, idx) => {
        try {
          return readSlot(item, idx);
        } catch (error) {
          if (error instanceof CandidateParseError) return -1;
          throw error;
        }
      });
      if (read.some((idx) => idx !== null && idx >= 0)) {
        const seen = new Set<number>();
        const keep: number[] = [];
        read.forEach((idx, i) => {
          if (idx === null || idx < 0 || seen.has(idx)) return;
          seen.add(idx);
          keep.push(i);
        });
        if (seen.size !== count) {
          throw new CandidateParseError(
            'CANDIDATE_COUNT_INVALID',
            `expected exactly ${count} candidate(s), received ${candidates.length}, and their slots cover only ${seen.size} of ${count}`,
          );
        }
        pool = keep.map((i) => candidates[i]);
        explicitIndices = keep.map((i) => read[i]);
      } else {
        if (options?.requireSlotIdentity) {
          throw new CandidateParseError(
            'SLOT_IDENTITY_MISSING',
            'Candidates are missing required slotIndex for pinned creative plan',
          );
        }
        pool = candidates.slice(0, count);
        explicitIndices = pool.map(() => null);
      }
      this.logger.warn(
        `CANDIDATE_COUNT_OVERFLOW: asked for ${count}, received ${candidates.length}; kept ${count}, dropped ${candidates.length - count}`,
      );
    } else {
      explicitIndices = candidates.map((item, idx) => readSlot(item, idx));
    }
    let orderedCandidates = pool;
    const hasExplicitIndices = explicitIndices.some((idx) => idx !== null);
    if (hasExplicitIndices) {
      if (explicitIndices.some((idx) => idx === null)) {
        throw new CandidateParseError(
          'SLOT_INDEX_PARTIALLY_SPECIFIED',
          'Candidate response contains mixed explicit and omitted slot indices',
        );
      }
      const uniqueIndices = new Set(explicitIndices as number[]);
      if (uniqueIndices.size !== count) {
        throw new CandidateParseError(
          'DUPLICATE_SLOT_INDEX',
          'Candidate response contains duplicate or incomplete slot indices',
        );
      }
      orderedCandidates = new Array(count);
      for (let i = 0; i < pool.length; i++) {
        orderedCandidates[explicitIndices[i] as number] = pool[i];
      }
    }
    const composedOrdinals = options?.composedOrdinals;
    /**
     * A slot the engine draws: everything here is replaced by the composed
     * item before it is stored, so nothing in it has to be valid.
     */
    const discarded = (item?: unknown, ordinal?: number): ParsedCandidate => ({
      factualClaims: [],
      draft: {},
      ...(ordinal !== undefined && options?.rawOrdinals?.has(ordinal)
        ? { raw: item }
        : {}),
    });

    if (answerMode === 'closest') {
      return orderedCandidates.map((item, ordinal) =>
        composedOrdinals?.has(ordinal)
          ? discarded(item, ordinal)
          : this.parseClosest(item),
      );
    }
    if (answerMode === 'match') {
      const pickedSongIds = new Set<string>();
      const parseOne =
        options?.mechanicKey === BOMB_SLUG
          ? (item: unknown, ordinal: number) =>
              this.parseBomb(
                item,
                options?.bombTextCardOrdinals?.has(ordinal) ?? false,
              )
          : options?.mechanicKey === QASSA_ATHAR_SLUG
            ? (item: unknown) => this.parseQassaAthar(item)
          : options?.mechanicKey === FIRST_NOTE_SLUG
            ? (item: unknown) =>
                options?.themes
                  ? this.parseFirstNoteTheme(
                      item,
                      options.themes,
                      pickedSongIds,
                    )
                  : options?.songCatalog?.songs.length
                  ? this.parseFirstNoteFromCatalog(
                      item,
                      options.songCatalog,
                      pickedSongIds,
                    )
                  : options?.openSongs
                    ? this.parseFirstNoteOpen(
                        item,
                        options.openSongs,
                        pickedSongIds,
                      )
                    : this.parseFirstNote(item)
            : (item: unknown) => this.parseCombo(item);
      const pinnedCatalog = options?.songCatalog?.songs.some(
        (song) => song.pinned,
      )
        ? options.songCatalog
        : null;
      if (
        options?.mechanicKey === FIRST_NOTE_SLUG &&
        !options.themes &&
        pinnedCatalog
      ) {
        const isComposed = (ordinal: number) =>
          composedOrdinals?.has(ordinal) ?? false;
        const results = orderedCandidates.map(
          (item, ordinal): ParsedCandidate | CandidateParseError => {
            if (isComposed(ordinal)) return discarded(item, ordinal);
            try {
              return parseOne(item, ordinal);
            } catch (error) {
              if (error instanceof CandidateParseError) return error;
              throw error;
            }
          },
        );
        return this.pinsFirst(
          results,
          pinnedCatalog.songs.filter((song) => song.pinned),
          options.firstNoteSlotFames,
          isComposed,
        ).map((result) => {
          if (result instanceof CandidateParseError) throw result;
          return result;
        });
      }
      if (
        options?.mechanicKey === FIRST_NOTE_SLUG &&
        options.openSongs &&
        !options.songCatalog?.songs.length
      ) {
        return this.withOpenSpares(
          orderedCandidates,
          (payload as { spares?: unknown }).spares,
          options.openSongs,
          pickedSongIds,
          (ordinal) => composedOrdinals?.has(ordinal) ?? false,
          discarded,
        );
      }
      return orderedCandidates.map((item, ordinal) =>
        composedOrdinals?.has(ordinal)
          ? discarded(item, ordinal)
          : parseOne(item, ordinal),
      );
    }
    if (answerMode === 'odd_piece') {
      return orderedCandidates.map((item, ordinal) =>
        composedOrdinals?.has(ordinal)
          ? discarded(item, ordinal)
          : this.parseOddPiece(item),
      );
    }
    // توب ٥ has no authored shape: every family of it is composed from a
    // ranked table, so a batch of it never reaches the model and never
    // reaches here. Reaching here means a top-5 slot was planned for a family
    // the engine does not compose — and the fall-through below would read it
    // as multiple choice and quietly produce a card of the wrong mechanic.
    if (options?.mechanicKey === MARHALA_SLUG) {
      return orderedCandidates.map((item, ordinal) =>
        composedOrdinals?.has(ordinal)
          ? discarded(item, ordinal)
          : this.parseMarhala(item),
      );
    }
    if (answerMode === 'top_5') {
      throw new CandidateParseError(
        'MECHANIC_NOT_AUTHORED_BY_MODEL',
        'توب ٥ is composed from a ranked table, never written by the model; a slot reached the parser, so its family is not one the engine composes',
      );
    }
    if (answerMode === 'la_tahriqha') {
      throw new CandidateParseError(
        'MECHANIC_NOT_AUTHORED_BY_MODEL',
        'لا تحرقها is composed from an approved dish record, never written by the model; a slot reached the parser, so its family is not one the engine composes',
      );
    }
    if (answerMode === 'travel_call') {
      return orderedCandidates.map((item, ordinal) => {
        if (composedOrdinals?.has(ordinal)) return discarded(item, ordinal);
        throw new CandidateParseError(
          'MECHANIC_NOT_AUTHORED_BY_MODEL',
          'رسالة من المسافر takes its place from the Scope list; a slot reached the parser with no place drawn for it',
        );
      });
    }
    return orderedCandidates.map((item, ordinal) => {
      if (composedOrdinals?.has(ordinal)) return discarded(item, ordinal);
      const value = item as AuthoredImageFields & {
        concept?: unknown;
        prompt?: unknown;
        options?: { id?: unknown; label?: unknown }[];
        correctOptionId?: unknown;
        distractorRationale?: { optionId?: unknown; why?: unknown }[];
        estimatedConfidence?: { band?: unknown; why?: unknown };
        factualClaims?: unknown;
      };
      // Shaped as CreateContentItemDto. scopeId and compatibleChallengeTypeIds
      // are filled by the publisher in Phase 1d, never by the model.
      const factualClaims = Array.isArray(value.factualClaims)
        ? value.factualClaims.filter(
            (claim): claim is string =>
              typeof claim === 'string' && Boolean(claim.trim()),
          )
        : [];
      if (!factualClaims.length) {
        throw new CandidateParseError(
          'CANDIDATE_FACTUAL_CLAIMS_REQUIRED',
          'every candidate must state its answer-critical claim',
        );
      }
      return {
        factualClaims,
        draft: {
          prompt: { ar: typeof value.prompt === 'string' ? value.prompt : '' },
          answerPayload: {
            mode: 'multiple_choice',
            options: (value.options ?? []).map((option) => ({
              id: String(option?.id ?? ''),
              label: { ar: String(option?.label ?? '') },
            })),
            correctOptionId: String(value.correctOptionId ?? ''),
          },
          metadata: {
            notes: factualClaims.length
              ? 'Engine factual claims are stored in the candidate evaluation record.'
              : undefined,
          },
        },
        // Authoring rationale, beside the draft and never inside it. The draft
        // becomes a `CreateContentItemDto`, validated with
        // `forbidNonWhitelisted`, so an extra key there would fail publication
        // — and this is review context, not gameplay. Nothing here is copied
        // into a ContentItem, so nothing here can reach a player's phone.
        //
        // Absent fields stay absent rather than defaulting: a candidate
        // generated before these existed must read as "not stated", not as a
        // fabricated value.
        authoring: {
          ...(text(value.concept) ? { concept: text(value.concept) } : {}),
          ...(Array.isArray(value.distractorRationale)
            ? {
                distractorRationale: normalizeRyoDistractorRationale(
                  value.distractorRationale,
                  (value.options ?? []).map((option) => String(option?.id ?? '')),
                  String(value.correctOptionId ?? ''),
                ),
              }
            : {}),
          ...(value.estimatedConfidence &&
          typeof value.estimatedConfidence === 'object'
            ? {
                estimatedConfidence: {
                  band: String(value.estimatedConfidence.band ?? '').trim(),
                  why: text(value.estimatedConfidence.why) ?? '',
                },
              }
            : {}),
          // An image family under this mechanic: the picture the question is
          // about, so discovery has a subject to search for instead of waiting
          // on a hand upload. Absent on a text slot, which is most of them.
          ...imageIntentFields(value),
        },
      };
    });
  }
}
/**
 * المرحلة's four options as the engine stores them (D-123).
 *
 * The ids are the engine's, never the model's: whatever the model called its
 * options, they are laid out again as a, b, c, d by a shuffle seeded from the
 * item itself, so a model that always writes the answer first does not put
 * it under «a» on every phone, and the same reply always lands the same way.
 * The correct id and the distractor rationale follow their options.
 *
 * Nothing is refused here. Too few or too many options, a duplicate label or
 * a correct id that names no option is left for the screen to block on that
 * one item — refusing at parse would throw away the rest of a paid batch.
 */
export function settleMarhalaOptions(value: {
  prompt?: unknown;
  options?: unknown;
  correctOptionId?: unknown;
  distractorRationale?: unknown;
}): {
  options: Array<{ id: string; label: string }>;
  correctOptionId: string;
  distractorRationale: Array<{ optionId: string; why: string }>;
} {
  const written = (Array.isArray(value.options) ? value.options : []).map(
    (option) => ({
      id: String((option as { id?: unknown })?.id ?? '').trim(),
      label: String((option as { label?: unknown })?.label ?? '').trim(),
    }),
  );
  const correctWritten = String(value.correctOptionId ?? '').trim();
  const writtenIds = written.map((option) => option.id);
  // A correct id that names no option, or names two, cannot be carried over.
  const correctIndex =
    correctWritten &&
    writtenIds.filter((id) => id === correctWritten).length === 1
      ? writtenIds.indexOf(correctWritten)
      : -1;
  const seed = [
    typeof value.prompt === 'string' ? value.prompt : '',
    ...written.map((option) => option.label),
  ].join('\u241f');
  const order = written
    .map((_, index) => ({
      index,
      key: createHash('sha256').update(`${seed}:${index}`).digest('hex'),
    }))
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((entry) => entry.index);
  const idFor = (position: number) =>
    MARHALA_OPTION_IDS[position] ?? String.fromCharCode(97 + position);
  const newIdOf = new Map<number, string>();
  order.forEach((writtenIndex, position) =>
    newIdOf.set(writtenIndex, idFor(position)),
  );
  const options = order.map((writtenIndex) => ({
    id: newIdOf.get(writtenIndex)!,
    label: written[writtenIndex].label,
  }));
  const correctOptionId =
    correctIndex >= 0 ? newIdOf.get(correctIndex)! : '';
  const distractorRationale = (
    Array.isArray(value.distractorRationale) ? value.distractorRationale : []
  )
    .map((entry) => {
      const writtenId = String(
        (entry as { optionId?: unknown })?.optionId ?? '',
      ).trim();
      const why = text((entry as { why?: unknown })?.why) ?? '';
      const index =
        writtenIds.filter((id) => id === writtenId).length === 1
          ? writtenIds.indexOf(writtenId)
          : -1;
      return {
        // An entry naming no option keeps what it said, so the screen can
        // report it rather than have it vanish.
        optionId: index >= 0 ? newIdOf.get(index)! : writtenId,
        why,
      };
    })
    .filter((entry) => entry.optionId || entry.why);
  return { options, correctOptionId, distractorRationale };
}
export class CandidateParseError extends Error {
  constructor(
    readonly code: string,
    detail: string,
  ) {
    super(`${code}: ${detail}`);
  }
}

/**
 * Keeps only the assigned `familyKey` entries inside the ` ```akwaan-families `
 * JSON block when rendering a Scope's KNOWLEDGE.md into a generation prompt.
 *
 * All prose sections (Identity, Ambiguity Traps, Terminology, Compatibility
 * Matrix) and the assigned families' full descriptions/variants stay intact,
 * while paused and unassigned families are omitted to cut input token bloat
 * and prevent reasoning-token exhaustion (staging job `6b15581b`).
 */
export function filterKnowledgeToAssignedFamilies(
  knowledge: string,
  assignedFamilyKeys: ReadonlySet<string>,
): string {
  if (!knowledge || assignedFamilyKeys.size === 0) return knowledge;
  return knowledge.replace(
    /```akwaan-families\s*\n([\s\S]*?)\n```/g,
    (fullMatch, rawJson: string) => {
      try {
        const parsed = JSON.parse(rawJson) as Record<string, unknown>;
        if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.families)) {
          return fullMatch;
        }
        const filtered = parsed.families.filter(
          (family) =>
            family &&
            typeof family === 'object' &&
            typeof (family as { familyKey?: unknown }).familyKey === 'string' &&
            assignedFamilyKeys.has(
              (family as { familyKey: string }).familyKey,
            ),
        );
        if (filtered.length === 0) return fullMatch;
        return [
          '```akwaan-families',
          JSON.stringify({ ...parsed, families: filtered }, null, 2),
          '```',
        ].join('\n');
      } catch {
        return fullMatch;
      }
    },
  );
}

/**
 * Normalizes RYO `distractorRationale` entries.
 *
 * Some models include a redundant entry for `correctOptionId` (e.g.
 * `"a": "الإجابة الصحيحة"`) alongside all 3 real distractor rationales (staging
 * job `6b155635`, where 9/20 items were rejected solely for naming `"a"`).
 * When EVERY incorrect option already has a rationale AND `correctOptionId` is
 * only present as an extra entry, strip the redundant `correctOptionId` entry.
 * If any incorrect option is missing, leave the entries untouched so the
 * deterministic screener still blocks broken rationales.
 */
export function normalizeRyoDistractorRationale(
  raw: unknown[],
  optionIds: readonly string[],
  correctOptionId: string,
): Array<{ optionId: string; why: string }> {
  const entries = raw
    .map((entry) => ({
      optionId: String(
        (entry as { optionId?: unknown })?.optionId ?? '',
      ).trim(),
      why: text((entry as { why?: unknown })?.why) ?? '',
    }))
    .filter((entry) => entry.optionId || entry.why);
  const correct = correctOptionId.trim();
  const wrongIds = optionIds
    .map((id) => id.trim())
    .filter((id) => Boolean(id) && id !== correct);
  if (!correct || wrongIds.length === 0) return entries;
  const presentIds = new Set(entries.map((entry) => entry.optionId));
  const hasRedundantCorrect =
    presentIds.has(correct) &&
    entries.length === wrongIds.length + 1 &&
    wrongIds.every((id) => presentIds.has(id));
  return hasRedundantCorrect
    ? entries.filter((entry) => entry.optionId !== correct)
    : entries;
}

/**
 * Parses a candidate JSON payload, tolerating harmless markdown code fences or
 * leading/trailing prose around a single balanced top-level `{ ... }` object
 * while never fabricating or guessing truncated JSON.
 */
export function parseCandidateJsonObject(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch (directError) {
    const trimmed = raw.trim();
    const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
    if (fenced) {
      try {
        return JSON.parse(fenced[1]);
      } catch {
        // Fall through to balanced-object extraction.
      }
    }
    const start = trimmed.indexOf('{');
    if (start >= 0) {
      let depth = 0;
      let inString = false;
      let escaped = false;
      for (let i = start; i < trimmed.length; i += 1) {
        const ch = trimmed[i];
        if (inString) {
          if (escaped) {
            escaped = false;
          } else if (ch === '\\') {
            escaped = true;
          } else if (ch === '"') {
            inString = false;
          }
        } else if (ch === '"') {
          inString = true;
        } else if (ch === '{') {
          depth += 1;
        } else if (ch === '}') {
          depth -= 1;
          if (depth === 0) {
            return JSON.parse(trimmed.slice(start, i + 1));
          }
        }
      }
    }
    throw directError;
  }
}
