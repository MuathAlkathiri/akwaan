import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, FilterQuery, Model, Types } from 'mongoose';
import { ContentItemStatus } from '../domain/world-content.constants';
import { ContentItem } from '../schemas/content-item.schema';

export interface ContentItemQuery {
  worldId?: string;
  scopeId?: string;
  challengeTypeId?: string;
  status?: ContentItemStatus;
}

/** Admin listings are bounded so a large library cannot stall the workspace. */
const CONTENT_ITEM_LIST_LIMIT = 200;

@Injectable()
export class ContentItemRepository {
  constructor(
    @InjectModel(ContentItem.name) private readonly model: Model<ContentItem>,
  ) {}

  list(query: ContentItemQuery = {}): Promise<ContentItem[]> {
    return this.model
      .find(this.toFilter(query))
      .sort({ updatedAt: -1 })
      .limit(CONTENT_ITEM_LIST_LIMIT)
      .exec();
  }

  /** Several items at once, for a caller that holds a list of ids. */
  async findByIds(ids: readonly string[]): Promise<ContentItem[]> {
    const valid = ids.filter((id) => Types.ObjectId.isValid(id));
    if (!valid.length) return [];
    return this.model
      .find({ _id: { $in: valid.map((id) => new Types.ObjectId(id)) } })
      .exec();
  }

  findById(id: string, session?: ClientSession): Promise<ContentItem | null> {
    const query = this.model.findById(id);
    if (session) query.session(session);
    return query.exec();
  }

  async create(
    data: Partial<ContentItem>,
    session?: ClientSession,
  ): Promise<ContentItem> {
    if (!session) return this.model.create(data);
    const [created] = await this.model.create([data], { session });
    return created;
  }

  updateById(
    id: string,
    data: Partial<ContentItem>,
    session?: ClientSession,
  ): Promise<ContentItem | null> {
    return this.model
      .findByIdAndUpdate(id, data, {
        new: true,
        runValidators: true,
        ...(session ? { session } : {}),
      })
      .exec();
  }

  deleteById(id: string): Promise<ContentItem | null> {
    return this.model.findByIdAndDelete(id).exec();
  }

  /**
   * Every ready item a Match may play for one occurrence: in this World, in one of
   * that occurrence's Scopes, and compatible with the mechanic in the board
   * position. Unbounded on purpose — this is a gameplay draw, not an admin
   * listing, and silently truncating the pool would silently bias selection.
   */
  listPlayableForOccurrence(query: {
    worldId: string;
    scopeIds: string[];
    challengeTypeId: string;
  }): Promise<ContentItem[]> {
    return (
      this.model
        .find({
          worldId: new Types.ObjectId(query.worldId),
          scopeId: { $in: query.scopeIds.map((id) => new Types.ObjectId(id)) },
          compatibleChallengeTypeIds: new Types.ObjectId(query.challengeTypeId),
          status: ContentItemStatus.READY,
        })
        // Stable order, so a deterministic draw over it is reproducible.
        .sort({ _id: 1 })
        .exec()
    );
  }

  /**
   * Every ready item of one mechanic, oldest first, in one World or in all of
   * them. For a mechanic whose whole catalog is one game list («خمّن المخفي»
   * guesses from the whole World), never for an admin listing. Bounded by
   * `limit` so a runaway catalog cannot stall a launch.
   */
  listReadyForChallengeType(query: {
    challengeTypeId: string;
    worldId?: string;
    limit: number;
  }): Promise<ContentItem[]> {
    return this.model
      .find({
        ...(query.worldId
          ? { worldId: new Types.ObjectId(query.worldId) }
          : {}),
        compatibleChallengeTypeIds: new Types.ObjectId(query.challengeTypeId),
        status: ContentItemStatus.READY,
      })
      .sort({ _id: 1 })
      .limit(query.limit)
      .exec();
  }

  countByScope(scopeId: string): Promise<number> {
    return this.model
      .countDocuments({ scopeId: new Types.ObjectId(scopeId) })
      .exec();
  }

  countByWorld(worldId: string): Promise<number> {
    return this.model
      .countDocuments({ worldId: new Types.ObjectId(worldId) })
      .exec();
  }

  /**
   * One World's items for one mechanic, with only what a removal decision needs.
   *
   * Scoped by `worldId` as well as the mechanic, because the same mechanic is
   * configured in many Worlds and removing it from one must not see, count, or
   * touch another World's content.
   */
  listForWorldMechanic(
    worldId: string,
    challengeTypeId: string,
  ): Promise<
    Array<{
      _id: Types.ObjectId;
      status: ContentItemStatus;
      compatibleChallengeTypeIds: Types.ObjectId[];
    }>
  > {
    return this.model
      .find(
        {
          worldId: new Types.ObjectId(worldId),
          compatibleChallengeTypeIds: new Types.ObjectId(challengeTypeId),
        },
        { status: 1, compatibleChallengeTypeIds: 1 },
      )
      .lean<
        Array<{
          _id: Types.ObjectId;
          status: ContentItemStatus;
          compatibleChallengeTypeIds: Types.ObjectId[];
        }>
      >()
      .exec();
  }

  /** Removes whole items. Used only for items no other mechanic can still play. */
  async deleteByIds(ids: string[], session?: ClientSession): Promise<number> {
    if (!ids.length) return 0;
    const result = await this.model
      .deleteMany(
        { _id: { $in: ids.map((id) => new Types.ObjectId(id)) } },
        session ? { session } : {},
      )
      .exec();
    return result.deletedCount ?? 0;
  }

  /**
   * Drops one mechanic's compatibility and keeps the item.
   *
   * The safe half of a removal: an item another mechanic can still play is that
   * mechanic's content too, so it survives with one fewer relationship.
   */
  async detachChallengeType(
    ids: string[],
    challengeTypeId: string,
    session?: ClientSession,
  ): Promise<number> {
    if (!ids.length) return 0;
    const result = await this.model
      .updateMany(
        { _id: { $in: ids.map((id) => new Types.ObjectId(id)) } },
        {
          $pull: {
            compatibleChallengeTypeIds: new Types.ObjectId(challengeTypeId),
          },
        },
        session ? { session } : {},
      )
      .exec();
    return result.modifiedCount ?? 0;
  }

  /**
   * Marks items «احتياطي» (reserve) or back to non-reserve, many at once.
   * Touches no other field, so an item's status, readiness and history stay as
   * they were.
   */
  async setFallback(ids: string[], isFallback: boolean): Promise<number> {
    const valid = ids.filter((id) => Types.ObjectId.isValid(id));
    if (!valid.length) return 0;
    const result = await this.model
      .updateMany(
        { _id: { $in: valid.map((id) => new Types.ObjectId(id)) } },
        { $set: { isFallback } },
      )
      .exec();
    return result.modifiedCount ?? 0;
  }

  countByChallengeType(challengeTypeId: string): Promise<number> {
    return this.model
      .countDocuments({
        compatibleChallengeTypeIds: new Types.ObjectId(challengeTypeId),
      })
      .exec();
  }

  async deleteByChallengeType(challengeTypeId: string): Promise<number> {
    const result = await this.model
      .deleteMany({
        compatibleChallengeTypeIds: new Types.ObjectId(challengeTypeId),
      })
      .exec();
    return result.deletedCount ?? 0;
  }

  /** Ready-item counts per challenge type, used by readiness coverage. */
  async readyCountsByChallengeType(
    worldId: string,
  ): Promise<Map<string, number>> {
    const rows = await this.model.aggregate<{
      _id: Types.ObjectId;
      count: number;
    }>([
      {
        $match: {
          worldId: new Types.ObjectId(worldId),
          status: ContentItemStatus.READY,
        },
      },
      { $unwind: '$compatibleChallengeTypeIds' },
      { $group: { _id: '$compatibleChallengeTypeIds', count: { $sum: 1 } } },
    ]);
    return new Map(rows.map((row) => [String(row._id), row.count]));
  }

  /**
   * Ready items per Scope *and* per challenge type.
   *
   * `readyCountsByScope` answers "can this Scope be played at all". It cannot
   * answer the question an admin actually asks — «كم سؤالًا عند هذا التحدي في
   * هذا السكوب؟» — because a Scope with forty ready items may hold none for
   * one of its mechanics, and the board offers that position anyway.
   *
   * An item is counted for every challenge type it is compatible with: one
   * item playable through two mechanics is a question for both, not half a
   * question for each.
   *
   * Keyed `scopeId:challengeTypeId`, so one pass over the collection answers
   * a whole World.
   */
  async readyCountsByScopeAndChallenge(
    worldId: string,
  ): Promise<Map<string, number>> {
    const rows = await this.model.aggregate<{
      _id: { scopeId: Types.ObjectId; challengeTypeId: Types.ObjectId };
      ready: number;
    }>([
      {
        $match: {
          worldId: new Types.ObjectId(worldId),
          status: ContentItemStatus.READY,
        },
      },
      { $unwind: '$compatibleChallengeTypeIds' },
      {
        $group: {
          _id: {
            scopeId: '$scopeId',
            challengeTypeId: '$compatibleChallengeTypeIds',
          },
          ready: { $sum: 1 },
        },
      },
    ]);
    return new Map(
      rows.map((row) => [
        `${String(row._id.scopeId)}:${String(row._id.challengeTypeId)}`,
        row.ready,
      ]),
    );
  }

  async readyCountsByScope(worldId: string): Promise<Map<string, number>> {
    const rows = await this.model.aggregate<{
      _id: Types.ObjectId;
      total: number;
      ready: number;
    }>([
      { $match: { worldId: new Types.ObjectId(worldId) } },
      {
        $group: {
          _id: '$scopeId',
          total: { $sum: 1 },
          ready: {
            $sum: {
              $cond: [{ $eq: ['$status', ContentItemStatus.READY] }, 1, 0],
            },
          },
        },
      },
    ]);
    return new Map(rows.map((row) => [String(row._id), row.ready]));
  }

  private toFilter(query: ContentItemQuery): FilterQuery<ContentItem> {
    const filter: FilterQuery<ContentItem> = {};
    if (query.worldId) filter.worldId = new Types.ObjectId(query.worldId);
    if (query.scopeId) filter.scopeId = new Types.ObjectId(query.scopeId);
    if (query.challengeTypeId) {
      filter.compatibleChallengeTypeIds = new Types.ObjectId(
        query.challengeTypeId,
      );
    }
    if (query.status) filter.status = query.status;
    return filter;
  }
}
