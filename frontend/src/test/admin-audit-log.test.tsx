import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { AuditRow } from "@/features/audit-log/api";
import {
  actionLabel,
  deletionSummary,
  failureLabel,
  outcomeChip,
  targetLabel,
} from "@/features/audit-log/model";

const row = (patch: Partial<AuditRow> = {}): AuditRow => ({
  id: "r1",
  at: "2026-12-04T09:00:00Z",
  actor: { id: "a1", email: "admin@x.invalid", name: "معاذ" },
  source: "action",
  action: "ContentEngineReviewController.approve",
  label: "اعتمد سؤال",
  area: "engine",
  outcome: "ok",
  status: null,
  method: "POST",
  route: "/admin/content-engine/candidates/:candidateId/approve",
  params: { candidateId: "c1" },
  deletion: null,
  ...patch,
});

const state = vi.hoisted(() => ({ pages: [] as unknown[] }));

vi.mock("@/features/audit-log/api", () => ({
  useAuditLog: () => ({
    isPending: false,
    isError: false,
    hasNextPage: false,
    refetch: vi.fn(),
    data: { pages: state.pages },
  }),
}));
vi.mock("@/features/world-management/hooks/use-world-content", () => ({
  useWorlds: () => ({ data: [{ id: "w1", name: "الأنمي" }] }),
}));

import { AuditLogScreen } from "@/features/audit-log/audit-log-screen";

describe("audit log model", () => {
  it("says an unnamed action as such, never its key", () => {
    expect(actionLabel(row())).toBe("اعتمد سؤال");
    expect(actionLabel(row({ label: null }))).toBe("سوّى عملية ما لها اسم بعد");
  });

  it("says why a write failed in words", () => {
    expect(failureLabel(404)).toBe("الشي مو موجود");
    expect(failureLabel(503)).toBe("خطأ في الخادم");
    expect(failureLabel(418)).toBe("فشلت");
    expect(outcomeChip(row({ outcome: "failed", status: 403 }))).toEqual({
      label: "! ما عنده صلاحية",
      tone: "failed",
    });
    expect(outcomeChip(row()).tone).toBe("ready");
  });

  it("sums what went with a deletion, in Western digits", () => {
    expect(
      deletionSummary({
        scopesDeleted: 3,
        contentItemsDeleted: 340,
        "engine.candidates": 12,
      }),
    ).toBe("راح معه: 3 نطاق · 340 سؤال · 12 سجل ثاني");
    expect(deletionSummary({})).toBeNull();
  });

  it("names the World in the URL, or says it is gone", () => {
    const names = (id: string) => (id === "w1" ? "الأنمي" : undefined);
    expect(targetLabel(row({ params: { worldId: "w1" } }), names)).toBe(
      "في الأنمي",
    );
    expect(targetLabel(row({ params: { worldId: "w9" } }), names)).toBe(
      "في عالم محذوف",
    );
    expect(targetLabel(row({ params: { code: "EID" } }), names)).toBe(
      "الكود EID",
    );
    expect(targetLabel(row(), names)).toBeNull();
  });
});

describe("AuditLogScreen", () => {
  it("reads each row as a sentence, with the ids folded away", () => {
    state.pages = [
      {
        nextBefore: null,
        actors: [
          { id: "a1", email: "admin@x.invalid", name: "معاذ" },
          { id: "a2", email: "other@x.invalid", name: "" },
        ],
        rows: [
          row({
            params: { worldId: "w1", scopeId: "s1" },
            label: "عدّل نطاق",
            area: "content",
          }),
          row({
            id: "d1",
            source: "deletion",
            label: "حذف نطاق نهائيًا",
            params: {},
            method: null,
            route: null,
            deletion: {
              operation: "permanent_delete",
              entity: { kind: "scope", id: "s2", name: "الدوري السعودي" },
              counts: { contentItemsDeleted: 12 },
            },
          }),
          row({
            id: "r3",
            label: "أضاف مباريات لحساب",
            params: { accountId: "u1" },
            outcome: "failed",
            status: 400,
          }),
        ],
      },
    ];
    render(<AuditLogScreen />);
    const table = screen.getByTestId("audit-log");
    expect(within(table).getByText("عدّل نطاق", { exact: false })).toBeTruthy();
    expect(within(table).getByText("في الأنمي")).toBeTruthy();
    expect(within(table).getByText("الدوري السعودي")).toBeTruthy();
    expect(within(table).getByText("راح معه: 12 سؤال")).toBeTruthy();
    // Once in its column, once under the sentence for phones.
    expect(within(table).getAllByText("! الطلب ما كان صحيح").length).toBeGreaterThan(0);
    expect(
      within(table)
        .getByRole("link", { name: "افتح الحساب" })
        .getAttribute("href"),
    ).toBe("/admin/accounts/u1");
    // The admin filter appears once there is more than one admin, by name or email.
    expect(
      within(screen.getByTestId("audit-actor")).getByText("other@x.invalid"),
    ).toBeTruthy();
  });
});
