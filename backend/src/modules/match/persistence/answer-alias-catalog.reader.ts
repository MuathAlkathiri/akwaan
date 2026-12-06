import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AnswerAlias } from '../../world-content/schemas/answer-alias.schema';
import {
  ANSWER_ALIAS_CATALOG_CEILING,
  type AnswerAliasEntry,
} from '../../world-content/domain/answer-alias.policy';
import type { AnswerLibraryEntry } from '../../world-content/domain/answer-autocomplete.policy';
import { ANSWER_GUARD_READ_TIMEOUT_MS } from './answer-guard-catalog.reader';

export { ANSWER_ALIAS_CATALOG_CEILING } from '../../world-content/domain/answer-alias.policy';

@Injectable()
export class AnswerAliasCatalogReader {
  constructor(
    @InjectModel(AnswerAlias.name) private readonly model: Model<AnswerAlias>,
  ) {}

  async forWorld(worldId: string): Promise<AnswerAliasEntry[] | undefined> {
    const rows = await this.model
      .find(
        { worldId: new Types.ObjectId(worldId) },
        { canonicalKey: 1, forms: 1, reviewedEquivalences: 1, scopeIds: 1 },
      )
      .limit(ANSWER_ALIAS_CATALOG_CEILING + 1)
      .maxTimeMS(ANSWER_GUARD_READ_TIMEOUT_MS)
      .lean<
        Array<
          Omit<AnswerAliasEntry, 'scopeIds'> & { scopeIds?: Types.ObjectId[] }
        >
      >()
      .exec();
    if (rows.length > ANSWER_ALIAS_CATALOG_CEILING) return undefined;
    return rows.map(
      ({ canonicalKey, forms, reviewedEquivalences, scopeIds }) => ({
        canonicalKey,
        forms,
        reviewedEquivalences,
        ...(scopeIds?.length ? { scopeIds: scopeIds.map(String) } : {}),
      }),
    );
  }

  /**
   * The World's library as answer autocomplete reads it: names with their
   * Scopes and kind. `undefined` (too large, or the read failed) means every
   * question keeps free text — autocomplete is never a launch blocker.
   */
  async autocompleteLibrary(
    worldId: string,
  ): Promise<AnswerLibraryEntry[] | undefined> {
    try {
      const rows = await this.model
        .find(
          { worldId: new Types.ObjectId(worldId) },
          { canonicalKey: 1, forms: 1, scopeIds: 1, kind: 1 },
        )
        .limit(ANSWER_ALIAS_CATALOG_CEILING + 1)
        .maxTimeMS(ANSWER_GUARD_READ_TIMEOUT_MS)
        .lean<
          Array<{
            canonicalKey: string;
            forms: string[];
            scopeIds?: Types.ObjectId[];
            kind?: string;
          }>
        >()
        .exec();
      if (rows.length > ANSWER_ALIAS_CATALOG_CEILING) return undefined;
      return rows.map(({ canonicalKey, forms, scopeIds, kind }) => ({
        canonicalKey,
        forms,
        ...(scopeIds?.length ? { scopeIds: scopeIds.map(String) } : {}),
        ...(kind ? { kind } : {}),
      }));
    } catch {
      return undefined;
    }
  }
}
