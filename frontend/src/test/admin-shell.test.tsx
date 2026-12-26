import { useState } from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const nav = vi.hoisted(() => ({ pathname: "/admin/discount-codes", logout: vi.fn() }));

vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname }));
vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => ({ logout: nav.logout, isAdmin: true, isAuthenticated: true }),
}));

import * as engineApi from "@/features/content-engine-review/api";
import {
  AdminButton,
  AdminDrawer,
  AdminDrawerSection,
  AdminErrorBanner,
  AdminReadonlyValue,
  AdminShell,
  AdminStatusChip,
} from "@/components/admin";
import { adminNavigation } from "@/config/admin-navigation";
import { isAdminPath } from "@/components/layout";

describe("admin navigation", () => {
  it("lists the approved sections in order, all in Arabic", () => {
    const labels = adminNavigation.map((item) => item.label);
    expect(labels).toEqual([
      "لوحة التحكم",
      "العوالم",
      "محرّك المحتوى",
      "صندوق المراجعة",
      "ذوقي",
      "مكتبة الأغاني",
      "ملاحظات اللاعبين",
      "أصوات اللاعبين",
      "الإجابات البديلة",
      "المستخدمين",
      "المبيعات",
      "المباريات والحملة",
      "أكواد الخصم",
      "أرقام التجربة",
      "سجل العمليات",
      "حالة النظام",
    ]);
  });

  it("shows no English anywhere a user can read it", () => {
    for (const item of adminNavigation) {
      for (const text of [item.label, item.dashboardTitle, item.dashboardDescription]) {
        if (text) expect(text).not.toMatch(/[A-Za-z]/);
      }
    }
  });
});

const waiting = (ready: number, publish_failed = 0) => ({
  entries: [],
  counts: { ready, publish_failed, needs_work: 0 },
});
const renderShell = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AdminShell>محتوى</AdminShell>
    </QueryClientProvider>,
  );

describe("the inbox link", () => {
  const link = () => screen.getByRole("link", { name: /^صندوق المراجعة/ });
  const settle = () => act(() => new Promise<void>((done) => setTimeout(done, 20)));

  beforeEach(() => {
    nav.pathname = "/admin";
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("carries the number waiting, without holding the menu back", async () => {
    vi.spyOn(engineApi, "getInbox").mockResolvedValue(waiting(60, 4));
    renderShell();
    expect(link()).toHaveTextContent(/^صندوق المراجعة$/);
    await settle();
    expect(link()).toHaveTextContent("صندوق المراجعة64");
  });

  it("shows no number at zero or when the count fails", async () => {
    const inbox = vi.spyOn(engineApi, "getInbox").mockResolvedValue(waiting(0));
    const { unmount } = renderShell();
    await settle();
    expect(link()).toHaveTextContent(/^صندوق المراجعة$/);
    unmount();
    inbox.mockRejectedValue(new Error("x"));
    renderShell();
    await settle();
    expect(link()).toHaveTextContent(/^صندوق المراجعة$/);
  });

  it("is the only current link on its own page", () => {
    vi.spyOn(engineApi, "getInbox").mockResolvedValue(waiting(0));
    nav.pathname = "/admin/content-engine/inbox";
    renderShell();
    expect(screen.getAllByRole("link", { current: "page" })).toEqual([link()]);
  });

  it("leaves «محرّك المحتوى» current on its own page", () => {
    vi.spyOn(engineApi, "getInbox").mockResolvedValue(waiting(0));
    nav.pathname = "/admin/content-engine";
    renderShell();
    expect(screen.getAllByRole("link", { current: "page" }).map((item) => item.textContent)).toEqual([
      "محرّك المحتوى",
    ]);
  });
});

describe("AdminShell", () => {
  beforeEach(() => {
    nav.pathname = "/admin/discount-codes";
    nav.logout.mockReset();
    vi.spyOn(engineApi, "getInbox").mockResolvedValue(waiting(0));
  });

  it("marks only the current page in the sidebar", () => {
    renderShell();
    const sidebar = screen.getAllByRole("navigation", { name: "الإدارة" })[0];
    const current = within(sidebar).getAllByRole("link", { current: "page" });
    expect(current.map((link) => link.textContent)).toEqual(["أكواد الخصم"]);
  });

  it("treats the dashboard as current only on its own path", () => {
    nav.pathname = "/admin/worlds";
    renderShell();
    const sidebar = screen.getAllByRole("navigation", { name: "الإدارة" })[0];
    expect(
      within(sidebar).getByRole("link", { name: "لوحة التحكم" }),
    ).not.toHaveAttribute("aria-current");
    expect(within(sidebar).getByRole("link", { name: "العوالم" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("offers the way back to the site and sign-out, and no balance chip", () => {
    renderShell();
    expect(screen.getAllByRole("link", { name: "الرجوع للموقع" })[0]).toHaveAttribute(
      "href",
      "/",
    );
    fireEvent.click(screen.getAllByRole("button", { name: "خروج" })[0]);
    expect(nav.logout).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/عندك .* مباراة/)).toBeNull();
  });

  it("owns every admin route, so the site header steps aside", () => {
    expect(isAdminPath("/admin")).toBe(true);
    expect(isAdminPath("/admin/worlds")).toBe(true);
    expect(isAdminPath("/administrator")).toBe(false);
    expect(isAdminPath("/")).toBe(false);
  });
});

function DrawerHarness({ dirty = false }: { dirty?: boolean }) {
  const [open, setOpen] = useState(true);
  return (
    <>
      <span data-testid="state">{open ? "open" : "closed"}</span>
      <AdminDrawer
        open={open}
        onOpenChange={setOpen}
        title="تعديل المكانيكا"
        subject="القنبلة"
        dirty={dirty}
        primaryAction={<AdminButton variant="primary">احفظ</AdminButton>}
        destructiveAction={<AdminButton variant="destructive">احذف</AdminButton>}
      >
        <AdminDrawerSection number={1} title="الأساسيات">
          <AdminReadonlyValue label="التسجيل">نقطة لكل إجابة</AdminReadonlyValue>
        </AdminDrawerSection>
      </AdminDrawer>
    </>
  );
}

describe("AdminDrawer", () => {
  it("is a labelled dialog with its subject, numbered sections and a fixed footer", () => {
    render(<DrawerHarness />);
    const dialog = screen.getByRole("dialog", { name: "تعديل المكانيكا" });
    expect(within(dialog).getByText("القنبلة")).toBeInTheDocument();
    expect(within(dialog).getByRole("heading", { name: /الأساسيات/ })).toBeInTheDocument();
    expect(within(dialog).getByText("· ثابت")).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "احفظ" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "احذف" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "إلغاء" })).toBeInTheDocument();
  });

  it("closes on Esc when nothing changed", () => {
    render(<DrawerHarness />);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.getByTestId("state")).toHaveTextContent("closed");
  });

  it("asks before throwing away unsaved changes", () => {
    render(<DrawerHarness dirty />);
    fireEvent.click(screen.getByRole("button", { name: "إغلاق" }));

    expect(screen.getByTestId("state")).toHaveTextContent("open");
    expect(screen.getByRole("alertdialog", { name: "تتجاهل التعديلات؟" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "ارجع للتعديل" }));
    expect(screen.getByTestId("state")).toHaveTextContent("open");
    expect(screen.queryByRole("alertdialog")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "إلغاء" }));
    fireEvent.click(screen.getByRole("button", { name: "تجاهلها وسكّر" }));
    expect(screen.getByTestId("state")).toHaveTextContent("closed");
  });
});

describe("status chips and banners", () => {
  it("carries the tone the caller asks for", () => {
    render(
      <>
        <AdminStatusChip tone="ready">جاهز</AdminStatusChip>
        <AdminStatusChip tone="failed">منتهي</AdminStatusChip>
      </>,
    );
    expect(screen.getByText("جاهز")).toHaveAttribute("data-tone", "ready");
    expect(screen.getByText("منتهي")).toHaveAttribute("data-tone", "failed");
  });

  it("never paints green or red text", () => {
    render(
      <>
        <AdminStatusChip tone="ready">جاهز</AdminStatusChip>
        <AdminStatusChip tone="failed">فشل</AdminStatusChip>
      </>,
    );
    for (const label of ["جاهز", "فشل"]) {
      const className = screen.getByText(label).className;
      expect(className).toContain("text-brand-navy");
      expect(className).not.toMatch(/text-(green|red|brand-mint|brand-coral)/);
    }
  });

  it("puts a retry inside the error banner", () => {
    const retry = vi.fn();
    render(<AdminErrorBanner message="ما قدرنا نجيب الأكواد." onRetry={retry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("ما قدرنا نجيب الأكواد.");
    fireEvent.click(screen.getByRole("button", { name: "حاول مرة ثانية" }));
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
