import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import { validateAliasEntry } from '../../world-content/domain/answer-alias.policy';
import { AnswerAlias } from '../../world-content/schemas/answer-alias.schema';
import { World } from '../../world-content/schemas/world.schema';
import type { ReviewedEquivalence } from '../../../common/utils/answer-collision-guard.util';

export interface AnswerAliasInput {
  canonicalKey: string;
  forms: string[];
  note?: string;
  reviewedEquivalences?: ReviewedEquivalence[];
}

@Injectable()
export class AnswerAliasAdminService {
  constructor(
    @InjectModel(AnswerAlias.name) private readonly aliases: Model<AnswerAlias>,
    @InjectModel(World.name) private readonly worlds: Model<World>,
  ) {}

  private worldId(value: string): Types.ObjectId {
    if (!Types.ObjectId.isValid(value))
      throw new BadRequestException('Invalid worldId');
    return new Types.ObjectId(value);
  }

  private entry(input: AnswerAliasInput): AnswerAliasInput {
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

  async list(worldId: string) {
    return this.aliases
      .find({ worldId: this.worldId(worldId) })
      .sort({ canonicalKey: 1 })
      .lean()
      .exec();
  }

  async create(worldId: string, input: AnswerAliasInput, actorId: string) {
    const id = this.worldId(worldId);
    if (!(await this.worlds.exists({ _id: id })))
      throw new NotFoundException('World not found');
    const entry = this.entry(input);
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

  async update(worldId: string, aliasId: string, input: AnswerAliasInput) {
    const id = this.worldId(worldId);
    if (!Types.ObjectId.isValid(aliasId))
      throw new BadRequestException('Invalid aliasId');
    const entry = this.entry(input);
    try {
      const result = await this.aliases
        .findOneAndUpdate(
          { _id: new Types.ObjectId(aliasId), worldId: id },
          { $set: { ...entry, note: entry.note ?? '' } },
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
