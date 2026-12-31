import { existsSync, readFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  BOMB_PICTURE_MECHANIC,
  bombPictureBrief,
  bombPictureDistinctiveOf,
  bombPictureFamilies,
  bombPictureOpenBrief,
  bombPictureSearchPhrases,
  bombPicturesPath,
  buildBombPictureCandidate,
  isBombPictureSlot,
  planBombPicture,
  readBombPictureFile,
  readBombPictureSubjects,
  reviewOpenBombPicture,
  type BombPictureBuilt,
  type BombPictureOpenStamp,
  type BombPictureSubject,
  type BombPicturePlan,
  type BombPictureRecord,
} from '../domain/bomb-pictures';

/**
 * القنبلة subjects with a picture the owner chose
 * (`content-sources/<world>/<scope>/bomb-pictures.json`, see
 * `domain/bomb-pictures`). Read from the repository at runtime, as the dish
 * records are, so a picture the owner adds needs no change to engine code.
 */
@Injectable()
export class BombPictureService {
  private cache = new Map<
    string,
    {
      records: BombPictureRecord[];
      families: string[];
      subjects: BombPictureSubject[];
    }
  >();

  constructor(@Optional() private readonly config?: ConfigService) {}

  records(worldKey: string, scopeKey: string): BombPictureRecord[] {
    return this.load(worldKey, scopeKey).records;
  }

  /** The families the Scope's file serves; empty when it has no file. */
  families(worldKey: string, scopeKey: string): string[] {
    return this.load(worldKey, scopeKey).families;
  }

  /**
   * What the model is told for a slot of a listed family that no picked
   * picture was left for; `null` when the Scope lists nothing for it.
   */
  openBrief(input: {
    worldKey: string;
    scopeKey: string;
    familyKey?: string | null;
    variantKey?: string | null;
  }): string | null {
    const { subjects, families } = this.load(input.worldKey, input.scopeKey);
    if (!input.familyKey || !families.includes(input.familyKey)) return null;
    if (!subjects.some((subject) => subject.familyKey === input.familyKey))
      return null;
    return bombPictureOpenBrief({
      subjects,
      familyKey: input.familyKey,
      variantKey: input.variantKey ?? undefined,
    });
  }

  /**
   * An open item of a listed family, read against the list: its accepted
   * names completed, and a stamp the screen refuses it on when the answer is
   * not listed or its picture is of another listed subject. `null` when the
   * slot is not a listed family's.
   */
  reviewOpen(input: {
    worldKey: string;
    scopeKey: string;
    mechanicKey: string;
    familyKey?: string | null;
    draft: Record<string, unknown>;
    authoring?: Record<string, unknown> | null;
  }): {
    draft: Record<string, unknown>;
    authoring: Record<string, unknown>;
    stamp: BombPictureOpenStamp;
  } | null {
    const { subjects, families } = this.load(input.worldKey, input.scopeKey);
    if (!isBombPictureSlot(input.mechanicKey, input.familyKey, families))
      return null;
    const familyKey = input.familyKey as string;
    if (!subjects.some((subject) => subject.familyKey === familyKey))
      return null;
    const payload = (input.draft.answerPayload ?? {}) as {
      mode?: unknown;
      acceptedAnswers?: unknown;
    };
    if (payload.mode !== 'match') return null;
    const intent = (input.authoring?.mediaIntent ?? {}) as {
      subject?: unknown;
      subjectAr?: unknown;
    };
    const reviewed = reviewOpenBombPicture({
      subjects,
      familyKey,
      acceptedAnswers: Array.isArray(payload.acceptedAnswers)
        ? payload.acceptedAnswers
        : [],
      pictureSubjects: [intent.subject, intent.subjectAr],
    });
    // A family the owner picks no pictures for: the open item searches as a
    // dealt one does, from the list's names, and is looked at first.
    const listed =
      reviewed.stamp.status === 'matched' && reviewed.subject?.searched
        ? reviewed.subject
        : undefined;
    const written = (input.authoring?.mediaIntent ?? null) as Record<
      string,
      unknown
    > | null;
    const searchPhrases = listed ? bombPictureSearchPhrases(listed) : [];
    const distinctiveOf = listed ? bombPictureDistinctiveOf(listed) : undefined;
    const mediaIntent =
      listed && written
        ? {
            ...written,
            subject: listed.nameEn,
            subjectAr: listed.nameAr,
            mustNotShow: listed.shows
              ? [listed.nameEn, listed.nameAr].map(
                  (name) => `the written word "${name}"`,
                )
              : [
                  ...new Set([
                    ...(Array.isArray(written.mustNotShow)
                      ? (written.mustNotShow as unknown[]).filter(
                          (entry): entry is string => typeof entry === 'string',
                        )
                      : []),
                    listed.nameEn,
                    listed.nameAr,
                    ...(listed.chainEn ? [listed.chainEn] : []),
                  ]),
                ],
            ...(searchPhrases.length ? { searchPhrases } : {}),
            ...(distinctiveOf ? { distinctiveOf } : {}),
            ...(listed.shows
              ? { mustShow: listed.shows, webPhrase: listed.shows }
              : {}),
          }
        : undefined;
    return {
      draft: {
        ...input.draft,
        answerPayload: {
          ...payload,
          acceptedAnswers: reviewed.acceptedAnswers,
        },
      },
      authoring: {
        ...(input.authoring ?? {}),
        ...(mediaIntent ? { mediaIntent } : {}),
        bombPictureOpen: reviewed.stamp,
      },
      stamp: reviewed.stamp,
    };
  }

  private load(
    worldKey: string,
    scopeKey: string,
  ): {
    records: BombPictureRecord[];
    families: string[];
    subjects: BombPictureSubject[];
  } {
    const path = bombPicturesPath(worldKey, scopeKey);
    const cached = this.cache.get(path);
    if (cached) return cached;
    const file = join(this.authoringRoot(), path);
    let loaded = {
      records: [] as BombPictureRecord[],
      families: [] as string[],
      subjects: [] as BombPictureSubject[],
    };
    if (/^[a-z0-9-]+$/i.test(worldKey + scopeKey) && existsSync(file)) {
      try {
        const raw = JSON.parse(readFileSync(file, 'utf8')) as unknown;
        loaded = {
          records: readBombPictureFile(raw),
          families: bombPictureFamilies(raw),
          subjects: readBombPictureSubjects(raw),
        };
      } catch {
        loaded = { records: [], families: [], subjects: [] };
      }
    }
    this.cache.set(path, loaded);
    return loaded;
  }

  /**
   * One plan per picture slot of a Scope that holds a list: a Bomb slot whose
   * family the list serves. A Scope with no list plans nothing and its slots
   * are authored as before. A slot the list cannot fill (no picked subject of
   * its family is left) is reported, and the caller refuses the batch before
   * anything is spent.
   */
  planBatch(input: {
    jobId: string;
    worldKey: string;
    scopeKey: string;
    mechanicKey: string;
    slots: ReadonlyArray<
      { familyKey?: string | null; variantKey?: string | null } | undefined
    >;
    usedEntityIds?: readonly string[];
  }): { plans: Map<number, BombPicturePlan>; unplanned: number[] } {
    const plans = new Map<number, BombPicturePlan>();
    const unplanned: number[] = [];
    if (input.mechanicKey !== BOMB_PICTURE_MECHANIC)
      return { plans, unplanned };
    const { records, families } = this.load(input.worldKey, input.scopeKey);
    if (!families.length) return { plans, unplanned };
    const ordinals = input.slots
      .map((slot, ordinal) =>
        isBombPictureSlot(input.mechanicKey, slot?.familyKey, families)
          ? ordinal
          : -1,
      )
      .filter((ordinal) => ordinal >= 0);
    const taken = new Set<string>();
    const used = new Set(input.usedEntityIds ?? []);
    for (const ordinal of ordinals) {
      const plan = planBombPicture({
        worldKey: input.worldKey,
        scopeKey: input.scopeKey,
        records,
        jobId: input.jobId,
        taken,
        used,
        familyKey: input.slots[ordinal]?.familyKey ?? undefined,
        variantKey: input.slots[ordinal]?.variantKey ?? undefined,
      });
      if (plan) plans.set(ordinal, plan);
      else unplanned.push(ordinal);
    }
    return { plans, unplanned };
  }

  brief(plan: BombPicturePlan): string {
    return bombPictureBrief(plan);
  }

  build(input: {
    plan: BombPicturePlan;
    draft?: Record<string, unknown> | null;
    authoring?: Record<string, unknown> | null;
  }): BombPictureBuilt {
    return buildBombPictureCandidate(input);
  }

  private authoringRoot(): string {
    const configured = this.config
      ?.get<string>('ENGINE_AUTHORING_ROOT')
      ?.trim();
    let root = configured ? resolve(configured) : process.cwd();
    if (!configured) {
      for (let i = 0; i < 6; i += 1) {
        if (existsSync(join(root, 'ai/.opencode/authoring-manifest.json')))
          break;
        root = dirname(root);
      }
    }
    return root;
  }
}
