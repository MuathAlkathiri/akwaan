import type { AdminStatusTone } from "@/components/admin";
import type {
  ContentReadiness,
  World,
  WorldContentStatus,
} from "@/features/world-management/types";

/**
 * What the dashboard can honestly say, from the three lists it already has:
 * users, worlds (with their readiness report) and the review queue. Nothing
 * here asks the server for a number it does not keep.
 */

export const WORLD_STATUS: Record<WorldContentStatus, { label: string; tone: AdminStatusTone }> = {
  active: { label: "نشط", tone: "active" },
  draft: { label: "مسودة", tone: "neutral" },
  archived: { label: "مؤرشف", tone: "neutral" },
};

export const READINESS: Record<ContentReadiness, { label: string; tone: AdminStatusTone }> = {
  ready: { label: "✓ جاهز", tone: "ready" },
  limited: { label: "محدود", tone: "pending" },
  not_ready: { label: "! غير جاهز", tone: "failed" },
};

/** The review list stops at 200, so 200 means «at least 200». */
export const REVIEW_LIST_CAP = 200;

export const reviewCountLabel = (count: number) =>
  count >= REVIEW_LIST_CAP ? `+${REVIEW_LIST_CAP}` : String(count);

export interface WorldsSummary {
  active: number;
  total: number;
  /** Worlds in play (not archived) that are not fully ready. */
  needSetup: number;
  contentItems: number;
}

const live = (world: World) => world.status !== "archived";

export function summarizeWorlds(worlds: World[]): WorldsSummary {
  const inPlay = worlds.filter(live);
  return {
    active: worlds.filter((world) => world.status === "active").length,
    total: inPlay.length,
    needSetup: inPlay.filter((world) => world.readiness.readiness !== "ready").length,
    contentItems: inPlay.reduce((sum, world) => sum + world.contentItemCount, 0),
  };
}

export interface AttentionItem {
  key: string;
  chip: { label: string; tone: AdminStatusTone };
  title: string;
  detail: string;
  href: string;
  action: string;
}

/** «0 تحدي · 5 نطاقات · 0 عنصر», or the first blocker when there is one. */
function worldDetail(world: World) {
  const blockers = world.readiness.blockers.length;
  if (blockers > 0) {
    return blockers === 1 ? "فيه شي واحد يمنعه يشتغل" : `فيه ${blockers} أشياء تمنعه يشتغل`;
  }
  return `${world.challengeConfigurationCount} تحدي · ${world.scopeCount} نطاقات · ${world.contentItemCount} عنصر`;
}

/** Worlds that are not ready first (the worst first), then the review queue. */
export function attentionItems(worlds: World[], awaitingReview: number | undefined) {
  const order: Record<ContentReadiness, number> = { not_ready: 0, limited: 1, ready: 2 };
  const items: AttentionItem[] = worlds
    .filter((world) => live(world) && world.readiness.readiness !== "ready")
    .sort((a, b) => order[a.readiness.readiness] - order[b.readiness.readiness])
    .map((world) => ({
      key: `world-${world.id}`,
      chip: READINESS[world.readiness.readiness],
      title: world.name,
      detail: worldDetail(world),
      href: "/admin/worlds",
      action: "كمّل التجهيز",
    }));
  if (awaitingReview) {
    items.push({
      key: "review",
      chip: { label: "! مراجعة", tone: "pending" },
      title: `${reviewCountLabel(awaitingReview)} عنصر محتوى جديد`,
      detail: "من محرّك المحتوى، بانتظار موافقتك",
      href: "/admin/content-engine",
      action: "راجعها",
    });
  }
  return items;
}

/** Active first, then by the order the worlds page uses. */
export function worldsForList(worlds: World[]) {
  const rank: Record<WorldContentStatus, number> = { active: 0, draft: 1, archived: 2 };
  return worlds
    .filter(live)
    .sort((a, b) => rank[a.status] - rank[b.status] || a.sortOrder - b.sortOrder);
}
