import { describe, expect, it } from "vitest";

import type { World } from "@/features/world-management/types";

import {
  attentionItems,
  READINESS,
  reviewCountLabel,
  summarizeWorlds,
  WORLD_STATUS,
  worldsForList,
} from "./dashboard-summary";

const world = (over: Partial<World> & { ready?: World["readiness"]["readiness"] } = {}) => {
  const { ready = "ready", ...rest } = over;
  return {
    id: "w1",
    name: "عالم الأغاني",
    slug: "songs",
    status: "active",
    sortOrder: 1,
    scopeCount: 5,
    challengeConfigurationCount: 4,
    contentItemCount: 50,
    readiness: { readiness: ready, blockers: [], warnings: [] },
    ...rest,
  } as unknown as World;
};

describe("dashboard numbers", () => {
  it("counts active worlds out of the ones in play, and their content", () => {
    expect(
      summarizeWorlds([
        world(),
        world({ id: "w2", status: "draft", ready: "not_ready", contentItemCount: 0 }),
        world({ id: "w3", ready: "limited", contentItemCount: 10 }),
        world({ id: "w4", status: "archived", ready: "not_ready", contentItemCount: 99 }),
      ]),
    ).toEqual({ active: 2, total: 3, needSetup: 2, contentItems: 60 });
  });

  it("says «+200» when the review list hit its cap", () => {
    expect(reviewCountLabel(12)).toBe("12");
    expect(reviewCountLabel(200)).toBe("+200");
  });

  it("names statuses in Arabic with the agreed tones", () => {
    expect(WORLD_STATUS.active).toEqual({ label: "نشط", tone: "active" });
    expect(WORLD_STATUS.draft).toEqual({ label: "مسودة", tone: "neutral" });
    expect(READINESS.ready.tone).toBe("ready");
    expect(READINESS.not_ready).toEqual({ label: "! غير جاهز", tone: "failed" });
  });
});

describe("what needs attention", () => {
  it("lists unready worlds worst first, then the review queue, each with a link", () => {
    const items = attentionItems(
      [
        world({ id: "ok" }),
        world({ id: "lim", name: "عالم الألغاز", ready: "limited" }),
        world({
          id: "bad",
          name: "عالم الأفلام",
          status: "draft",
          ready: "not_ready",
          scopeCount: 5,
          challengeConfigurationCount: 0,
          contentItemCount: 0,
        }),
        world({ id: "gone", status: "archived", ready: "not_ready" }),
      ],
      12,
    );
    expect(items.map((item) => item.key)).toEqual(["world-bad", "world-lim", "review"]);
    expect(items[0]).toMatchObject({
      title: "عالم الأفلام",
      detail: "0 تحدي · 5 نطاقات · 0 عنصر",
      href: "/admin/worlds",
      action: "كمّل التجهيز",
    });
    expect(items[2]).toMatchObject({
      title: "12 عنصر محتوى جديد",
      href: "/admin/content-engine",
      action: "راجعها",
    });
  });

  it("explains a blocked world by its blockers and skips an empty queue", () => {
    const blocked = world({
      ready: "not_ready",
      readiness: {
        readiness: "not_ready",
        blockers: [{ code: "a", message: "x" }, { code: "b", message: "y" }],
        warnings: [],
      } as unknown as World["readiness"],
    });
    expect(attentionItems([blocked], 0)).toEqual([
      expect.objectContaining({ detail: "فيه 2 أشياء تمنعه يشتغل" }),
    ]);
    expect(attentionItems([world()], undefined)).toEqual([]);
  });

  it("lists worlds active first, then drafts, without archived ones", () => {
    expect(
      worldsForList([
        world({ id: "d", status: "draft", sortOrder: 0 }),
        world({ id: "a2", sortOrder: 2 }),
        world({ id: "x", status: "archived" }),
        world({ id: "a1", sortOrder: 1 }),
      ]).map((w) => w.id),
    ).toEqual(["a1", "a2", "d"]);
  });
});
