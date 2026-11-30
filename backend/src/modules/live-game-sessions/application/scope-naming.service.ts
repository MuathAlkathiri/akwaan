import { Injectable } from '@nestjs/common';
import { ContentItemRepository } from '../../world-content/persistence/content-item.repository';
import { ScopeRepository } from '../../world-content/persistence/scope.repository';

/**
 * Names the Scope behind each question a runtime will play.
 *
 * Its own service, and not a lookup inside `CreateGameplayRuntime`, because
 * that is the generic path every runtime is born through and knows nothing
 * about content. The architecture spec says as much: world-content is reached
 * only from named integration edges, and this is one.
 *
 * Asked once, at launch. The snapshot every surface reads is synchronous and
 * touches no database, and the Scope badge has to say which Scope *this*
 * question came from — which changes from question to question inside one
 * challenge. A lookup is free here and impossible there.
 */
@Injectable()
export class ScopeNamingService {
  constructor(
    private readonly items: ContentItemRepository,
    private readonly scopes: ScopeRepository,
  ) {}

  /**
   * The public Scope name of each item, by item id.
   *
   * Public names only: this ends up on a snapshot a player's phone reads, and
   * a Scope's description and image are not the phone's business.
   *
   * Nothing here can fail a launch. A missing item, a Scope since deleted, a
   * database that will not answer — each costs a badge on a card, never a
   * match, so the whole thing returns an empty map rather than throwing.
   */
  async nameByItemId(
    itemIds: readonly string[],
    worldId: string | undefined,
  ): Promise<Record<string, string>> {
    if (!itemIds.length || !worldId) return {};
    try {
      const [items, scopes] = await Promise.all([
        this.items.findByIds([...new Set(itemIds)]),
        this.scopes.listByWorld(worldId),
      ]);
      const nameByScope = new Map<string, string>(
        scopes.map((scope) => [String(scope._id), String(scope.name)]),
      );
      const named: Record<string, string> = {};
      for (const item of items) {
        const name = nameByScope.get(String(item.scopeId));
        if (name) named[String(item._id)] = name;
      }
      return named;
    } catch {
      return {};
    }
  }
}
