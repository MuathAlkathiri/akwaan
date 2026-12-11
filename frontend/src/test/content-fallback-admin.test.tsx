import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * «احتياطي» in the Admin (owner, 2026-12-11).
 *
 * Older and trial questions are kept, not deleted: marked reserve, they are
 * drawn only after an account's fresh questions run out. The owner must be able
 * to find a whole trial batch and mark it from the Admin, without a script.
 */

const mocks = vi.hoisted(() => ({
  items: [] as Array<Record<string, unknown>>,
  setFallback: vi.fn(),
}));

vi.mock("@/components/ui/toast", () => ({ showToast: vi.fn() }));

vi.mock("@/features/world-management/hooks/use-world-content", () => ({
  useScopes: () => ({ data: [{ id: "scope-1", name: "نطاق" }] }),
  useContentItems: () => ({ data: mocks.items, isLoading: false }),
  useDeleteContentItem: () => ({ mutate: vi.fn(), isPending: false }),
  useWorldBoard: () => ({ data: { configurations: [] } }),
  useWorldContentMetadata: () => ({ data: { answerModeCompatibility: [] } }),
  useCreateContentItem: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateContentItem: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useSetContentItemsFallback: () => ({
    mutate: mocks.setFallback,
    isPending: false,
  }),
}));

import { ContentItemSection } from "@/features/world-management/components/content-items/content-item-section";

const item = (id: string, createdAt: string, isFallback = false) => ({
  id,
  scopeId: "scope-1",
  worldId: "world-1",
  prompt: { ar: `سؤال ${id}` },
  compatibleChallengeTypeIds: ["ct-ryo"],
  answerPayload: { mode: "multiple_choice", options: [] },
  isReusableAcrossSessions: false,
  ...(isFallback ? { isFallback: true } : {}),
  createdAt,
  status: "ready",
  readiness: { readiness: "ready", blockers: [], warnings: [] },
  compatibleFamilies: [],
});

const prompts = () =>
  screen
    .getAllByText(/^سؤال /)
    .map((node) => node.textContent)
    .sort();
const controls = () => within(screen.getByTestId("fallback-controls"));

beforeEach(() => {
  mocks.setFallback.mockReset();
  mocks.items = [
    item("old-1", "2026-11-20T10:00:00.000Z"),
    item("old-2", "2026-11-25T10:00:00.000Z", true),
    item("new-1", "2026-12-09T10:00:00.000Z"),
  ];
});

describe("«احتياطي» in the Admin", () => {
  it("labels reserve questions and counts both kinds", () => {
    render(<ContentItemSection worldId="world-1" />);
    expect(screen.getAllByTestId("fallback-badge")).toHaveLength(1);
    expect(controls().getByRole("button", { name: "أساسي (2)" })).toBeTruthy();
    expect(
      controls().getByRole("button", { name: "احتياطي (1)" }),
    ).toBeTruthy();
  });

  it("filters to reserve or fresh questions", () => {
    render(<ContentItemSection worldId="world-1" />);
    fireEvent.click(controls().getByRole("button", { name: "احتياطي (1)" }));
    expect(prompts()).toEqual(["سؤال old-2"]);
    fireEvent.click(controls().getByRole("button", { name: "أساسي (2)" }));
    expect(prompts()).toEqual(["سؤال new-1", "سؤال old-1"]);
  });

  it("finds older questions by the date they were added", () => {
    render(<ContentItemSection worldId="world-1" />);
    fireEvent.change(controls().getByLabelText("أُضيف قبل تاريخ"), {
      target: { value: "2026-12-01" },
    });
    expect(prompts()).toEqual(["سؤال old-1", "سؤال old-2"]);
  });

  it("switches one question with its own button", () => {
    render(<ContentItemSection worldId="world-1" />);
    fireEvent.click(
      screen.getAllByRole("button", { name: "اجعله احتياطياً" })[0],
    );
    expect(mocks.setFallback).toHaveBeenCalledWith(
      { itemIds: [expect.any(String)], isFallback: true },
      expect.anything(),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "أرجعه سؤالاً أساسياً" }),
    );
    expect(mocks.setFallback).toHaveBeenLastCalledWith(
      { itemIds: ["old-2"], isFallback: false },
      expect.anything(),
    );
  });

  it("marks a whole filtered batch as reserve at once", () => {
    render(<ContentItemSection worldId="world-1" />);
    fireEvent.change(controls().getByLabelText("أُضيف قبل تاريخ"), {
      target: { value: "2026-12-01" },
    });
    fireEvent.click(controls().getByRole("button", { name: "تحديد" }));
    fireEvent.click(
      controls().getByRole("button", { name: "حدّد الظاهر (2)" }),
    );
    fireEvent.click(
      controls().getByRole("button", { name: "اجعل المحدد احتياطي (2)" }),
    );
    const [payload] = mocks.setFallback.mock.calls[0];
    expect(payload.isFallback).toBe(true);
    expect([...payload.itemIds].sort()).toEqual(["old-1", "old-2"]);
  });
});
