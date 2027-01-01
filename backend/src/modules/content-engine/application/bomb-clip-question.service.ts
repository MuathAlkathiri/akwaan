import { createHash } from 'crypto';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import {
  BOMB_MAX_ANSWERS,
  BOMB_MAX_CLIP_SECONDS,
} from '../../world-content/domain/bomb-content.policy';
import { songTagsOf } from '../../world-content/domain/draw-tags';
import {
  ContentItemStatus,
  ContentMediaType,
} from '../../world-content/domain/world-content.constants';
import { ContentItem } from '../../world-content/schemas/content-item.schema';
import { Scope } from '../../world-content/schemas/scope.schema';
import { World } from '../../world-content/schemas/world.schema';
import {
  BOMB_CLIP_FAMILIES,
  bombClipEntityId,
  type BombClipFamilyKey,
} from '../domain/bomb-clip';
import type { CandidateAudioIntent } from '../domain/candidate-media-intent';
import {
  bankEntryCardText,
  familyBankClaims,
  type FamilyBankEntry,
} from '../domain/family-bank';
import { FIRST_NOTE_THEME_PROMPT_AR } from '../domain/first-note-themes';
import { FAMILY_AUDIO_SLOT_KEY } from '../domain/media-requirements';
import { resolveHistoricalTarget } from './authoring-target-resolver';

/** The text card family whose sourced lines «كمّل الشارة» plays. */
export const LYRIC_LINE_FAMILY_KEY = 'lyric-missing-word';

/** A live «من أول نغمة» question with its approved clip. */
export interface BombClipSource {
  contentItemId: string;
  clipUrl: string;
  /** Its question names the cartoon, not the song. */
  isTheme: boolean;
  answers: string[];
  songTags: string[];
  /** Its own library identity, or its first answer when it has none. */
  sourceId: string;
}

export interface BombClipPlan {
  familyKey: BombClipFamilyKey;
  entityId: string;
  source: BombClipSource;
  /** «كمّل الشارة» only: the sourced line and its hidden word. */
  entry?: FamilyBankEntry;
}

interface StoredItem {
  _id: unknown;
  prompt?: { ar?: string };
  media?: { type?: string; assets?: Array<{ url?: string }> };
  answerPayload?: { acceptedAnswers?: string[] };
  mechanicPayload?: unknown;
  metadata?: { entityId?: string } | null;
}

/**
 * القنبلة's sound questions, written by the engine from the Scope's live
 * «من أول نغمة» questions: the same recording a person approved, the same
 * accepted answers. No model writes anything, so planning costs nothing; the
 * three seconds are found and checked later, by the media stage.
 */
@Injectable()
export class BombClipQuestionService {
  constructor(
    @InjectModel(ContentItem.name)
    private readonly contentItems: Model<ContentItem>,
    @InjectModel(World.name) private readonly worlds: Model<World>,
    @InjectModel(Scope.name) private readonly scopes: Model<Scope>,
  ) {}

  async planBatch(input: {
    jobId: string;
    worldKey: string;
    scopeKey: string;
    slots: ReadonlyArray<{ ordinal: number; familyKey: BombClipFamilyKey }>;
    /** The Scope's sourced theme lines. */
    lines?: readonly FamilyBankEntry[];
    usedEntityIds?: readonly string[];
  }): Promise<{ plans: Map<number, BombClipPlan>; unplanned: number[] }> {
    const plans = new Map<number, BombClipPlan>();
    const unplanned: number[] = [];
    if (!input.slots.length) return { plans, unplanned };
    const sources = await this.sources(input.worldKey, input.scopeKey);
    const taken = new Set(input.usedEntityIds ?? []);
    for (const { ordinal, familyKey } of input.slots) {
      const pick = plansOf(familyKey, sources, input.lines ?? [])
        .filter(({ entityId }) => !taken.has(entityId))
        .sort((a, b) =>
          rank(input.jobId, a).localeCompare(rank(input.jobId, b)),
        )[0];
      if (!pick) {
        unplanned.push(ordinal);
        continue;
      }
      taken.add(pick.entityId);
      plans.set(ordinal, pick);
    }
    return { plans, unplanned };
  }

  /** The candidate: a fixed question, the source's answers, and its clip. */
  build(plan: BombClipPlan): {
    draft: Record<string, unknown>;
    factualClaims: string[];
    authoring: Record<string, unknown>;
  } {
    const { source, entry } = plan;
    const { mode, promptAr } = BOMB_CLIP_FAMILIES[plan.familyKey];
    const answers = (entry?.accepted ?? source.answers).slice(
      0,
      BOMB_MAX_ANSWERS,
    );
    const name = source.answers[0];
    const audioIntent: CandidateAudioIntent = {
      slotKey: FAMILY_AUDIO_SLOT_KEY,
      subject: source.isTheme ? `شارة ${name}` : `أغنية ${name}`,
      cue: entry
        ? 'a sung line that stops just before its last word'
        : 'the seconds most people know it from',
      sourceContext: `the approved clip of live question ${source.contentItemId}`,
      openingClipSeconds: BOMB_MAX_CLIP_SECONDS,
      avoidSungTitles: answers,
      storedClip: {
        url: source.clipUrl,
        contentItemId: source.contentItemId,
        mode,
        ...(entry ? { line: bankEntryCardText(entry) } : {}),
      },
    };
    return {
      draft: {
        prompt: { ar: promptAr },
        answerPayload: { mode: 'match', acceptedAnswers: [...answers] },
        // Never beside another question about the same song.
        ...(source.songTags.length
          ? { mechanicPayload: { drawTags: [...source.songTags] } }
          : {}),
        metadata: { entityId: plan.entityId },
      },
      factualClaims: entry
        ? familyBankClaims(entry)
        : [`من أول نغمة: «${name}» (${source.contentItemId})`],
      authoring: {
        concept: `«${name}» — ${plan.familyKey}`,
        angle: 'identify',
        // Its facts and its wording are a person's already.
        bankDirect: true,
        factsFromBank: true,
        audioIntent,
      },
    };
  }

  private async sources(
    worldKey: string,
    scopeKey: string,
  ): Promise<BombClipSource[]> {
    const target = await resolveHistoricalTarget(
      this.worlds,
      this.scopes,
      worldKey,
      scopeKey,
    );
    if (!target) return [];
    const items = (await this.contentItems
      .find({
        scopeId: target.scope._id,
        status: ContentItemStatus.READY,
        'mechanicPayload.variant': 'first-note',
        'media.type': ContentMediaType.AUDIO,
      })
      .lean()
      .exec()) as unknown as StoredItem[];
    return items.flatMap((item) => {
      const clipUrl = item.media?.assets?.[0]?.url?.trim();
      const answers = (item.answerPayload?.acceptedAnswers ?? []).filter(
        (answer) => typeof answer === 'string' && answer.trim(),
      );
      if (!clipUrl || !answers.length) return [];
      return [
        {
          contentItemId: String(item._id),
          clipUrl,
          isTheme: item.prompt?.ar?.trim() === FIRST_NOTE_THEME_PROMPT_AR,
          answers,
          songTags: songTagsOf(item),
          sourceId: item.metadata?.entityId || normalizeAnswer(answers[0]),
        },
      ];
    });
  }
}

/** Every question a family can make of the Scope's sources. */
function plansOf(
  familyKey: BombClipFamilyKey,
  sources: readonly BombClipSource[],
  lines: readonly FamilyBankEntry[],
): BombClipPlan[] {
  const { mode } = BOMB_CLIP_FAMILIES[familyKey];
  if (familyKey !== 'theme-last-word') {
    return sources
      .filter((source) => source.isTheme === (familyKey === 'theme-clip'))
      .map((source) => ({
        familyKey,
        source,
        entityId: bombClipEntityId(mode, source.sourceId),
      }));
  }
  return lines.flatMap((entry) => {
    const names = new Set((entry.subject ?? []).map(normalizeAnswer));
    const source = sources.find(
      (one) =>
        one.isTheme &&
        one.answers.some((answer) => names.has(normalizeAnswer(answer))),
    );
    return source && isLastWordLine(entry)
      ? [
          {
            familyKey,
            source,
            entry,
            entityId: bombClipEntityId(mode, entry.key),
          },
        ]
      : [];
  });
}

/** A sourced line whose hidden word is its last, so a clip can stop at it. */
export function isLastWordLine(entry: FamilyBankEntry): boolean {
  return (
    Boolean(entry.accepted?.length) &&
    /\S\s*_{3,}\s*$/.test(bankEntryCardText(entry) ?? '')
  );
}

const rank = (seed: string, plan: BombClipPlan): string =>
  createHash('sha256').update(`${seed}:${plan.entityId}`).digest('hex');
