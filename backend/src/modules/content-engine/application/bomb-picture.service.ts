import { existsSync, readFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  BOMB_PICTURE_MECHANIC,
  bombPictureBrief,
  bombPictureFamilies,
  bombPicturesPath,
  buildBombPictureCandidate,
  isBombPictureSlot,
  planBombPicture,
  readBombPictureFile,
  type BombPictureBuilt,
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
    { records: BombPictureRecord[]; families: string[] }
  >();

  constructor(@Optional() private readonly config?: ConfigService) {}

  records(worldKey: string, scopeKey: string): BombPictureRecord[] {
    return this.load(worldKey, scopeKey).records;
  }

  /** The families the Scope's file serves; empty when it has no file. */
  families(worldKey: string, scopeKey: string): string[] {
    return this.load(worldKey, scopeKey).families;
  }

  private load(
    worldKey: string,
    scopeKey: string,
  ): { records: BombPictureRecord[]; families: string[] } {
    const path = bombPicturesPath(worldKey, scopeKey);
    const cached = this.cache.get(path);
    if (cached) return cached;
    const file = join(this.authoringRoot(), path);
    let loaded = {
      records: [] as BombPictureRecord[],
      families: [] as string[],
    };
    if (/^[a-z0-9-]+$/i.test(worldKey + scopeKey) && existsSync(file)) {
      try {
        const raw = JSON.parse(readFileSync(file, 'utf8')) as unknown;
        loaded = {
          records: readBombPictureFile(raw),
          families: bombPictureFamilies(raw),
        };
      } catch {
        loaded = { records: [], families: [] };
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
    slots: ReadonlyArray<{ familyKey?: string | null } | undefined>;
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
