/**
 * Canonical Family Domain Types for Content Engine V2.
 *
 * Content families represent the approved interaction shapes, cognitive tasks,
 * and mechanic-fit classifications defined within Scope profiles (e.g., Puzzles
 * Canonical Family Library V1).
 */

import type { FamilyAnswerEntry } from './catalog-answers';
import type { FactRecipe } from './fact-recipe';
import type { FamilyBankEntry } from './family-bank';

export const MECHANIC_FIT_RATINGS = [
  'EXCELLENT',
  'GOOD',
  'LIMITED',
  'DO_NOT_FORCE',
] as const;
export type MechanicFitRating = (typeof MECHANIC_FIT_RATINGS)[number];

export interface CanonicalFamily {
  /** Stable kebab-case identifier (e.g., 'anagram-rearrange'). */
  familyKey: string;
  /** Player-facing or authoring Arabic name. */
  name: string;
  /** Summary of the interaction shape or concept. */
  description: string;
  /** Primary cognitive solve expected of the player. */
  playerSolve?: string;
  /** The Scope that owns this family (e.g. 'wordplay-letters'). */
  scopeKey: string;
  /** The World that owns this family (e.g. 'puzzles'). */
  worldKey: string;
  /** Linguistic/cognitive modality (e.g. 'morphology-lexical', 'letter-permutation', 'orthography-dots'). */
  modality?: string;
  /** Required gameplay evidence. Separate from the cognitive modality above. */
  evidenceType?: FamilyEvidenceType;
  /** How an image is supplied; absent preserves the existing photo search. */
  imageAcquisition?: FamilyImageAcquisition;
  /** Fixed number of authentic source pictures flattened into one reviewed gameplay image. */
  imagePartCount?: number;
  /**
   * The family's picture is a recipe the engine draws from a Scope dataset
   * (recipe compositor); a template's own `recipeImage` wins over it.
   */
  recipeImage?: FamilyRecipeImage;
  /**
   * How this picture family shows its subject (`close-up`, `full-photo`), for
   * a Scope whose owner ruled that two presentations of one subject are two
   * questions (animals/wild, owner 2026-12-11).
   *
   * The engine stamps it on every match-mode item it writes for the family
   * (`mechanicPayload.subjectPresentation`). Two items of the same Scope that
   * carry different presentations are not a repeat of each other, and a bomb
   * never plays two items with the same answer when either carries one.
   * Absent everywhere else, so no other Scope changes.
   */
  subjectPresentation?: string;
  /**
   * A picture family's answers with every accepted name, as the catalog
   * lists them (`catalog-answers.ts`). Given, the engine writes the
   * catalog's names over the model's and sets the difficulty from the
   * catalog's very-easy list. Absent everywhere else.
   */
  answers?: FamilyAnswerEntry[];
  /**
   * The challenges `answers` holds in. Absent, all of them. The anime
   * `character-frame` asks only for its stars in القنبلة, where a forgotten
   * name loses the turn, and for anyone in الكومبو, which completes the name.
   */
  answersFor?: string[];
  /**
   * The family's fixed items (`family-bank.ts`). Given, the engine draws one
   * entry per slot and writes the question, options or number it fixes.
   * Absent everywhere else.
   */
  bank?: FamilyBankEntry[];
  /**
   * How the engine finds the family's facts itself (`fact-recipe.ts`). Read
   * only while the fact store is on. Absent, nothing changes.
   */
  factRecipe?: FactRecipe;
  /**
   * Set by `withFactBanks`, never by the catalog: the bank is the store's
   * unasked and asked facts, so its size is the family's room and no fixed
   * number of questions closes it.
   */
  storeFed?: true;
  /**
   * The family's pictures must be real photographs: the vision check asks
   * whether a found picture is one, and refuses an AI-generated picture, an
   * illustration or a render (animals/wild round 2: a generated giraffe
   * passed). Absent, nobody is asked, as before.
   */
  photographOnly?: boolean;
  /**
   * The family's pictures are of something real that has one true look: a
   * logo, an app icon, a product, a device, an airline's tail («كشكول», owner
   * rule 2026-12-27). The vision check refuses a generated picture and a
   * redrawn or look-alike one, nothing is attached unless it was looked at,
   * and the text eraser may take out a written name and nothing else.
   * Never together with `photographOnly`, whose questions are about a live
   * animal.
   */
  realPicture?: boolean;
  /** Default Closest interaction; a template can override it. */
  closestSliderMode?: ClosestSliderMode;
  /** Generation scalability tier (e.g. 'HIGH', 'MEDIUM', 'SPECIALIZED'). */
  scalability?: string;
  /** Canonical ratings per mechanic key. */
  mechanicFit?: Record<string, MechanicFitRating>;
  /**
   * D-114 — what this family's angle is in each mechanic it is drawn for.
   * A family drawn for more than one mechanic must carry an entry per
   * mechanic: the angles must differ in the solve, not in the wording.
   * Absent means the family belongs to a single challenge.
   */
  mechanicAngles?: Record<string, string>;
  /** Supported runtime answer modes (e.g. ['multiple_choice']). */
  answerModes?: string[];
  /**
   * Whether the engine may draw this family for a new batch. Absent means
   * `active`.
   *
   * `paused` is a product decision, not a judgement of fit: the family stays in
   * the library with its ratings intact and is simply not generated until
   * somebody switches it back. That is what makes narrowing a Scope to the
   * families the owner currently wants reversible — rewriting a rating to
   * `DO_NOT_FORCE` would say something untrue about the family and lose the
   * rating that was approved.
   */
  status?: FamilyGenerationStatus;
  /** Why a family is paused, in a sentence. Shown in planner diagnostics. */
  pausedReason?: string;
  /**
   * Mechanics this family is not generated for although its fit rating would
   * allow it — the same reversible switch as `status`, for one mechanic.
   */
  pausedFor?: string[];
  /**
   * Templates («قوالب») inside the family: different scenarios that share its
   * solve. A family with one example is authored as that example with the
   * numbers changed; naming several is what makes its items differ in kind.
   * The planner assigns one per slot and rotates away from the ones the
   * previous batch used.
   */
  variants?: FamilyVariant[];
  /**
   * How many approved items this family may hold before the planner stops
   * drawing it. Absent means the default: a fixed number per variant, or a
   * small flat number for a family with none.
   */
  capacity?: number;
  /** Canonical repo-relative path of the profile where this family was declared. */
  source: string;
}

/**
 * A template whose picture is a recipe the engine draws (recipe compositor):
 * the Scope's dataset (repo-relative, under `content-sources/`) and the spot
 * the player names. The dataset says which game and which layout.
 */
export interface FamilyRecipeImage {
  dataset: string;
  hidden: 'input' | 'result';
}

const RECIPE_DATASET_PATH = /^content-sources\/[a-z0-9][a-z0-9/-]*\.json$/;

/** A `recipeImage` as the catalogue may write it, or null when it is not one. */
export function parseRecipeImage(raw: unknown): FamilyRecipeImage | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const { dataset, hidden, ...rest } = raw as Record<string, unknown>;
  if (Object.keys(rest).length) return null;
  if (typeof dataset !== 'string' || !RECIPE_DATASET_PATH.test(dataset))
    return null;
  if (dataset.includes('..')) return null;
  if (hidden !== 'input' && hidden !== 'result') return null;
  return { dataset, hidden };
}

export interface FamilyVariant {
  /** Stable kebab-case identifier, unique inside its family. */
  key: string;
  /** Short Arabic name a reviewer recognises. */
  name: string;
  /** What this template is, in a sentence the generator can act on. */
  brief: string;
  /**
   * The question, written out, when this template's wording is not the
   * generator's to choose.
   *
   * Some templates have exactly one legal question — a photograph of a player
   * can be asked for his name or his country and nothing else — and a
   * generator asked to invent the wording there will sooner or later write the
   * one question the screen rejects, and the item is lost. A template that
   * carries its prompt hands the generator the sentence and leaves it only the
   * subject to choose, so the rejected question has nowhere to be written.
   */
  prompt?: string;
  /** Overrides the family's evidence for this particular template. */
  evidenceType?: FamilyEvidenceType;
  /** Overrides the family's image acquisition for this template. */
  imageAcquisition?: FamilyImageAcquisition;
  /** Overrides the family's fixed source-picture count. */
  imagePartCount?: number;
  /**
   * The picture is a recipe drawn by the engine from a Scope dataset, not a
   * found photo. Only on an image template.
   */
  recipeImage?: FamilyRecipeImage;
  /** Closest presentation requested by this template; independent of evidence. */
  closestSliderMode?: ClosestSliderMode;
  /**
   * The most of its family's slots this template may take, as a fraction
   * (0 < share < 1). Absent means an equal turn in the rotation. A template
   * with a share is drawn for a slot only with that probability, so 0.01
   * keeps it to about one slot in a hundred (owner 2026-12-10: classics in a
   * country Music Scope).
   */
  share?: number;
  /**
   * The most of a batch this template may fill, as a fraction of the batch
   * (0 < batchShare <= 1): at most max(1, floor(count × batchShare)) slots,
   * so 1/3 is one slot in a batch of three. A template with a batchShare is
   * also drawn only after the family's templates without one have had their
   * turn in the batch. Animals/wild round 3: two very-easy standing photos in
   * a bomb of three, and «مين أقرب» kept to gestation with one speed at most.
   * Absent: the template rotates as before.
   */
  batchShare?: number;
  /**
   * `detail`: this template's picture is one part of the subject filling the
   * frame (a coat pattern, a horn), so a picture showing the whole head or
   * face is refused even when it is "part" of the subject (animals/wild
   * round 2: a zebra head portrait passed as "neck stripes"). Absent, the
   * framing is checked only against what the alt text claims, as before.
   */
  pictureFraming?: 'detail';
  /** A blocked template need not pause the other templates of its family. */
  status?: FamilyGenerationStatus;
  pausedReason?: string;
  pausedFor?: string[];
  /**
   * Approved items this template can carry before it repeats itself, where
   * the family's own `capacity` is not set; absent: the planner's default
   * per template. A second home that is a bank (God of War `hidden-boss` ›
   * `which-game`) says how many entries it has without capping the family's
   * other home.
   */
  capacity?: number;
}

export const FAMILY_EVIDENCE_TYPES = ['none', 'image', 'audio'] as const;
export type FamilyEvidenceType = (typeof FAMILY_EVIDENCE_TYPES)[number];

export const FAMILY_IMAGE_ACQUISITIONS = ['retrieve', 'upload'] as const;
export type FamilyImageAcquisition = (typeof FAMILY_IMAGE_ACQUISITIONS)[number];

export const CLOSEST_SLIDER_MODES = [
  'numeric-range',
  'between-anchors',
  'numeric-references',
  'colour-hue',
  'voice-mimic',
] as const;
export type ClosestSliderMode = (typeof CLOSEST_SLIDER_MODES)[number];

export function isVariantPausedFor(
  variant: Pick<FamilyVariant, 'status' | 'pausedFor'>,
  mechanicKey: string,
): boolean {
  return (
    variant.status === 'paused' ||
    (variant.pausedFor ?? []).includes(mechanicKey)
  );
}

export const FAMILY_GENERATION_STATUSES = ['active', 'paused'] as const;
export type FamilyGenerationStatus =
  (typeof FAMILY_GENERATION_STATUSES)[number];

/** Whether the engine may draw `family` for `mechanicKey` right now. */
export function isFamilyPausedFor(
  family: Pick<CanonicalFamily, 'status' | 'pausedFor'>,
  mechanicKey: string,
): boolean {
  return (
    family.status === 'paused' || (family.pausedFor ?? []).includes(mechanicKey)
  );
}

export type PictureSubjectRealm = 'in-game' | 'in-anime';

/**
 * Where the engine fetches this Scope's audio clips. `song-preview`: the clip
 * is part of a real song, found as the song's official store preview, heard to
 * find the part the question names, and cut to it (the Music World).
 * `game-youtube`: a game sound (a boss theme, an announcer line, a character's
 * line). The Scope's Fandom wiki is tried first, as before; when it attaches
 * nothing, YouTube results for the clip's cue are offered on the candidate and
 * the reviewer picks one with a start second, which the local fetch service
 * brings (owner, 2026-12-12). Absent, clips come from the Scope's Fandom wiki
 * or a reviewer, as before.
 */
export type CatalogAudioSource = 'song-preview' | 'game-youtube';
export const CATALOG_AUDIO_SOURCES: readonly CatalogAudioSource[] = [
  'song-preview',
  'game-youtube',
];

/**
 * What a picture the engine finds for this Scope must show. A Scope about a
 * game sets `realm: "in-game"`, and a Scope about an anime sets
 * `realm: "in-anime"`: the subject is a character, place, weapon, or item as
 * it appears inside that work — never a real-world photograph, cosplayer, or
 * stat chart. Absent, a found picture is a real photograph, as it always was.
 */
export interface CatalogPictureSubject {
  realm: PictureSubjectRealm;
  /** The game or anime, as players know it: "Grand Theft Auto", "Naruto". */
  title: string;
  titleAr?: string;
  /** Optional Fandom wiki subdomain for anime/work screenshots, e.g. "naruto". */
  fandomWiki?: string;
  /** One well-formed `imageSubject` for this Scope. */
  example?: string;
  /** The real-world counterpart that must not be asked for instead. */
  realWorldExample?: string;
  /**
   * Kinds of subject this game never shows in a usable picture: every look
   * at one prints its name, or the only clean look is a thumbnail too small
   * to show. The generator is told not to choose one, and the screen refuses
   * a picture slot that did (staging job 6b12f977a5c86bd1e5052ac3: 8 of 20
   * Call of Duty items were perks, and none got a picture).
   */
  unpicturable?: CatalogUnpicturableKind[];
}

export interface CatalogUnpicturableKind {
  /** What the thing is in the game, as the generator writes it: "perk". */
  kind: string;
  /**
   * Words that name the kind in a subject or a question, any language:
   * "perk", "Perk-a-Cola", "بيرك". Matched as whole words, case-blind.
   */
  terms: string[];
  /** Why no picture of one works, said to the generator. */
  reason: string;
  /** What the Scope's picture slots choose instead. */
  instead?: string;
}

export interface CanonicalFamilyCatalog {
  version: 1;
  worldKey: string;
  scopeKey: string;
  families: CanonicalFamily[];
  /** Read from the block's `pictureSubject`; outside the families digest. */
  pictureSubject?: CatalogPictureSubject;
  /** Read from the block's `audioSource`; outside the families digest. */
  audioSource?: CatalogAudioSource;
  /** SHA-256 digest over the canonical normalized representation of families. */
  digest: string;
  /** Canonical repo-relative sources that contributed structured family blocks. */
  structuredSources: string[];
}

export interface ExtractedTableFamily {
  index: number;
  familyKey: string;
  name: string;
  media?: string;
  answerModes?: string[];
  mechanicFit?: Record<string, MechanicFitRating>;
  source: string;
}

export type ParityDriftType =
  | 'MISSING_IN_CATALOG'
  | 'EXTRA_IN_CATALOG'
  | 'RENAMED_IDENTIFIER'
  | 'MECHANIC_FIT_MISMATCH'
  | 'ANSWER_MODES_MISMATCH'
  | 'SOURCE_TABLE_MISMATCH';

export interface FamilyParityDrift {
  type: ParityDriftType;
  familyKey: string;
  detail: string;
  source?: string;
  expected?: unknown;
  actual?: unknown;
}

export interface FamilyParityReport {
  valid: boolean;
  driftCount: number;
  drifts: FamilyParityDrift[];
  tablesFound: number;
  authoritativeFamilyCount: number;
  catalogFamilyCount: number;
  verifiedFields: string[];
  limitations: string[];
}

export class FamilyResolutionError extends Error {
  constructor(
    readonly code: string,
    readonly source: string,
    detail: string,
  ) {
    super(`Family resolution error [${code}] in ${source}: ${detail}`);
  }
}
