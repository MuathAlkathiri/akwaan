import { describe, expect, it } from "vitest";

import type { EngineAuthoringOptions } from "@/features/content-engine-review/api";
import {
  EMPTY_ENGINE_NAMES,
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

  it("lists named Worlds and each World's Scopes for the filters", () => {
    expect(names.worlds).toEqual([{ key: "anime", name: "عالم الأنمي" }]);
    expect(names.scopesOf("football")).toEqual([{ key: "world-cup", name: "كأس العالم" }]);
    expect(names.scopesOf("")).toEqual([]);
  });

  it("returns nothing for a key it cannot name, never the raw key", () => {
    expect(names.world("football")).toBeNull();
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
