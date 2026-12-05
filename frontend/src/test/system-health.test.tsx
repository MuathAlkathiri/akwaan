import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { AdminOverview } from "@/features/dashboard/overview";
import type { SystemHealth } from "@/features/system-health/api";
import {
  healthChecks,
  overallState,
  sinceLabel,
} from "@/features/system-health/model";

const NOW = new Date("2026-12-04T12:00:00Z");

const health = (patch: Partial<SystemHealth> = {}): SystemHealth => ({
  checkedAt: NOW.toISOString(),
  server: { commit: "abc1234", startedAt: "2026-12-04T09:00:00Z" },
  database: { ok: true, pingMs: 4 },
  payments: {
    secretKeyConfigured: true,
    webhookSecretConfigured: true,
    lastPaidAt: "2026-12-04T11:00:00Z",
  },
  play: { lastMatchStartedAt: "2026-12-04T11:50:00Z" },
  ...patch,
});

const overview = (
  patch: { stuck?: number; failedJobs7?: number; unfinished7?: number } = {},
) =>
  ({
    sales: { unfinished7: patch.unfinished7 ?? 0 },
    matches: { stuck: patch.stuck ?? 0, activeNow: 2 },
    engine: { failedJobs7: patch.failedJobs7 ?? 0 },
  }) as unknown as AdminOverview;

const ready = { submissionReady: true, blockedCode: null, blockedReason: null };
const read = <T,>(data: T | undefined, failed = false) => ({ data, failed });

describe("system health checks", () => {
  it("says every part is working, in words", () => {
    const checks = healthChecks(
      {
        health: read(health()),
        overview: read(overview()),
        engine: read(ready),
      },
      NOW,
    );
    expect(checks.map((check) => check.state)).toEqual([
      "ok",
      "ok",
      "ok",
      "ok",
    ]);
    expect(checks[0].lines).toEqual([
      "الخادم شغّال من 3 ساعات",
      "قاعدة البيانات ترد خلال 4 مللي ثانية",
    ]);
    expect(checks[2].lines[1]).toBe("آخر دفعة نجحت: قبل ساعة");
    expect(checks[3].lines).toEqual([
      "2 مباراة شغّالة الحين",
      "آخر مباراة بدأت: قبل 10 دقيقة",
    ]);
    expect(overallState(checks)).toBe("ok");
  });

  it("flags a missing payment key and a stopped engine, with the reason", () => {
    const checks = healthChecks(
      {
        health: read(
          health({
            payments: {
              secretKeyConfigured: true,
              webhookSecretConfigured: false,
              lastPaidAt: null,
            },
          }),
        ),
        overview: read(overview({ stuck: 1 })),
        engine: read({
          submissionReady: false,
          blockedCode: "ENGINE_DISABLED",
          blockedReason: "x",
        }),
      },
      NOW,
    );
    const [, engine, payments, play] = checks;
    expect(engine.state).toBe("fail");
    expect(engine.lines[0]).toContain("المحرك متوقف");
    expect(payments.state).toBe("fail");
    expect(payments.lines[0]).toBe(
      "ناقص: مفتاح تأكيد الدفعات. ضيفه في إعدادات الخادم",
    );
    expect(payments.lines[1]).toBe("آخر دفعة نجحت: ما فيه دفعات لين الحين");
    expect(play.state).toBe("fail");
    expect(play.href).toBe("/admin/matches?filter=stuck");
    expect(overallState(checks)).toBe("fail");
  });

  it("warns on failed batches without calling the engine down", () => {
    const [, engine] = healthChecks(
      {
        health: read(health()),
        overview: read(overview({ failedJobs7: 2 })),
        engine: read(ready),
      },
      NOW,
    );
    expect(engine.state).toBe("warn");
    expect(engine.lines[1]).toBe("2 دفعة فشلت آخر 7 أيام");
  });

  it("calls an unanswered server a failure, and never shows a reassuring zero", () => {
    const checks = healthChecks(
      {
        health: read(undefined, true),
        overview: read(undefined, true),
        engine: read(undefined),
      },
      NOW,
    );
    expect(checks[0].state).toBe("fail");
    expect(checks.slice(1).map((check) => check.state)).toEqual([
      "unknown",
      "unknown",
      "unknown",
    ]);
  });

  it("says a moment ago as «الحين»", () => {
    expect(sinceLabel("2026-12-04T11:59:40Z", NOW, "—")).toBe("الحين");
    expect(sinceLabel(null, NOW, "أبد")).toBe("أبد");
  });
});

vi.mock("@/features/system-health/api", () => ({
  useSystemHealth: () => ({ data: health(), isError: false, refetch: vi.fn() }),
  useEngineReadiness: () => ({ data: ready, isError: false, refetch: vi.fn() }),
}));
vi.mock("@/features/dashboard/overview", async (original) => ({
  ...(await original<typeof import("@/features/dashboard/overview")>()),
  useAdminOverview: () => ({
    data: overview({ unfinished7: 3 }),
    isError: false,
    refetch: vi.fn(),
  }),
}));

import { SystemHealthScreen } from "@/features/system-health/system-health-screen";

describe("SystemHealthScreen", () => {
  it("leads with one verdict, then a card per part with a way to fix it", () => {
    render(<SystemHealthScreen />);
    expect(
      within(screen.getByTestId("health-overall")).getByText("كل شي شغّال"),
    ).toBeTruthy();
    const payments = screen.getByTestId("health-payments");
    expect(
      within(payments).getByText("3 طلب ما اكتمل دفعه آخر 7 أيام"),
    ).toBeTruthy();
    expect(
      within(payments)
        .getByRole("link", { name: "افتح الصفحة" })
        .getAttribute("href"),
    ).toBe("/admin/sales");
    // The commit is technical: folded away, not in a card.
    expect(
      within(screen.getByTestId("health-checks")).queryByText("abc1234"),
    ).toBeNull();
  });
});
