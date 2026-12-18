import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  isAdmin: false,
  isAuthenticated: true,
  pathname: "/",
  logout: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => auth.pathname,
}));

vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => ({
    user: {
      id: "user-1",
      email: "player@example.test",
      fullName: "لاعب أكوان",
      role: auth.isAdmin ? "admin" : "user",
    },
    isAdmin: auth.isAdmin,
    isAuthenticated: auth.isAuthenticated,
    logout: auth.logout,
  }),
}));

const shop = vi.hoisted(() => ({ catalogue: undefined as unknown }));
vi.mock("@/features/payments/api/shop", async (load) => ({
  ...(await load<typeof import("@/features/payments/api/shop")>()),
  useShopCatalogue: () => ({ data: shop.catalogue }),
}));

import { Header } from "@/components/layout/header";

function renderHeader(props: React.ComponentProps<typeof Header> = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <Header {...props} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  auth.isAdmin = false;
  auth.isAuthenticated = true;
  auth.pathname = "/";
  auth.logout.mockReset();
});

describe("authenticated header controls", () => {
  it("shows no player identity while keeping logout available", () => {
    renderHeader();

    expect(screen.queryByText("لاعب أكوان")).toBeNull();
    expect(screen.queryByText("مرحبًا بك")).toBeNull();
    expect(screen.queryByText("player@example.test")).toBeNull();
    expect(document.querySelector('[data-slot="avatar"]')).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "خروج" }));
    expect(auth.logout).toHaveBeenCalledOnce();
    expect(screen.getByRole("link", { name: "مبارياتي" })).toHaveAttribute(
      "href",
      "/matches",
    );
  });

  it("keeps My Games in signed-out navigation, which asks to sign in", () => {
    auth.isAuthenticated = false;
    renderHeader();
    expect(screen.getByRole("link", { name: "مبارياتي" })).toHaveAttribute(
      "href",
      "/matches",
    );
    expect(screen.queryByRole("button", { name: "خروج" })).toBeNull();
  });

  it("keeps My Games out of the Match header HUD", () => {
    renderHeader({ variant: "match", hud: <span>النتيجة</span> });
    expect(screen.getByText("النتيجة")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "مبارياتي" })).toBeNull();
  });

  it("gives an admin the site nav plus one link back to the admin", () => {
    auth.isAdmin = true;
    renderHeader();

    expect(screen.getByRole("link", { name: "لوحة التحكم" })).toHaveAttribute(
      "href",
      "/admin",
    );
    expect(screen.getByRole("link", { name: "الرئيسية" })).toHaveAttribute(
      "href",
      "/",
    );
    // The admin's own sections belong to the admin sidebar, not the website.
    expect(screen.queryByRole("link", { name: "المستخدمين" })).toBeNull();
    expect(screen.queryByRole("link", { name: "محرّك المحتوى" })).toBeNull();
    expect(screen.queryByText("لاعب أكوان")).toBeNull();
    expect(screen.getByRole("button", { name: "خروج" })).toBeInTheDocument();
  });

  it("hides the redundant login action on the login page", () => {
    auth.isAuthenticated = false;
    auth.pathname = "/login";
    renderHeader({ merged: true });

    expect(screen.queryByRole("link", { name: "تسجيل الدخول" })).toBeNull();
    expect(
      screen.getByRole("link", { name: "أكوان - الرئيسية" }),
    ).toBeInTheDocument();
  });

  it("wears «إطلاق تجريبي» only while the launch runs", () => {
    shop.catalogue = { packs: [], selling: false, freeUntil: "2027-01-01" };
    const view = renderHeader();
    expect(screen.getByTestId("launch-badge")).toHaveTextContent(
      "إطلاق تجريبي",
    );
    view.unmount();

    shop.catalogue = { packs: [], selling: false };
    renderHeader();
    expect(screen.queryByTestId("launch-badge")).toBeNull();
  });
});
