import { CandidateMediaIntent, mediaIntentOf } from './candidate-media-intent';
import {
  CandidateMediaAsset,
  CandidateMediaRights,
  CandidateMediaSlot,
  MediaVisualCheck,
} from './candidate-media-plan';
import { isRecognitionMechanic } from './duplicate-rule';
import { libraryKey, namedEntryKeys } from './library-key';
import {
  familyImageAcquisitionOf,
  familyModalityOf,
  MediaPurpose,
  resolveMediaRequirements,
} from './media-requirements';
import { ODD_PIECE_SLUG } from '../../world-content/domain/world-content.constants';

/**
 * The media library grows from the owner's approvals (owner, 2026-12-16).
 *
 * A picture the engine found, or the owner uploaded on a card, becomes a
 * library entry once its question is published. These are the rules, with no
 * database in them, so the publish path and the one-time backfill
 * (`ai/scripts/backfill_media_library.ts`) cannot disagree.
 */

/** Pictures kept for one subject and kind; the first approved stays first. */
export const LIBRARY_MAX_PER_SUBJECT = 3;

/** Where a picture worth keeping comes from. Everything else is not saved. */
export const LIBRARY_GROWTH_PROVIDERS: ReadonlySet<string> = new Set([
  'brave-search',
  'serper-search',
  'wikimedia-commons',
  'wikidata',
  'admin-upload',
]);

/**
 * What a picture was approved as. The same name is another subject in another
 * game, and a close-up of an eye is not a picture of the animal, so an
 * approved entry is offered only where these match.
 */
export interface LibraryPictureContext {
  purpose: MediaPurpose;
  /** "in-game:call of duty"; null for a picture of the real world. */
  realm: string | null;
  /** The part a close-up shows; null for an ordinary picture. */
  framing: string | null;
  /** The look also confirmed a real photograph. */
  photographOnly: boolean;
}

/** Where and as what an entry was approved. Absent on an Admin's upload. */
export interface EngineMediaLibraryApproval {
  /** The subject as a person reads it; the row's `name` is made unique. */
  subject: string;
  worldKey: string;
  scopeKey: string;
  mechanicKey: string;
  candidateId: string;
  context: LibraryPictureContext;
}

export interface ApprovedPicture {
  kind: string;
  nameAr: string | null;
  aliases: string[];
  keys: string[];
  asset: Required<CandidateMediaAsset>;
  provenance: { provider: string; sourceUrl?: string; licenceNote?: string };
  rights: CandidateMediaRights;
  visualCheck: MediaVisualCheck | null;
  approval: EngineMediaLibraryApproval;
}

export type LibrarySkipReason =
  | 'ODD_PIECE'
  | 'NOT_RESOLVED'
  | 'MEDIA_REJECTED'
  | 'PROVIDER_NOT_KEPT'
  | 'VEHICLE_PHOTO'
  | 'RIGHTS_BLOCKED'
  | 'SHOWS_ANSWER_OR_OFF_SUBJECT'
  | 'NO_NAMED_SUBJECT'
  | 'COMPOSITE_PICTURE'
  | 'ASSET_INCOMPLETE'
  | 'ALREADY_IN_LIBRARY'
  | 'SUBJECT_FULL';

export type ApprovedPictureDecision = {
  slotKey: string;
  provider: string;
} & (
  | { status: 'eligible'; picture: ApprovedPicture }
  | { status: 'skipped'; reason: LibrarySkipReason }
);

export function pictureContextOf(
  intent: CandidateMediaIntent,
  purpose: MediaPurpose,
): LibraryPictureContext {
  const inside = intent.pictureSubject;
  return {
    purpose,
    realm: inside ? `${inside.realm}:${inside.title.toLowerCase()}` : null,
    framing:
      intent.closeUp || intent.partFillsFrame
        ? `close-up:${(intent.requiredPart ?? '').toLowerCase()}`
        : null,
    photographOnly: intent.photographOnly === true,
  };
}

/** Whether a picture approved as `held` may stand where `wanted` is asked. */
export function pictureFits(
  held: LibraryPictureContext,
  wanted: LibraryPictureContext,
): boolean {
  return held.realm === wanted.realm && held.framing === wanted.framing;
}

/** Whether the look already paid for answers what this slot would ask. */
export function verdictStillHolds(
  check: MediaVisualCheck | null | undefined,
  held: LibraryPictureContext,
  wanted: LibraryPictureContext,
): boolean {
  return (
    check?.status === 'clear' &&
    held.purpose === wanted.purpose &&
    pictureFits(held, wanted) &&
    (held.photographOnly || !wanted.photographOnly)
  );
}

const textsOf = (value: unknown): string[] =>
  Array.isArray(value)
    ? value
        .filter((entry): entry is string => typeof entry === 'string')
        .map((entry) => entry.trim())
        .filter(Boolean)
    : [];

/**
 * Every name the pictured subject goes by. The accepted answers name it when
 * the question is «مين هذا؟», or when one of them is the subject's own name.
 * Otherwise the answer is something else («وش ملعبه؟»), and filing the picture
 * under it would hand it to questions about that other thing.
 */
function subjectNames(
  intent: CandidateMediaIntent,
  answers: readonly string[],
  mechanicKey: string,
): string[] {
  const own = [intent.subject, intent.subjectAr ?? ''].filter(Boolean);
  const ownKeys = new Set(own.map(libraryKey));
  const bank = [
    ...(intent.libraryNames ?? []),
    ...(intent.libraryAliases ?? []),
  ];
  const answersNameIt =
    !intent.answerNotSubject &&
    (isRecognitionMechanic(mechanicKey) ||
      answers.some((answer) => ownKeys.has(libraryKey(answer))));
  if (answersNameIt) return [...own, ...bank, ...answers];
  const answerKeys = new Set(answers.map(libraryKey));
  return [...own, ...bank.filter((name) => !answerKeys.has(libraryKey(name)))];
}

const isArabic = (name: string) => /\p{Script=Arabic}/u.test(name);

/** What each picture slot of a published question adds to the library. */
export function approvedPicturesOf(input: {
  candidateId: string;
  worldKey: string;
  scopeKey: string;
  mechanicKey: string;
  authoring: unknown;
  draft: unknown;
  mediaPlan: readonly CandidateMediaSlot[] | null | undefined;
}): ApprovedPictureDecision[] {
  const requirements = resolveMediaRequirements({
    mechanicKey: input.mechanicKey,
    scopeKey: input.scopeKey,
    familyModality: familyModalityOf(input.authoring),
    imageAcquisition: familyImageAcquisitionOf(input.authoring),
  }).filter((requirement) => requirement.mediaType === 'image');
  const answers = textsOf(
    (input.draft as { answerPayload?: { acceptedAnswers?: unknown } } | null)
      ?.answerPayload?.acceptedAnswers,
  );

  const decisions: ApprovedPictureDecision[] = [];
  for (const requirement of requirements) {
    const slot = input.mediaPlan?.find(
      (entry) => entry?.slotKey === requirement.slotKey,
    );
    if (!slot) continue;
    const provider = slot.provenance?.provider ?? 'unknown';
    const skip = (reason: LibrarySkipReason) =>
      decisions.push({
        slotKey: slot.slotKey,
        provider,
        status: 'skipped',
        reason,
      });

    const url = slot.asset?.url?.trim();
    if (slot.status !== 'resolved' || !url) {
      skip('NOT_RESOLVED');
      continue;
    }
    if (input.mechanicKey === ODD_PIECE_SLUG) {
      skip('ODD_PIECE');
      continue;
    }
    if (slot.review?.status === 'rejected') {
      skip('MEDIA_REJECTED');
      continue;
    }
    if (!LIBRARY_GROWTH_PROVIDERS.has(provider)) {
      skip('PROVIDER_NOT_KEPT');
      continue;
    }
    // The one rights state approval refuses (`rightsFindings`).
    if (slot.rights?.status === 'BLOCKED') {
      skip('RIGHTS_BLOCKED');
      continue;
    }
    const check = slot.visualCheck ?? null;
    if (check?.status === 'leaks' || check?.status === 'off-subject') {
      skip('SHOWS_ANSWER_OR_OFF_SUBJECT');
      continue;
    }
    const intent = mediaIntentOf(input.authoring, slot.slotKey);
    if (!intent || !libraryKey(intent.subject)) {
      skip('NO_NAMED_SUBJECT');
      continue;
    }
    if (intent.kind === 'vehicle') {
      skip('VEHICLE_PHOTO');
      continue;
    }
    if (intent.parts?.length) {
      skip('COMPOSITE_PICTURE');
      continue;
    }
    // Engine files are named by their bytes, so an old slot with no recorded
    // sha256 still states it in its address.
    const sha256 =
      slot.asset?.sha256 ?? /engine-([0-9a-f]{64})\./.exec(url)?.[1];
    const { mimetype, width, height } = slot.asset ?? {};
    if (!sha256 || !mimetype || !width || !height) {
      skip('ASSET_INCOMPLETE');
      continue;
    }

    const names = [
      ...new Set(subjectNames(intent, answers, input.mechanicKey)),
    ];
    const nameAr = intent.subjectAr ?? names.find(isArabic) ?? null;
    const aliases = names
      .filter((name) => name !== intent.subject && name !== nameAr)
      .slice(0, 20);
    const sourceUrl = slot.provenance?.sourceUrl;
    const licenceNote = slot.provenance?.licenceNote;
    decisions.push({
      slotKey: slot.slotKey,
      provider,
      status: 'eligible',
      picture: {
        kind: intent.kind,
        nameAr,
        aliases,
        keys: namedEntryKeys(intent.subject, nameAr, aliases),
        asset: { url, mimetype, width, height, sha256 },
        provenance: {
          provider,
          ...(sourceUrl ? { sourceUrl } : {}),
          ...(licenceNote ? { licenceNote } : {}),
        },
        rights: slot.rights ?? { status: 'UNKNOWN', source: 'unrecorded' },
        visualCheck: check?.status === 'clear' ? check : null,
        approval: {
          subject: intent.subject,
          worldKey: input.worldKey,
          scopeKey: input.scopeKey,
          mechanicKey: input.mechanicKey,
          candidateId: input.candidateId,
          context: pictureContextOf(intent, requirement.purpose),
        },
      },
    });
  }
  return decisions;
}

/** The parts of a stored row that decide whether another picture joins it. */
export interface LibraryRowIdentity {
  kind: string;
  keys?: readonly string[] | null;
  asset?: { sha256?: string | null } | null;
  approval?: Pick<EngineMediaLibraryApproval, 'context'> | null;
}

/** Why the library does not take this picture, or null when it does. */
export function refusalOf(
  picture: ApprovedPicture,
  rows: readonly LibraryRowIdentity[],
): Extract<LibrarySkipReason, 'ALREADY_IN_LIBRARY' | 'SUBJECT_FULL'> | null {
  if (rows.some((row) => row.asset?.sha256 === picture.asset.sha256))
    return 'ALREADY_IN_LIBRARY';
  const sameSubject = rows.filter(
    (row) =>
      row.kind === picture.kind &&
      row.keys?.some((key) => picture.keys.includes(key)) &&
      // Another game's character of the same name is another subject.
      (!row.approval ||
        row.approval.context.realm === picture.approval.context.realm),
  );
  return sameSubject.length >= LIBRARY_MAX_PER_SUBJECT ? 'SUBJECT_FULL' : null;
}

/**
 * The row to store. `{ kind, name }` is unique in the collection, so the name
 * carries the file's hash: one subject can hold several pictures, an Admin can
 * still upload under the plain name, and one file can never be stored twice.
 */
export function approvedRowOf(
  picture: ApprovedPicture,
  actor: { id: string; email: string },
) {
  return {
    name: `${picture.approval.subject} · ${picture.asset.sha256.slice(0, 12)}`,
    ...picture,
    createdBy: actor.id,
    createdByEmail: actor.email,
  };
}
