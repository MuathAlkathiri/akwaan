import { fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  get: vi.fn(() => new Promise(() => undefined)),
  board: { configurations: [] as unknown[], board: { blockers: [], warnings: [] } },
}));

vi.mock("@/components/ui/toast", () => ({ showToast: vi.fn() }));
vi.mock("@/lib/api/client", () => ({
  default: { get: mocks.get, post: vi.fn(), delete: vi.fn(), patch: vi.fn() },
}));
vi.mock("@/features/world-management/hooks/use-world-content", () => ({
  useWorldBoard: () => ({ data: mocks.board, isLoading: false }),
  useWorldContentMetadata: () => ({
    data: {
      boardSlotCount: 4,
      slots: ["slot_1", "slot_2", "slot_3", "slot_4"].map((key) => ({ key })),
    },
  }),
  useChallengeTypes: () => ({ data: [], isLoading: false }),
  useCreateWorldChallengeConfiguration: () => ({ mutateAsync: vi.fn() }),
  useUpdateWorldChallengeConfiguration: () => ({ mutateAsync: vi.fn() }),
  useCreateWorld: () => ({ mutateAsync: vi.fn() }),
  useUpdateWorld: () => ({ mutateAsync: vi.fn() }),
  useWorldQuestionFallback: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

import { WorldSidebar } from "@/features/world-management/components/worlds/world-sidebar";
import { WorldHeader } from "@/features/world-management/components/worlds/world-header";
import { worldInitial } from "@/features/world-management/components/worlds/world-avatar";
import {
  EntityFormDialog,
  EntityFormSubmit,
  useEntityFormId,
} from "@/features/world-management/components/shared/entity-form-dialog";
import { ReadinessBadge, ReadinessChecklist } from "@/features/world-management/components/shared";
import { BoardSection } from "@/features/world-management/components/world-challenge-configurations/board-section";
import { ChallengeTypeTable } from "@/features/world-management/components/challenge-types/challenge-type-card";
import type { ChallengeType, World } from "@/features/world-management/types";

const wrap = (ui: ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      {ui}
    </QueryClientProvider>,
  );

const world = (over: Partial<World> = {}) =>
  ({
    id: "w1",
    name: "عالم الأغاني",
    slug: "songs",
    status: "active",
    sortOrder: 1,
    scopeCount: 4,
    challengeConfigurationCount: 4,
    contentItemCount: 50,
    readiness: {
      readiness: "ready",
      blockers: [],
      warnings: [],
      board: { slots: [], blockers: [], warnings: [] },
      scopeCompatibility: [],
      boardReady: true,
      hasRelationalChallenge: true,
    },
    ...over,
  }) as unknown as World;

describe("the worlds list", () => {
  it("selects on click and keeps edit and delete off the rows", () => {
    const onSelect = vi.fn();
    wrap(
      <WorldSidebar
        worlds={[world(), world({ id: "w2", name: "عالم الأفلام", status: "draft" })]}
        isLoading={false}
        selectedWorldId="w1"
        onSelect={onSelect}
      />,
    );
    expect(screen.getByRole("button", { name: /عالم الأغاني/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.queryByRole("button", { name: /حذف/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /تعديل/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /عالم الأفلام/ }));
    expect(onSelect).toHaveBeenCalledWith("w2");
    expect(screen.getByRole("button", { name: "+ عالم" })).toBeInTheDocument();
  });

  it("draws a World without a picture by the word that names it", () => {
    expect(worldInitial("عالم الأغاني")).toBe("أ");
    expect(worldInitial("عالم كرة القدم")).toBe("ك");
    expect(worldInitial("الألعاب الإلكترونية")).toBe("أ");
    expect(worldInitial("انمي")).toBe("ا");
  });
});

describe("the World's detail header", () => {
  it("deletes from the header, in coral, through the same deletion dialog", async () => {
    wrap(<WorldHeader world={world()} />);
    const remove = screen.getByRole("button", { name: "حذف عالم الأغاني" });
    expect(remove.className).toContain("bg-brand-coral");
    fireEvent.click(remove);
    expect(await screen.findByTestId("permanent-deletion-dialog")).toBeInTheDocument();
    expect(mocks.get).toHaveBeenCalledWith(expect.stringContaining("/admin/worlds/w1/deletion-preview"));
  });
});

function DemoForm({ onSubmit }: { onSubmit: () => void }) {
  const formId = useEntityFormId();
  return (
    <form
      id={formId}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <input aria-label="الاسم" />
      <EntityFormSubmit>حفظ</EntityFormSubmit>
    </form>
  );
}

describe("every form opens in the side drawer", () => {
  it("puts the form's save button in the fixed footer, and it still submits", () => {
    const onSubmit = vi.fn();
    render(
      <EntityFormDialog open onOpenChange={vi.fn()} title="تعديل العالم" subject="عالم الأغاني">
        <DemoForm onSubmit={onSubmit} />
      </EntityFormDialog>,
    );
    const drawer = screen.getByRole("dialog", { name: "تعديل العالم" });
    expect(drawer).toHaveAccessibleDescription("عالم الأغاني");
    const save = within(drawer).getByRole("button", { name: "حفظ" });
    expect(save.closest("footer")).not.toBeNull();
    expect(within(drawer).getByTestId("admin-drawer-body")).not.toContainElement(save);
    fireEvent.click(save);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("keeps the plain button when a form is used outside the drawer", () => {
    render(<DemoForm onSubmit={vi.fn()} />);
    expect(screen.getByRole("button", { name: "حفظ" })).toHaveAttribute("type", "submit");
  });
});

describe("assigning a board position", () => {
  it("offers four slot buttons, the taken ones disabled and naming what holds them", () => {
    const taken = (slotKey: string, name: string) => ({
      id: `cfg-${slotKey}`,
      slotKey,
      effectiveName: name,
      challengeTypeId: `ct-${slotKey}`,
      isEnabled: true,
      sortOrder: 0,
      challengeType: {
        id: `ct-${slotKey}`,
        name,
        family: "signature",
        answerMode: "match",
        defaultPresentation: { timerSeconds: 30 },
      },
    });
    mocks.board = {
      configurations: [taken("slot_1", "القنبلة"), taken("slot_3", "مين أقرب"), taken("slot_4", "ركّبها")],
      board: { blockers: [], warnings: [] },
    };
    wrap(<BoardSection worldId="w1" />);
    fireEvent.click(screen.getByTestId("assign-slot-slot_2"));

    const slots = within(screen.getByRole("group", { name: "الموضع في اللوحة" })).getAllByRole(
      "button",
    );
    expect(slots).toHaveLength(4);
    expect(slots[0]).toBeDisabled();
    expect(slots[0]).toHaveTextContent("القنبلة");
    expect(slots[1]).toBeEnabled();
    expect(slots[1]).toHaveAttribute("aria-pressed", "true");
  });
});

describe("readiness in fills, never coloured text", () => {
  it("wears mint for ready and coral for not ready", () => {
    render(
      <>
        <ReadinessBadge readiness="ready" />
        <ReadinessBadge readiness="not_ready" />
      </>,
    );
    expect(screen.getByText("✓ جاهز")).toHaveAttribute("data-tone", "ready");
    expect(screen.getByText("! غير جاهز")).toHaveAttribute("data-tone", "failed");
  });

  it("marks checklist items with filled discs instead of green or red text", () => {
    const { container } = render(
      <ReadinessChecklist
        report={{
          readiness: "not_ready",
          blockers: [{ code: "missing", message: "ناقصه محتوى" }],
          warnings: [],
        }}
      />,
    );
    expect(container.innerHTML).not.toMatch(/text-green|text-red|#15803D|text-amber/);
    expect(screen.getByRole("img", { name: "ناقص" }).className).toContain("bg-brand-coral");
  });
});

describe("the mechanics table", () => {
  it("reads every value in Arabic and keeps edit and delete per row", () => {
    const onDelete = vi.fn();
    const mechanic = {
      id: "ct1",
      name: "القنبلة",
      slug: "bomb",
      description: "جاوب قبل ما تنفجر",
      family: "signature",
      answerMode: "multiple_choice",
      status: "active",
      worldConfigurationCount: 3,
      contentItemCount: 120,
      readiness: { readiness: "ready", blockers: [], warnings: [] },
    } as unknown as ChallengeType;
    render(<ChallengeTypeTable challengeTypes={[mechanic]} onEdit={vi.fn()} onDelete={onDelete} />);

    const row = screen.getAllByRole("row")[1];
    expect(within(row).getByText("توقيع العالم")).toBeInTheDocument();
    expect(within(row).getByText("اختيار من متعدد")).toBeInTheDocument();
    expect(within(row).getByText("نشط")).toHaveAttribute("data-tone", "active");
    expect(row).toHaveTextContent("3 عالم");
    expect(row).toHaveTextContent("120 عنصر");
    expect(within(row).queryByText(/signature|multiple_choice|bomb/)).toBeNull();
    fireEvent.click(within(row).getByRole("button", { name: "حذف القنبلة" }));
    expect(onDelete).toHaveBeenCalledWith(mechanic);
  });
});
