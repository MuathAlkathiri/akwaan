import { Injectable, Logger } from '@nestjs/common';
import {
  buildQassaAtharDataset,
  QassaAtharContentDataset,
  QassaAtharContentRecord,
} from '../../live-game-sessions/domain/qassa-athar-content';
import { QASSA_ATHAR_SLUG } from '../domain/world-content.constants';
import { ChallengeTypeRepository } from '../persistence/challenge-type.repository';
import { ContentItemRepository } from '../persistence/content-item.repository';
import { ScopeRepository } from '../persistence/scope.repository';
import { ContentItem } from '../schemas/content-item.schema';

/** Far above any real animal list; a guard, not a page size. */
export const QASSA_ATHAR_CATALOG_CEILING = 2_000;

/** One published item, reduced to what «خمّن المخفي» reads. */
export function qassaAtharRecordOf(
  item: Pick<
    ContentItem,
    'prompt' | 'answerPayload' | 'mechanicPayload' | 'scopeId'
  > & { _id?: unknown; id?: unknown },
  scopeSlug: string,
): QassaAtharContentRecord {
  const accepted = (item.answerPayload as { acceptedAnswers?: unknown })
    ?.acceptedAnswers;
  return {
    contentItemId: String(item._id ?? item.id),
    nameAr:
      typeof (item.prompt as { ar?: unknown } | undefined)?.ar === 'string'
        ? (item.prompt as { ar: string }).ar
        : '',
    acceptedAnswers: Array.isArray(accepted)
      ? accepted.filter(
          (answer): answer is string => typeof answer === 'string',
        )
      : [],
    scopeSlug,
    mechanicPayload: item.mechanicPayload,
  };
}

/**
 * The «خمّن المخفي» animal list, read from published content (D-138).
 *
 * The one place the list is assembled from the database: the launcher, the
 * runtime's start and the explainer editor all read it here, so they cannot
 * disagree about which animals exist.
 */
@Injectable()
export class QassaAtharCatalogService {
  private readonly logger = new Logger(QassaAtharCatalogService.name);

  constructor(
    private readonly challengeTypes: ChallengeTypeRepository,
    private readonly items: ContentItemRepository,
    private readonly scopes: ScopeRepository,
  ) {}

  /**
   * The playable list of one World, or of every World when `worldId` is
   * omitted (the explainer belongs to the mechanic, not to a World).
   */
  async load(
    input: { worldId?: string } = {},
  ): Promise<QassaAtharContentDataset> {
    const catalog = buildQassaAtharDataset(await this.records(input));
    if (catalog.excluded.length) {
      // Review should have stopped these; the launch plays on without them.
      this.logger.warn({
        event: 'qassa_athar_items_excluded',
        worldId: input.worldId ?? null,
        excluded: catalog.excluded,
      });
    }
    return catalog;
  }

  /**
   * Why publishing `record` would break its World's list, or an empty array:
   * a twin in every column, a name another animal already answers to, a
   * repeated id, or a number the table would print like another (D-136).
   */
  async conflictsFor(
    record: QassaAtharContentRecord,
    worldId: string,
  ): Promise<string[]> {
    const others = (await this.records({ worldId })).filter(
      (other) => other.contentItemId !== record.contentItemId,
    );
    return buildQassaAtharDataset([...others, record])
      .excluded.filter((entry) => entry.contentItemId === record.contentItemId)
      .map((entry) => entry.reason);
  }

  private async records(input: {
    worldId?: string;
  }): Promise<QassaAtharContentRecord[]> {
    const mechanic = await this.challengeTypes.findBySlug(QASSA_ATHAR_SLUG);
    if (!mechanic) return [];
    const documents = await this.items.listReadyForChallengeType({
      challengeTypeId: String(mechanic._id),
      worldId: input.worldId,
      limit: QASSA_ATHAR_CATALOG_CEILING,
    });
    const scopeIds = [
      ...new Set(documents.map((document) => String(document.scopeId))),
    ];
    const slugById = new Map(
      (scopeIds.length ? await this.scopes.findByIds(scopeIds) : []).map(
        (scope) => [String(scope._id), scope.slug],
      ),
    );
    return documents.map((document) =>
      qassaAtharRecordOf(
        document,
        slugById.get(String(document.scopeId)) ?? '',
      ),
    );
  }
}
