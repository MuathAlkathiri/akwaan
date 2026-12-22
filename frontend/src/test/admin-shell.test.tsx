import { useState } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const nav = vi.hoisted(() => ({ pathname: "/admin/discount-codes", logout: vi.fn() }));

vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname }));
vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => ({ logout: nav.logout, isAdmin: true, isAuthenticated: true }),
}));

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

describe("AdminShell", () => {
  beforeEach(() => {
    nav.pathname = "/admin/discount-codes";
    nav.logout.mockReset();
  });

  it("marks only the current page in the sidebar", () => {
    render(<AdminShell>محتوى</AdminShell>);
    const sidebar = screen.getAllByRole("navigation", { name: "الإدارة" })[0];
    const current = within(sidebar).getAllByRole("link", { current: "page" });
    expect(current.map((link) => link.textContent)).toEqual(["أكواد الخصم"]);
  });

  it("treats the dashboard as current only on its own path", () => {
    nav.pathname = "/admin/worlds";
    render(<AdminShell>محتوى</AdminShell>);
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
    render(<AdminShell>محتوى</AdminShell>);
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
