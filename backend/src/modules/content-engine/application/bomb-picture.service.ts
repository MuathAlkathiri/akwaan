import { existsSync, readFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  bombPictureBrief,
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
  private cache = new Map<string, BombPictureRecord[]>();

  constructor(@Optional() private readonly config?: ConfigService) {}

  records(worldKey: string, scopeKey: string): BombPictureRecord[] {
    const path = bombPicturesPath(worldKey, scopeKey);
    const cached = this.cache.get(path);
    if (cached) return cached;
    const file = join(this.authoringRoot(), path);
    let rows: BombPictureRecord[] = [];
    if (/^[a-z0-9-]+$/i.test(worldKey + scopeKey) && existsSync(file)) {
      try {
        rows = readBombPictureFile(
          JSON.parse(readFileSync(file, 'utf8')) as unknown,
        );
      } catch {
        rows = [];
      }
    }
    this.cache.set(path, rows);
    return rows;
  }

  /**
   * One plan per picture slot of a Scope that holds a list. A Scope with no
   * list plans nothing and its slots are authored as before. A slot the list
   * cannot fill is reported, and the caller refuses the batch before anything
   * is spent.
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
    const ordinals = input.slots
      .map((slot, ordinal) =>
        isBombPictureSlot(input.mechanicKey, slot?.familyKey) ? ordinal : -1,
      )
      .filter((ordinal) => ordinal >= 0);
    if (!ordinals.length) return { plans, unplanned };
    const records = this.records(input.worldKey, input.scopeKey);
    if (!records.length) return { plans, unplanned };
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
