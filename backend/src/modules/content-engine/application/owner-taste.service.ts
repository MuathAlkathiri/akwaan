import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { mentionsIsrael } from '../../world-content/domain/banned-mentions.policy';
import { familyAcceptance, isWeak } from '../domain/autopilot-holds';
import type { FamilyDecision } from '../domain/autopilot.types';
import { isRecognitionMechanic } from '../domain/duplicate-rule';
import { avoidLineOf } from '../domain/library-avoid-list';
import {
  MAX_APPROVALS_PER_FAMILY,
  MAX_FAVOURITES_OF_OTHER_FAMILIES,
  MAX_FAVOURITES_PER_FAMILY,
} from '../domain/owner-favourites';
import {
  MAX_REJECTIONS_OF_OTHER_FAMILIES,
  OWNER_TASTE_REASONS,
  type OwnerTasteReason,
} from '../domain/owner-rejections';
import {
  EVERY_WORLD,
  FIRST_TASTE_NOTES,
  KEPT_TASTE_NOTE_VERSIONS,
  MAX_TASTE_NOTE_LENGTH,
} from '../domain/owner-taste-notes';
import { EngineCandidateDocument } from '../schemas/engine-candidate.schema';
import { EngineJobDocument } from '../schemas/engine-job.schema';
import {
  EngineTasteNoteDocument,
  type TasteNoteVersion,
} from '../schemas/engine-taste-note.schema';
import { CANONICAL_WORLD_ALIASES } from './authoring-target-aliases';
import { getCandidateWorldAliases } from './authoring-target-resolver';
import type { OwnerTaste } from './candidate-generator.service';

/** Families named on a World's card, the most rejected first. */
const SHOWN_WEAK_FAMILIES = 5;
/** Favourites read for the page, and shown on one card. */
const READ_FAVOURITES = 100;
const SHOWN_FAVOURITES = 5;
const DUPLICATE_KEY = 11000;
const FAMILY = 'authoring.assignedSlot.familyKey';
const NEWEST = { 'reviewDecision.decidedAt': -1 } as const;

export interface BatchTaste {
  taste: OwnerTaste;
  /** The examples as the avoid list names them: they are never copied. */
  avoid: string[];
}

export interface TasteNoteView {
  worldKey: string;
  text: string;
  /** False while the first note, from the code, is the one in use. */
  saved: boolean;
  updatedAt: Date | null;
  previous: TasteNoteVersion[];
}

export interface WorldTasteView extends TasteNoteView {
  name: string;
  accepted: number;
  rejected: number;
  favourites: number;
  mostlyRejected: Array<{
    mechanicKey: string;
    name: string;
    rejected: number;
    decided: number;
  }>;
  recentFavourites: Array<{
    candidateId: string;
    question: string;
    familyName: string;
  }>;
}

type DecidedCandidate = Pick<
  EngineCandidateDocument,
  'candidateId' | 'jobId' | 'reviewStatus' | 'draft'
> & {
  reviewDecision?: {
    decidedAt?: Date | string;
    reasonCode?: string;
    explanation?: string;
    note?: string;
    favourite?: boolean;
  } | null;
  authoring?: {
    assignedSlot?: { familyKey?: string; familyNameAr?: string };
  } | null;
};

const canonicalWorld = (worldKey: string): string =>
  getCandidateWorldAliases(worldKey).find(
    (key) => key in CANONICAL_WORLD_ALIASES,
  ) ?? worldKey;
const worldName = (worldKey: string): string =>
  CANONICAL_WORLD_ALIASES[worldKey]?.find((name) =>
    /[\u0600-\u06FF]/.test(name),
  ) ?? worldKey;

/**
 * What the owner enjoys: read for every batch from their own decisions and
 * notes, and shown and edited on the Admin page «ذوقي». Reading costs nothing
 * and never stops a batch.
 */
@Injectable()
export class OwnerTasteService {
  private readonly logger = new Logger(OwnerTasteService.name);

  constructor(
    @InjectModel(EngineCandidateDocument.name)
    private readonly candidates: Model<EngineCandidateDocument>,
    @InjectModel(EngineJobDocument.name)
    private readonly jobs: Model<EngineJobDocument>,
    @InjectModel(EngineTasteNoteDocument.name)
    private readonly notes: Model<EngineTasteNoteDocument>,
  ) {}

  async forBatch(batch: {
    worldKey: string;
    mechanicKey: string;
    familyKeys: readonly string[];
  }): Promise<BatchTaste> {
    const [notes, examples] = await Promise.all([
      this.notesForWorld(batch.worldKey),
      this.orNothing(() => this.examplesFor(batch), {
        favourites: [],
        approvals: [],
        otherRejections: [],
        avoid: [],
      }),
    ]);
    const { avoid, ...shown } = examples;
    return { taste: { notes, ...shown }, avoid };
  }

  /** The two notes a batch of this World is sent. */
  notesForWorld(worldKey: string): Promise<string[]> {
    return this.orNothing(() => this.notesFor(worldKey), []);
  }

  /** A read that fails costs the batch a hint, never the batch. */
  private async orNothing<T>(read: () => Promise<T>, nothing: T): Promise<T> {
    try {
      return await read();
    } catch (error) {
      this.logger.warn(
        `The owner's taste could not be read: ${(error as Error).message}`,
      );
      return nothing;
    }
  }

  private async notesFor(worldKey: string): Promise<string[]> {
    const keys = [EVERY_WORLD, canonicalWorld(worldKey)];
    const saved = await this.notes
      .find({ worldKey: { $in: keys } })
      .lean()
      .exec();
    return keys
      .map(
        (key) =>
          saved.find((note) => note.worldKey === key)?.text ??
          FIRST_TASTE_NOTES[key] ??
          '',
      )
      .filter((text) => text.trim() && !mentionsIsrael(text));
  }

  private async examplesFor({
    worldKey,
    mechanicKey,
    familyKeys,
  }: {
    worldKey: string;
    mechanicKey: string;
    familyKeys: readonly string[];
  }) {
    const own = [...new Set(familyKeys)];
    const jobs = await this.jobs
      .find(
        { worldKey: { $in: getCandidateWorldAliases(worldKey) }, mechanicKey },
        { _id: 1 },
      )
      .lean()
      .exec();
    const jobId = { $in: jobs.map((job) => String(job._id)) };
    const newest = (query: Record<string, unknown>, limit: number) =>
      this.candidates
        .find({ jobId, ...query }, { draft: 1, reviewDecision: 1, [FAMILY]: 1 })
        .sort(NEWEST)
        .limit(limit)
        .lean<DecidedCandidate[]>()
        .exec();
    const loved = {
      reviewStatus: 'approved',
      'reviewDecision.favourite': true,
    };
    const [ofFamilies, ofOthers, rejections] = await Promise.all([
      Promise.all(
        own.map(async (familyKey) => {
          const favourites = await newest(
            { ...loved, [FAMILY]: familyKey },
            MAX_FAVOURITES_PER_FAMILY,
          );
          return {
            favourites,
            approvals: favourites.length
              ? []
              : await newest(
                  { reviewStatus: 'approved', [FAMILY]: familyKey },
                  MAX_APPROVALS_PER_FAMILY,
                ),
          };
        }),
      ),
      newest(
        { ...loved, [FAMILY]: { $nin: own } },
        MAX_FAVOURITES_OF_OTHER_FAMILIES,
      ),
      newest(
        {
          reviewStatus: 'rejected',
          'reviewDecision.reasonCode': 'LOW_QUALITY',
          'reviewDecision.explanation': { $in: OWNER_TASTE_REASONS },
          [FAMILY]: { $nin: own },
        },
        MAX_REJECTIONS_OF_OTHER_FAMILIES,
      ),
    ]);
    const favourites = [
      ...ofFamilies.flatMap((family) => family.favourites),
      ...ofOthers,
    ];
    const approvals = ofFamilies.flatMap((family) => family.approvals);
    const avoidLine = (row: DecidedCandidate) =>
      avoidLineOf(mechanicKey, row.draft ?? {});
    const example = (row: DecidedCandidate) => {
      const prompt = promptOf(row);
      // The picture or the sound asks: the prompt alone says nothing.
      const subject = isRecognitionMechanic(mechanicKey) ? avoidLine(row) : '';
      return {
        familyKey: row.authoring?.assignedSlot?.familyKey ?? '',
        question:
          subject && subject !== prompt
            ? [prompt, subject].filter(Boolean).join(' — ')
            : prompt,
      };
    };
    return {
      favourites: favourites.map(example),
      approvals: approvals.map(example),
      otherRejections: rejections.map((row) => ({
        ...example(row),
        reason: row.reviewDecision?.explanation as OwnerTasteReason,
        ...(row.reviewDecision?.note?.trim()
          ? { note: row.reviewDecision.note }
          : {}),
      })),
      avoid: [
        ...new Set(
          [...favourites, ...approvals].map(avoidLine).filter(Boolean),
        ),
      ],
    };
  }

  /** Everything «ذوقي» shows. A World nobody has judged yet has no card. */
  async view(): Promise<{ every: TasteNoteView; worlds: WorldTasteView[] }> {
    const [saved, jobs, decided, loved] = await Promise.all([
      this.notes.find({}).lean().exec(),
      this.jobs.find({}, { worldKey: 1, mechanicKey: 1 }).lean().exec(),
      this.candidates
        .find(
          { reviewStatus: { $in: ['approved', 'rejected'] } },
          {
            jobId: 1,
            reviewStatus: 1,
            'reviewDecision.reasonCode': 1,
            'reviewDecision.decidedAt': 1,
            'reviewDecision.favourite': 1,
            [FAMILY]: 1,
            'authoring.assignedSlot.familyNameAr': 1,
          },
        )
        .lean<DecidedCandidate[]>()
        .exec(),
      this.candidates
        .find(
          { reviewStatus: 'approved', 'reviewDecision.favourite': true },
          {
            candidateId: 1,
            jobId: 1,
            'draft.prompt.ar': 1,
            'draft.answerPayload': 1,
            'draft.mechanicPayload': 1,
            'authoring.assignedSlot.familyNameAr': 1,
          },
        )
        .sort(NEWEST)
        .limit(READ_FAVOURITES)
        .lean<DecidedCandidate[]>()
        .exec(),
    ]);
    const jobOf = new Map(
      jobs.map((job) => [
        String(job._id),
        {
          worldKey: canonicalWorld(job.worldKey),
          mechanicKey: job.mechanicKey,
        },
      ]),
    );
    const byWorld = new Map<string, DecidedCandidate[]>();
    for (const row of decided) {
      const worldKey = jobOf.get(row.jobId)?.worldKey;
      if (worldKey)
        byWorld.set(worldKey, [...(byWorld.get(worldKey) ?? []), row]);
    }
    const note = (worldKey: string) =>
      viewOf(
        worldKey,
        saved.find((one) => one.worldKey === worldKey),
      );
    return {
      every: note(EVERY_WORLD),
      worlds: Object.keys(CANONICAL_WORLD_ALIASES)
        .map((worldKey) => {
          const rows = byWorld.get(worldKey) ?? [];
          const accepted = rows.filter(isApproved);
          return {
            ...note(worldKey),
            name: worldName(worldKey),
            accepted: accepted.length,
            rejected: rows.length - accepted.length,
            favourites: accepted.filter(isFavourite).length,
            mostlyRejected: weakFamilies(
              rows,
              (row) => jobOf.get(row.jobId)!.mechanicKey,
            ),
            recentFavourites: loved
              .filter((row) => jobOf.get(row.jobId)?.worldKey === worldKey)
              .slice(0, SHOWN_FAVOURITES)
              .map((row) => ({
                candidateId: row.candidateId,
                question:
                  promptOf(row) ||
                  avoidLineOf(
                    jobOf.get(row.jobId)!.mechanicKey,
                    row.draft ?? {},
                  ),
                familyName: row.authoring?.assignedSlot?.familyNameAr ?? '',
              })),
          };
        })
        .filter(
          (world) =>
            world.text || world.saved || world.accepted || world.rejected,
        ),
    };
  }

  /** `seen` is the time of the note that was edited; null for a first note. */
  async save(
    worldKey: string,
    value: string,
    seen: Date | null,
    adminId: string,
  ): Promise<TasteNoteView> {
    const text = value.trim();
    if (worldKey !== EVERY_WORLD && !(worldKey in CANONICAL_WORLD_ALIASES))
      throw new BadRequestException('ما عندنا عالم بهذا الاسم');
    if (text.length > MAX_TASTE_NOTE_LENGTH)
      throw new BadRequestException(
        `الملاحظة طويلة: ${MAX_TASTE_NOTE_LENGTH} حرف بالكثير`,
      );
    if (mentionsIsrael(text))
      throw new BadRequestException('الملاحظة فيها كلمة ممنوعة في اللعبة');
    const newer = () =>
      new ConflictException('الملاحظة تغيّرت قبل حفظك. حدّث الصفحة وعدّلها.');
    const current = await this.notes.findOne({ worldKey }).lean().exec();
    if ((current?.updatedAt.getTime() ?? null) !== (seen?.getTime() ?? null))
      throw newer();
    const before = viewOf(worldKey, current ?? undefined);
    const next = {
      text,
      updatedBy: adminId,
      // Always later than the one before it, which an edit is checked against.
      updatedAt: new Date(Math.max(Date.now(), (seen?.getTime() ?? 0) + 1)),
      previous: [
        ...(current || before.text
          ? [
              {
                text: before.text,
                updatedBy: current?.updatedBy ?? null,
                updatedAt: before.updatedAt,
              },
            ]
          : []),
        ...before.previous,
      ].slice(0, KEPT_TASTE_NOTE_VERSIONS),
    };
    if (current) {
      const { matchedCount } = await this.notes
        .updateOne({ worldKey, updatedAt: current.updatedAt }, { $set: next })
        .exec();
      if (!matchedCount) throw newer();
    } else {
      try {
        await this.notes.create({ worldKey, ...next });
      } catch (error) {
        if ((error as { code?: number }).code === DUPLICATE_KEY) throw newer();
        throw error;
      }
    }
    return viewOf(worldKey, { worldKey, ...next });
  }
}

const isApproved = (row: DecidedCandidate) => row.reviewStatus === 'approved';
const isFavourite = (row: DecidedCandidate) =>
  row.reviewDecision?.favourite === true;
const promptOf = (row: DecidedCandidate): string => {
  const prompt = (row.draft?.prompt as { ar?: unknown } | undefined)?.ar;
  return typeof prompt === 'string' ? prompt.trim() : '';
};

function viewOf(
  worldKey: string,
  saved?: EngineTasteNoteDocument,
): TasteNoteView {
  return {
    worldKey,
    text: saved ? (saved.text ?? '') : (FIRST_TASTE_NOTES[worldKey] ?? ''),
    saved: Boolean(saved),
    updatedAt: saved?.updatedAt ?? null,
    previous: (saved?.previous ?? []).map(({ text, updatedBy, updatedAt }) => ({
      text,
      updatedBy: updatedBy ?? null,
      updatedAt: updatedAt ?? null,
    })),
  };
}

/** The same rule by which the automatic generation stops a family. */
function weakFamilies(
  rows: readonly DecidedCandidate[],
  mechanicOf: (row: DecidedCandidate) => string,
): WorldTasteView['mostlyRejected'] {
  const families = new Map<
    string,
    { mechanicKey: string; name: string; decisions: FamilyDecision[] }
  >();
  for (const row of rows) {
    const slot = row.authoring?.assignedSlot;
    if (!slot?.familyKey) continue;
    const mechanicKey = mechanicOf(row);
    const id = `${mechanicKey}/${slot.familyKey}`;
    const family = families.get(id) ?? {
      mechanicKey,
      name: slot.familyNameAr ?? slot.familyKey,
      decisions: [],
    };
    family.decisions.push({
      familyKey: slot.familyKey,
      approved: isApproved(row),
      duplicate: row.reviewDecision?.reasonCode === 'DUPLICATE',
      decidedAt: new Date(row.reviewDecision?.decidedAt ?? 0),
    });
    families.set(id, family);
  }
  return [...families.values()]
    .map(({ mechanicKey, name, decisions }) => ({
      mechanicKey,
      name,
      ...familyAcceptance(decisions, null),
    }))
    .filter(isWeak)
    .map(({ approved, ...family }) => ({
      ...family,
      rejected: family.decided - approved,
    }))
    .sort((a, b) => b.rejected / b.decided - a.rejected / a.decided)
    .slice(0, SHOWN_WEAK_FAMILIES);
}
