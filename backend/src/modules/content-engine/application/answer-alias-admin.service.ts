import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import {
  ANSWER_ALIAS_CATALOG_CEILING,
  ANSWER_ALIAS_KINDS,
  ANSWER_ALIAS_MAX_SCOPES,
  isAnswerAliasKind,
  validateAliasEntry,
} from '../../world-content/domain/answer-alias.policy';
import { ANSWER_KEY_MAX_LENGTH } from '../../world-content/domain/answer-autocomplete.policy';
import { AnswerAlias } from '../../world-content/schemas/answer-alias.schema';
import { Scope } from '../../world-content/schemas/scope.schema';
import { World } from '../../world-content/schemas/world.schema';
import type { ReviewedEquivalence } from '../../../common/utils/answer-collision-guard.util';

export interface AnswerAliasInput {
  canonicalKey: string;
  forms: string[];
  note?: string;
  reviewedEquivalences?: ReviewedEquivalence[];
  /** Empty or absent: the name applies to the whole World. */
  scopeIds?: string[];
  kind?: string | null;
}

export interface AnswerAliasListFilter {
  scopeId?: string;
  kind?: string;
}

type AnswerAliasEntryWrite = Omit<AnswerAliasInput, 'scopeIds' | 'kind'> & {
  scopeIds?: Types.ObjectId[];
  kind?: string;
};

@Injectable()
export class AnswerAliasAdminService {
  constructor(
    @InjectModel(AnswerAlias.name) private readonly aliases: Model<AnswerAlias>,
    @InjectModel(World.name) private readonly worlds: Model<World>,
    @InjectModel(Scope.name) private readonly scopes: Model<Scope>,
  ) {}

  private worldId(value: string): Types.ObjectId {
    if (!Types.ObjectId.isValid(value))
      throw new BadRequestException('Invalid worldId');
    return new Types.ObjectId(value);
  }

  /**
   * Scopes and kind are optional and validated as a pair of independent
   * fields: a name may be World-wide (no Scopes) and still have a kind.
   */
  private async classification(
    worldId: Types.ObjectId,
    input: AnswerAliasInput,
  ): Promise<{ scopeIds?: Types.ObjectId[]; kind?: string }> {
    const raw = input?.scopeIds;
    if (
      raw !== undefined &&
      raw !== null &&
      (!Array.isArray(raw) ||
        raw.length > ANSWER_ALIAS_MAX_SCOPES ||
        raw.some((id) => typeof id !== 'string' || !Types.ObjectId.isValid(id)))
    ) {
      throw new BadRequestException(
        `scopeIds must be up to ${ANSWER_ALIAS_MAX_SCOPES} valid Scope ids`,
      );
    }
    const kind = input?.kind;
    if (
      kind !== undefined &&
      kind !== null &&
      kind !== '' &&
      !isAnswerAliasKind(kind)
    ) {
      throw new BadRequestException(
        `kind must be one of ${ANSWER_ALIAS_KINDS.join(', ')}`,
      );
    }
    const unique = [...new Set(raw ?? [])];
    if (unique.length) {
      const found = await this.scopes.countDocuments({
        _id: { $in: unique.map((id) => new Types.ObjectId(id)) },
        worldId,
      });
      if (found !== unique.length) {
        throw new BadRequestException('scopeIds must be Scopes of this World');
      }
    }
    return {
      ...(raw !== undefined && raw !== null
        ? { scopeIds: unique.map((id) => new Types.ObjectId(id)) }
        : {}),
      ...(kind ? { kind } : {}),
    };
  }

  private entry(input: AnswerAliasInput): AnswerAliasEntryWrite {
    const canonicalKey =
      typeof input?.canonicalKey === 'string'
        ? normalizeAnswer(input.canonicalKey)
        : '';
    const forms = input?.forms;
    const problems = validateAliasEntry({ canonicalKey, forms });
    if (problems.length)
      throw new BadRequestException({ code: 'INVALID_ANSWER_ALIAS', problems });
    if (input.note !== undefined && typeof input.note !== 'string') {
      throw new BadRequestException('note must be a string');
    }
    const decisions = input.reviewedEquivalences;
    if (
      decisions !== undefined &&
      (!Array.isArray(decisions) ||
        decisions.length > 64 ||
        decisions.some(
          (decision) =>
            !Array.isArray(decision?.itemIds) ||
            decision.itemIds.length !== 2 ||
            decision.itemIds[0] === decision.itemIds[1] ||
            decision.itemIds.some(
              (id) => typeof id !== 'string' || !Types.ObjectId.isValid(id),
            ) ||
            !Array.isArray(decision.answersFingerprints) ||
            decision.answersFingerprints.length !== 2 ||
            decision.answersFingerprints.some(
              (fingerprint) =>
                typeof fingerprint !== 'string' ||
                !/^[a-f0-9]{32}$/.test(fingerprint),
            ),
        ))
    ) {
      throw new BadRequestException(
        'reviewedEquivalences must contain valid item pairs and answer fingerprints',
      );
    }
    return {
      canonicalKey,
      forms: forms.map((form) => form.trim()),
      ...(input.note?.trim() ? { note: input.note.trim() } : {}),
      ...(decisions ? { reviewedEquivalences: decisions } : {}),
    };
  }

  async list(worldId: string, filter: AnswerAliasListFilter = {}) {
    const query: Record<string, unknown> = { worldId: this.worldId(worldId) };
    if (filter.scopeId) {
      if (!Types.ObjectId.isValid(filter.scopeId))
        throw new BadRequestException('Invalid scopeId');
      // A Scope's names include the World-wide ones: those apply to it too.
      query.$or = [
        { scopeIds: new Types.ObjectId(filter.scopeId) },
        { scopeIds: { $exists: false } },
        { scopeIds: { $size: 0 } },
      ];
    }
    if (filter.kind) {
      if (!isAnswerAliasKind(filter.kind))
        throw new BadRequestException('Invalid kind');
      query.kind = filter.kind;
    }
    return this.aliases.find(query).sort({ canonicalKey: 1 }).lean().exec();
  }

  async create(worldId: string, input: AnswerAliasInput, actorId: string) {
    const id = this.worldId(worldId);
    if (!(await this.worlds.exists({ _id: id })))
      throw new NotFoundException('World not found');
    const entry = {
      ...this.entry(input),
      ...(await this.classification(id, input)),
    };
    try {
      return await this.aliases.create({
        worldId: id,
        ...entry,
        createdBy: actorId,
      });
    } catch (error) {
      if (this.duplicate(error))
        throw new ConflictException(
          'Answer alias key already exists in this World',
        );
      throw error;
    }
  }

  async importCharacters(worldId: string, rows: unknown, actorId: string) {
    const id = this.worldId(worldId);
    if (
      !Array.isArray(rows) ||
      !rows.length ||
      rows.length > ANSWER_ALIAS_CATALOG_CEILING
    ) {
      throw new BadRequestException({ code: 'ANSWER_ALIAS_IMPORT_SIZE' });
    }
    if (!(await this.worlds.exists({ _id: id })))
      throw new NotFoundException('World not found');

    const existing = await this.aliases
      .find(
        { worldId: id },
        { canonicalKey: 1, forms: 1, scopeIds: 1, kind: 1 },
      )
      .limit(ANSWER_ALIAS_CATALOG_CEILING + 1)
      .lean()
      .exec();
    const keys = new Map(
      existing.map((row) => [
        row.canonicalKey,
        {
          kind: row.kind,
          forms: row.forms,
          scopeIds: row.scopeIds?.map(String) ?? [],
        },
      ]),
    );
    const spellings = new Set(
      existing.flatMap((row) => row.forms.map(normalizeAnswer)),
    );
    const writes: Array<
      AnswerAliasEntryWrite & { worldId: Types.ObjectId; createdBy: string }
    > = [];
    const scopeIds = new Set<string>();
    let skipped = 0;

    for (const [index, row] of rows.entries()) {
      const invalidRow = () =>
        new BadRequestException({
          code: 'ANSWER_ALIAS_IMPORT_ROW',
          details: { row: index + 1 },
        });
      if (
        !Array.isArray(row?.forms) ||
        row.forms.some(
          (form: unknown) =>
            typeof form !== 'string' ||
            form.trim().length > ANSWER_KEY_MAX_LENGTH,
        ) ||
        (row.scopeId !== undefined &&
          (typeof row.scopeId !== 'string' ||
            !Types.ObjectId.isValid(row.scopeId)))
      ) {
        throw invalidRow();
      }

      let entry: AnswerAliasEntryWrite;
      try {
        entry = this.entry({ canonicalKey: row.forms[0], forms: row.forms });
      } catch {
        throw invalidRow();
      }
      const scopes =
        row.scopeId === undefined
          ? []
          : [new Types.ObjectId(row.scopeId).toHexString()];
      for (const scope of scopes) scopeIds.add(scope);
      const forms = entry.forms.map(normalizeAnswer);
      const previous = keys.get(entry.canonicalKey);
      if (
        previous?.kind === 'character' &&
        previous.scopeIds.join() === scopes.join() &&
        previous.forms.length === forms.length &&
        previous.forms.every((form) => forms.includes(normalizeAnswer(form)))
      ) {
        skipped++;
        continue;
      }
      if (previous || forms.some((form) => spellings.has(form))) {
        throw new ConflictException({
          code: 'ANSWER_ALIAS_IMPORT_COLLISION',
          details: { row: index + 1 },
        });
      }

      keys.set(entry.canonicalKey, {
        kind: 'character',
        forms,
        scopeIds: scopes,
      });
      for (const form of forms) spellings.add(form);
      writes.push({
        ...entry,
        worldId: id,
        kind: 'character',
        scopeIds: scopes.map((scope) => new Types.ObjectId(scope)),
        createdBy: actorId,
      });
    }

    if (
      scopeIds.size &&
      (await this.scopes.countDocuments({
        worldId: id,
        _id: { $in: [...scopeIds].map((scope) => new Types.ObjectId(scope)) },
        status: { $ne: 'archived' },
      })) !== scopeIds.size
    ) {
      throw new BadRequestException({ code: 'ANSWER_ALIAS_IMPORT_SCOPE' });
    }
    if (existing.length + writes.length > ANSWER_ALIAS_CATALOG_CEILING) {
      throw new BadRequestException({ code: 'ANSWER_ALIAS_IMPORT_CAPACITY' });
    }
    if (writes.length) {
      const session = await this.aliases.db.startSession();
      try {
        await session.withTransaction(async () => {
          await this.aliases.insertMany(writes, { session });
        });
      } catch (error) {
        if (this.duplicate(error))
          throw new ConflictException({
            code: 'ANSWER_ALIAS_IMPORT_COLLISION',
          });
        throw error;
      } finally {
        await session.endSession();
      }
    }
    return { imported: writes.length, skipped };
  }

  async update(worldId: string, aliasId: string, input: AnswerAliasInput) {
    const id = this.worldId(worldId);
    if (!Types.ObjectId.isValid(aliasId))
      throw new BadRequestException('Invalid aliasId');
    const entry = this.entry(input);
    const classification = await this.classification(id, input);
    // An edit that omits a field leaves it as stored; an explicit empty kind
    // or null clears it, so an admin can undo a classification.
    const unset: Record<string, ''> = {};
    if (input.kind === null || input.kind === '') unset.kind = '';
    if (input.scopeIds === null) unset.scopeIds = '';
    try {
      const result = await this.aliases
        .findOneAndUpdate(
          { _id: new Types.ObjectId(aliasId), worldId: id },
          {
            $set: { ...entry, ...classification, note: entry.note ?? '' },
            ...(Object.keys(unset).length ? { $unset: unset } : {}),
          },
          { new: true, runValidators: true },
        )
        .exec();
      if (!result) throw new NotFoundException('Answer alias not found');
      return result;
    } catch (error) {
      if (this.duplicate(error))
        throw new ConflictException(
          'Answer alias key already exists in this World',
        );
      throw error;
    }
  }

  async remove(worldId: string, aliasId: string) {
    const id = this.worldId(worldId);
    if (!Types.ObjectId.isValid(aliasId))
      throw new BadRequestException('Invalid aliasId');
    const result = await this.aliases
      .findOneAndDelete({
        _id: new Types.ObjectId(aliasId),
        worldId: id,
      })
      .exec();
    if (!result) throw new NotFoundException('Answer alias not found');
    return { deleted: true };
  }

  private duplicate(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 11000
    );
  }
}
