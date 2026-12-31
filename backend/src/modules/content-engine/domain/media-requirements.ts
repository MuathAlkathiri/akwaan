import { createHash } from 'crypto';
import {
  ClosestSliderMode,
  FamilyEvidenceType,
  FamilyImageAcquisition,
} from './canonical-family.types';
import {
  BOMB_SLUG,
  EKSHIFNI_SLUG,
  FIRST_NOTE_SLUG,
  MARHALA_SLUG,
  MOVING_XO_SLUG,
  ODD_PIECE_SLUG,
  FORWARD_PUZZLE_SCOPE_SLUGS,
  TRAVEL_CALL_SLUG,
  VISUAL_PUZZLE_SCOPE_SLUGS,
} from '../../world-content/domain/world-content.constants';
import { isRevealSoundFamily } from './reveal-sound';
import { isBankSongFamily, isSongSoundFamily } from './song-sound';

/**
 * Canonical media requirements for Content Engine candidates (roadmap §30.22).
 *
 * This registry — never a candidate's own `mediaPlan` — decides which media
 * slots a candidate must satisfy. A candidate that simply omits a required slot
 * is therefore blocked, not exempted.
 *
 * Only fixed-cardinality slots whose draft location is unambiguous are listed.
 * Mechanics whose media is a variable-length list (القطها clues, ركّبها
 * segments, Marhala) are deliberately absent until they get an indexed slot
 * contract; listing them here with a guessed path would gate approval on a
 * check that cannot be right.
 *
 * القنبلة is listed although a Bomb *challenge* is a run of 10–15 pictures,
 * because each of those is its own ContentItem with exactly one image in
 * `media` (`bomb-content.policy.ts`). The engine authors items, not runs, so
 * the slot it governs is a single, fixed one.
 *
 * القنبلة is also the one mechanic here the engine can generate
 * (`MECHANIC_ANSWER_MODES`). `media-requirements.spec.ts` pins exactly that
 * set, so making another governed mechanic generatable — or governing one that
 * already is — stays a deliberate, reviewed decision rather than a silent
 * retroactive gate on existing candidates.
 */
export const MEDIA_CONTRACT_VERSION = 'media-contract-v1' as const;

export type MediaPurpose = 'gameplay' | 'decorative';
export type MediaSlotMediaType = 'image' | 'audio';
export type MediaAcquisition = 'retrieve' | 'generate' | 'edit' | 'upload';

/**
 * Audio-intent authoring is enabled for Marhala (D-130), Closest voice-mimic
 * (D-129) and القنبلة's three-second clips (owner, 2026-12-27; the generator
 * writes only `BOMB_CLIP_FAMILIES`, and the screen refuses any other), and for
 * the Music World's own sound families (owner, 2026-12-29).
 */
export function canAuthorFamilyEvidence(
  evidenceType: FamilyEvidenceType | undefined,
  mechanicKey?: string,
  closestSliderMode?: ClosestSliderMode,
  familyKey?: string,
): boolean {
  return (
    evidenceType !== 'audio' ||
    isSongSoundFamily(mechanicKey, familyKey) ||
    isBankSongFamily(mechanicKey, familyKey) ||
    isRevealSoundFamily(mechanicKey, familyKey) ||
    mechanicKey === MARHALA_SLUG ||
    mechanicKey === BOMB_SLUG ||
    (mechanicKey === 'closest' && closestSliderMode === 'voice-mimic')
  );
}

export interface MediaSlotRequirement {
  /** Stable identity within one mechanic/scope contract. */
  slotKey: string;
  purpose: MediaPurpose;
  required: boolean;
  mediaType: MediaSlotMediaType;
  /**
   * Dot path to the `ContentItemMedia` inside the candidate draft that this
   * slot's approved asset must appear in.
   */
  targetPath: string;
  /** How the asset may be obtained. Ordered by preference. */
  acquisition: MediaAcquisition[];
  /**
   * Gameplay media keeps its native aspect ratio (§30.22 inv. 3). 16:9 belongs
   * to the World Question Fallback (Track A), never to a candidate slot.
   */
  aspectPolicy: 'native';
  /** Another slot this one is derived from, e.g. an edited image's original. */
  derivedFromSlot?: string;
  /**
   * Set when an Admin upload cannot yet produce a valid draft for this slot,
   * so the review UI shows the limitation instead of a control that fails.
   */
  uploadUnsupportedReason?:
    'AUDIO_UPLOAD_NOT_SUPPORTED' | 'ODD_PIECE_V2_IMAGE_FIELDS_NOT_SUPPORTED';
}

export interface MediaRequirementEntry {
  mechanicKey: string;
  /** Absent means every Scope of the mechanic. */
  scopeKeys?: readonly string[];
  /** Scopes the entry does not govern: another entry speaks for them. */
  exceptScopeKeys?: readonly string[];
  slots: readonly MediaSlotRequirement[];
}

/** من أول نغمة's one media slot: the song clip. */
export const FIRST_NOTE_AUDIO_SLOT = 'song-audio';

/** رسالة من المسافر's one media slot. */
export const TRAVEL_CALL_IMAGE_SLOT = 'place-photo';

/** القنبلة's one media slot. */
export const BOMB_IMAGE_SLOT = 'item-image';

export const MEDIA_REQUIREMENTS: readonly MediaRequirementEntry[] = [
  {
    // القنبلة: every item is one picture round. Required for every World and
    // every archetype, name completion included (Product decision 2026-11-22,
    // roadmap §23.4) — a text-only Bomb item is not authored.
    mechanicKey: BOMB_SLUG,
    exceptScopeKeys: FORWARD_PUZZLE_SCOPE_SLUGS,
    slots: [
      {
        slotKey: BOMB_IMAGE_SLOT,
        purpose: 'gameplay',
        required: true,
        mediaType: 'image',
        targetPath: 'media',
        // A real photograph, found or supplied. Never generated: the subject
        // is a real person, club or place, and a drawn likeness is not one.
        acquisition: ['retrieve', 'upload'],
        aspectPolicy: 'native',
      },
    ],
  },
  {
    // القنبلة in عالم الألغاز (owner decision 2026-11-27): the picture is a
    // puzzle the engine draws — a shadow, a cut-up drawing, dice — so it is
    // generated, never searched for.
    mechanicKey: BOMB_SLUG,
    scopeKeys: FORWARD_PUZZLE_SCOPE_SLUGS,
    slots: [
      {
        slotKey: BOMB_IMAGE_SLOT,
        purpose: 'gameplay',
        required: true,
        mediaType: 'image',
        targetPath: 'media',
        acquisition: ['upload', 'generate'],
        aspectPolicy: 'native',
      },
    ],
  },
  {
    // اكشفني: one canonical celebrity image under six reveal regions.
    mechanicKey: EKSHIFNI_SLUG,
    slots: [
      {
        slotKey: 'subject-image',
        purpose: 'gameplay',
        required: true,
        mediaType: 'image',
        targetPath: 'media',
        acquisition: ['retrieve', 'upload'],
        aspectPolicy: 'native',
      },
    ],
  },
  {
    // من أول نغمة: exactly one playable audio asset. The engine fetches the
    // song's store preview and keeps its opening (the auction ceiling); a
    // reviewer can still upload one instead.
    mechanicKey: FIRST_NOTE_SLUG,
    slots: [
      {
        slotKey: FIRST_NOTE_AUDIO_SLOT,
        purpose: 'gameplay',
        required: true,
        mediaType: 'audio',
        targetPath: 'media',
        acquisition: ['retrieve', 'upload'],
        aspectPolicy: 'native',
      },
    ],
  },
  {
    // رسالة من المسافر: the place the traveller is calling from, a real
    // photograph from the library or an open source with a stated licence.
    mechanicKey: TRAVEL_CALL_SLUG,
    slots: [
      {
        slotKey: TRAVEL_CALL_IMAGE_SLOT,
        purpose: 'gameplay',
        required: true,
        mediaType: 'image',
        targetPath: 'media',
        acquisition: ['retrieve', 'upload'],
        aspectPolicy: 'native',
      },
    ],
  },
  {
    // Cars Signature V2: an authentic original and its modified twin. The
    // hotspot polygon stays in `mechanicPayload`; it is geometry, not media.
    mechanicKey: ODD_PIECE_SLUG,
    slots: [
      {
        slotKey: 'original-image',
        purpose: 'gameplay',
        required: true,
        mediaType: 'image',
        targetPath: 'mechanicPayload.originalImage.media',
        acquisition: ['retrieve', 'upload'],
        aspectPolicy: 'native',
        // V2 also needs width, height, orientation and provenance beside the
        // media; an upload that writes only the media cannot make a valid draft.
        uploadUnsupportedReason: 'ODD_PIECE_V2_IMAGE_FIELDS_NOT_SUPPORTED',
      },
      {
        slotKey: 'modified-image',
        purpose: 'gameplay',
        required: true,
        mediaType: 'image',
        targetPath: 'mechanicPayload.modifiedImage.media',
        acquisition: ['edit', 'upload'],
        aspectPolicy: 'native',
        derivedFromSlot: 'original-image',
        uploadUnsupportedReason: 'ODD_PIECE_V2_IMAGE_FIELDS_NOT_SUPPORTED',
      },
    ],
  },
  // لا تحرقها has no entry on purpose (owner, 2026-12-19): the reveal shows one
  // drawn plate, the same for every dish, so no dish picture is planned,
  // searched for or looked at. A candidate generated before that still carries
  // a `dish-image` slot in its plan; it reads as unregistered, which warns and
  // never blocks its approval.
  {
    // The three definitionally visual Puzzles Scopes, mirroring the canonical
    // PUZZLE_SCOPE_REQUIRES_MEDIA rule for Moving XO.
    mechanicKey: MOVING_XO_SLUG,
    scopeKeys: VISUAL_PUZZLE_SCOPE_SLUGS,
    slots: [
      {
        slotKey: 'puzzle-image',
        purpose: 'gameplay',
        required: true,
        mediaType: 'image',
        targetPath: 'media',
        acquisition: ['upload', 'generate'],
        aspectPolicy: 'native',
      },
    ],
  },
];

/**
 * The slots that govern a candidate's target. Scope-specific entries and
 * mechanic-wide entries both apply; a slot key declared twice is a registry
 * error and fails loudly rather than letting one silently shadow the other.
 */
/**
 * The slot an image family needs when its mechanic declares none.
 *
 * Slots are declared per mechanic. القنبلة and اكشفني declare one, so every
 * card of theirs is asked for a picture. اقرأ خصمك and مين أقرب declare none
 * — and an image family drawn through them produced a text card that nothing
 * asked a picture of, and that passed review. «مين في اللحظة المشهورة؟» with
 * no moment to look at is not a hard question; it is an unanswerable one.
 *
 * Only `image`. A `composed-visual` family draws its own picture and is
 * already answerable to COMPOSED_VISUAL_MISSING; asking it for an upload
 * would be asking a reviewer to supply what the engine makes.
 */
const FAMILY_IMAGE_SLOT: MediaSlotRequirement = {
  slotKey: 'item-image',
  purpose: 'gameplay',
  required: true,
  mediaType: 'image',
  targetPath: 'media',
  // A real photograph, found or supplied — the same acquisition القنبلة uses
  // for the same reason: the subject is a real person, club or place.
  acquisition: ['retrieve', 'upload'],
  aspectPolicy: 'native',
};

export const FAMILY_AUDIO_SLOT_KEY = 'item-audio';
/** Audio evidence requires a reviewed human upload; generation stays gated separately. */
const FAMILY_AUDIO_SLOT: MediaSlotRequirement = {
  slotKey: FAMILY_AUDIO_SLOT_KEY,
  purpose: 'gameplay',
  required: true,
  mediaType: 'audio',
  targetPath: 'media',
  acquisition: ['upload'],
  aspectPolicy: 'native',
};

/**
 * The assigned family's modality: stamped by the generator, or read from the
 * catalogue for a candidate generated before the stamp existed.
 *
 * The fallback is what makes the media gate retroactive. Without it every
 * candidate already in review keeps passing with no picture, and the only
 * remedy is regenerating batches the owner has already paid for.
 *
 * It lives in the domain, beside the rule it feeds, because three layers ask
 * the same question — the readiness gate, the upload path and the screen —
 * and a copy in any one of them is a copy that drifts.
 */
export function familyModalityOf(
  authoring: unknown,
  lookup?: (familyKey: string) => string | undefined,
): string | undefined {
  const slot = (authoring as { assignedSlot?: unknown } | null | undefined)
    ?.assignedSlot as
    | { evidenceType?: unknown; familyModality?: unknown; familyKey?: unknown }
    | undefined;
  if (
    slot?.evidenceType === 'none' ||
    slot?.evidenceType === 'image' ||
    slot?.evidenceType === 'audio'
  ) {
    return slot.evidenceType;
  }
  if (typeof slot?.familyModality === 'string') return slot.familyModality;
  return typeof slot?.familyKey === 'string' && lookup
    ? lookup(slot.familyKey)
    : undefined;
}

/** Explicit image route on the assigned family; absent keeps legacy retrieval. */
export function familyImageAcquisitionOf(
  authoring: unknown,
): FamilyImageAcquisition | undefined {
  const slot = (authoring as { assignedSlot?: unknown } | null | undefined)
    ?.assignedSlot as { imageAcquisition?: unknown } | undefined;
  return slot?.imageAcquisition === 'retrieve' ||
    slot?.imageAcquisition === 'upload'
    ? slot.imageAcquisition
    : undefined;
}

/**
 * القنبلة's text card (D-140): a Bomb slot whose family or variant declares
 * `evidenceType: "none"` is one text in `prompt.ar` that the engine draws as
 * the item's picture. It still has its required `item-image` slot (D-020):
 * the drawing fills it, and no photograph is searched for. Only that explicit
 * declaration counts. The Bomb only — no other mechanic reads this.
 */
/**
 * The content a Bomb text card draws (D-140), stored on the item as
 * `mechanicPayload.bombTextCard.text`; empty when it is not a text card.
 */
export function bombTextCardText(draft: { mechanicPayload?: unknown }): string {
  const card = (draft.mechanicPayload as { bombTextCard?: unknown } | undefined)
    ?.bombTextCard as { text?: unknown } | undefined;
  return typeof card?.text === 'string' ? card.text : '';
}

export function isBombTextCard(target: {
  mechanicKey?: string | null;
  familyModality?: string | null;
}): boolean {
  return target.mechanicKey === BOMB_SLUG && target.familyModality === 'none';
}

/**
 * Whether this question is going to carry a picture a player looks at.
 *
 * Asked by anything that runs BEFORE the picture is attached. Media is found
 * and written in `planMedia`, after screening and after the quality judge, so
 * "the draft has no media" at those stages says nothing about whether the
 * finished card will have one — only the contract does.
 */
export function expectsGameplayPicture(target: {
  mechanicKey?: string | null;
  scopeKey?: string | null;
  familyModality?: string | null;
}): boolean {
  return resolveMediaRequirements(target).some(
    (slot) =>
      slot.purpose === 'gameplay' &&
      slot.mediaType === 'image' &&
      slot.required,
  );
}

export function resolveMediaRequirements(
  target: {
    mechanicKey?: string | null;
    scopeKey?: string | null;
    /**
     * The assigned family's modality. Absent for a candidate generated before
     * families carried one, which then behaves exactly as it did.
     */
    familyModality?: string | null;
    imageAcquisition?: FamilyImageAcquisition | null;
  },
  registry: readonly MediaRequirementEntry[] = MEDIA_REQUIREMENTS,
): MediaSlotRequirement[] {
  if (!target.mechanicKey) return [];
  // A sound question of القنبلة is the clip instead of the picture.
  if (target.mechanicKey === BOMB_SLUG && target.familyModality === 'audio')
    return [FAMILY_AUDIO_SLOT];
  const slots: MediaSlotRequirement[] = [];
  const seen = new Set<string>();
  for (const entry of registry) {
    if (entry.mechanicKey !== target.mechanicKey) continue;
    if (
      entry.scopeKeys &&
      !(target.scopeKey && entry.scopeKeys.includes(target.scopeKey))
    ) {
      continue;
    }
    if (
      entry.exceptScopeKeys &&
      target.scopeKey &&
      entry.exceptScopeKeys.includes(target.scopeKey)
    ) {
      continue;
    }
    for (const slot of entry.slots) {
      if (seen.has(slot.slotKey)) {
        throw new Error(
          `MEDIA_REQUIREMENTS_DUPLICATE_SLOT: ${target.mechanicKey}/${slot.slotKey}`,
        );
      }
      seen.add(slot.slotKey);
      slots.push(slot);
    }
  }
  // The mechanic gets the first word. It declared a gameplay picture already,
  // so the family needs nothing added — and a second slot would ask a
  // reviewer for two images of one question.
  const hasGameplayImage = slots.some(
    (slot) => slot.purpose === 'gameplay' && slot.mediaType === 'image',
  );
  const hasGameplayAudio = slots.some(
    (slot) => slot.purpose === 'gameplay' && slot.mediaType === 'audio',
  );
  if (target.familyModality === 'image' && !hasGameplayImage) {
    if (hasGameplayAudio) {
      throw new Error(
        `MEDIA_REQUIREMENTS_CONFLICT: ${target.mechanicKey} already declares audio gameplay media`,
      );
    }
    slots.push(FAMILY_IMAGE_SLOT);
  }
  if (target.familyModality === 'audio' && !hasGameplayAudio) {
    if (hasGameplayImage) {
      throw new Error(
        `MEDIA_REQUIREMENTS_CONFLICT: ${target.mechanicKey} already declares image gameplay media`,
      );
    }
    slots.push(FAMILY_AUDIO_SLOT);
  }
  if (
    target.familyModality === 'image' &&
    target.imageAcquisition === 'upload'
  ) {
    return slots.map((slot) =>
      slot.purpose === 'gameplay' && slot.mediaType === 'image'
        ? { ...slot, acquisition: ['upload'] }
        : slot,
    );
  }
  return slots;
}

/** Stable digest of the slots that applied, for recording what was enforced. */
export function mediaRequirementsDigest(
  slots: readonly MediaSlotRequirement[],
): string {
  const canonical = [...slots]
    .sort((a, b) => a.slotKey.localeCompare(b.slotKey))
    .map((slot) => [
      slot.slotKey,
      slot.purpose,
      slot.required,
      slot.mediaType,
      slot.targetPath,
      slot.derivedFromSlot ?? null,
      ...(slot.acquisition.length === 1 && slot.acquisition[0] === 'upload'
        ? ['upload-only']
        : []),
    ]);
  return createHash('sha256')
    .update(JSON.stringify([MEDIA_CONTRACT_VERSION, canonical]))
    .digest('hex');
}
