import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AnswerAlias } from '../../world-content/schemas/answer-alias.schema';
import type { AnswerAliasEntry } from '../../world-content/domain/answer-alias.policy';
import { ANSWER_GUARD_READ_TIMEOUT_MS } from './answer-guard-catalog.reader';

export const ANSWER_ALIAS_CATALOG_CEILING = 2_000;

@Injectable()
export class AnswerAliasCatalogReader {
  constructor(
    @InjectModel(AnswerAlias.name) private readonly model: Model<AnswerAlias>,
  ) {}

  async forWorld(worldId: string): Promise<AnswerAliasEntry[] | undefined> {
    const rows = await this.model
      .find(
        { worldId: new Types.ObjectId(worldId) },
        { canonicalKey: 1, forms: 1, reviewedEquivalences: 1 },
      )
      .limit(ANSWER_ALIAS_CATALOG_CEILING + 1)
      .maxTimeMS(ANSWER_GUARD_READ_TIMEOUT_MS)
      .lean<Array<AnswerAliasEntry>>()
      .exec();
    if (rows.length > ANSWER_ALIAS_CATALOG_CEILING) return undefined;
    return rows.map(({ canonicalKey, forms, reviewedEquivalences }) => ({
      canonicalKey,
      forms,
      reviewedEquivalences,
    }));
  }
}
