import { describe, expect, it } from "vitest";

import type { EngineAuthoringOptions } from "@/features/content-engine-review/api";
import {
  EMPTY_ENGINE_NAMES,
  MISSING_DISPLAY_NAME,
  batchKeys,
  batchTitle,
  buildEngineNames,
} from "@/features/content-engine-review/engine-names";

const options = {
  worlds: [
    {
      worldKey: "anime",
      name: "عالم الأنمي",
      scopes: [{ scopeKey: "attack-on-titan", worldKey: "anime", name: "هجوم العمالقة" }],
    },
    { worldKey: "football", name: null, scopes: [] },
  ],
  scopes: [{ scopeKey: "world-cup", worldKey: "football", name: "كأس العالم" }],
  mechanics: [
    { mechanicKey: "read-your-opponent", aliases: ["ryo"], name: "اقرأ خصمك" },
    { mechanicKey: "bomb", aliases: [], name: null },
  ],
} as unknown as EngineAuthoringOptions;

describe("engine names", () => {
  const names = buildEngineNames(options);

  it("names Worlds, Scopes and mechanics in Arabic, aliases included", () => {
    expect(names.world("anime")).toBe("عالم الأنمي");
    expect(names.scope("attack-on-titan", "anime")).toBe("هجوم العمالقة");
    expect(names.scope("world-cup")).toBe("كأس العالم");
    expect(names.mechanic("read-your-opponent")).toBe("اقرأ خصمك");
    expect(names.mechanic("ryo")).toBe("اقرأ خصمك");
  });

  it("lists every World and each World's Scopes for the filters", () => {
    expect(names.worlds).toEqual([
      { key: "anime", name: "عالم الأنمي" },
      { key: "football", name: MISSING_DISPLAY_NAME },
    ]);
    expect(names.scopesOf("football")).toEqual([{ key: "world-cup", name: "كأس العالم" }]);
    expect(names.scopesOf("")).toEqual([]);
  });

  it("marks a listed World or Scope with no display name instead of using its key", () => {
    expect(MISSING_DISPLAY_NAME).toBe("⚠️ بلا اسم معروض");
    expect(names.world("football")).toBe(MISSING_DISPLAY_NAME);
    const unnamedScope = buildEngineNames({
      worlds: [{ worldKey: "w", name: "عالم", scopes: [{ scopeKey: "s", worldKey: "w", name: null }] }],
      scopes: [],
      mechanics: [],
    } as unknown as EngineAuthoringOptions);
    expect(unnamedScope.scope("s", "w")).toBe(MISSING_DISPLAY_NAME);
    expect(unnamedScope.scopesOf("w")).toEqual([{ key: "s", name: MISSING_DISPLAY_NAME }]);
  });

  it("returns nothing for a key the engine does not list, never the raw key", () => {
    expect(names.world("unknown-world")).toBeNull();
    expect(names.mechanic("bomb")).toBeNull();
    expect(names.scope(undefined)).toBeNull();
    expect(EMPTY_ENGINE_NAMES.world("anime")).toBeNull();
  });

  it("titles a batch as «النطاق · المكانيكا» and keeps the keys for technical details", () => {
    const target = { worldKey: "football", scopeKey: "world-cup", mechanicKey: "ryo" };
    expect(batchTitle(names, target)).toBe("كأس العالم · اقرأ خصمك");
    expect(batchTitle(names, { worldKey: "x", scopeKey: "y", mechanicKey: "bomb" })).toBeNull();
    expect(batchKeys(target)).toBe("football / world-cup · ryo");
  });
});

describe("who acted on a batch", () => {
  it("calls the reader «أنت», others by email, and never shows a bare id", async () => {
    const { operatorLabel } = await import("@/features/content-engine-review/jobs-history-panel");
    expect(operatorLabel("admin-1", "a@x.test", { id: "admin-1" })).toBe("أنت");
    expect(operatorLabel("admin-2", "b@x.test", { id: "admin-1" })).toBe("b@x.test");
    expect(operatorLabel("admin-2", null, { id: "admin-1" })).toBe("أدمن");
    expect(operatorLabel(null, null, null)).toBe("—");
    expect(operatorLabel("autopilot", "autopilot", { id: "admin-1" })).toBe("تلقائي");
  });
});

describe("engine request errors", () => {
  it("shows the Arabic fallback instead of axios's English wording", async () => {
    const { extractApiError } = await import("@/features/content-engine-review/job-status-helpers");
    const err = Object.assign(new Error("Request failed with status code 503"), {
      response: { status: 503, data: {} },
    });
    expect(extractApiError(err, "فشل الفحص المسبق").message).toBe("فشل الفحص المسبق");
    const server = { response: { status: 409, data: { message: "الدفعة موجودة" } } };
    expect(extractApiError(server, "x").message).toBe("الدفعة موجودة");
  });
});

describe("engine blockers", () => {
  it("turns a blocker code into one Arabic sentence with the fix", async () => {
    const { engineBlockerSentence } = await import("@/features/content-engine-review/engine-blockers");
    const pricing = engineBlockerSentence(
      "PRICING_NOT_CONFIGURED",
      "PRICING_NOT_CONFIGURED: no rate configured for model x",
    );
    expect(pricing).toContain("سعر النموذج غير معروف");
    expect(pricing).not.toMatch(/[A-Z_]{4,}/);
    expect(engineBlockerSentence("LIVE_PROVIDER_DISABLED")).toContain("فعّل المزوّد الحي");
  });

  it("keeps an Arabic server reason and never shows an unknown English one", async () => {
    const { engineBlockerSentence } = await import("@/features/content-engine-review/engine-blockers");
    expect(engineBlockerSentence("SOMETHING_NEW", "الميزانية غير كافية")).toBe("الميزانية غير كافية");
    const unknown = engineBlockerSentence("SOMETHING_NEW", "Something broke");
    expect(unknown).not.toContain("Something");
    expect(unknown).toContain("تفاصيل تقنية");
  });

  it("adds the cost to the generate button only when there is a cost", async () => {
    const { costSuffix } = await import("@/features/content-engine-review/engine-blockers");
    expect(costSuffix(0.8)).toBe(" — 0.8 ر.س");
    expect(costSuffix(0)).toBe("");
    expect(costSuffix(undefined)).toBe("");
    expect(costSuffix(Number.NaN)).toBe("");
  });
});
