import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { ReactElement } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  signedIn: false,
  checking: false,
  matches: {} as Record<string, unknown>,
}));
const auth = vi.hoisted(() => () => ({
  isAuthenticated: state.signedIn,
  isLoading: state.checking,
  isAdmin: false,
  user: null,
  loginWithOtp: () => Promise.resolve(),
}));

vi.mock("@/lib/api/client", () => ({
  default: {
    get: () => new Promise(() => undefined),
    post: () => new Promise(() => undefined),
  },
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/components/auth/auth-provider", () => ({ useAuth: auth }));
vi.mock("@/features/auth/providers/auth-provider", () => ({
  useAuth: auth,
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("@/features/my-matches/use-my-matches", () => ({
  useMyMatches: () => state.matches,
}));

import FaqPage from "@/app/faq/page";
import LoginPage from "@/app/login/page";
import NotFound from "@/app/not-found";
import PrivacyPage from "@/app/privacy/page";
import RefundPage from "@/app/refund/page";
import TermsPage from "@/app/terms/page";
import WorldsIndexPage from "@/app/worlds/page";
import { RequireAuth } from "@/components/auth/require-auth";
import look from "@/components/look/look.module.css";
import { MyMatchesPage } from "@/features/my-matches";
import { Shop } from "@/features/payments/components/shop";

const show = (page: ReactElement) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      {page}
    </QueryClientProvider>,
  );

const PAGES: ReadonlyArray<[string, () => ReactElement, string]> = [
  ["shop", () => <Shop />, "الأسعار"],
  ["matches", () => <MyMatchesPage />, "مبارياتي"],
  ["worlds", () => <WorldsIndexPage />, "عوالم أكوان"],
  ["faq", () => <FaqPage />, "الأسئلة الشائعة"],
  ["terms", () => <TermsPage />, "شروط الاستخدام"],
  ["privacy", () => <PrivacyPage />, "سياسة الخصوصية"],
  ["refund", () => <RefundPage />, "سياسة الاسترجاع"],
  ["not found", () => <NotFound />, "هالصفحة ضايعة في الفضاء"],
  ["login", () => <LoginPage />, "ياهلا فيك!"],
];

beforeEach(() => {
  state.signedIn = true;
  state.checking = false;
  state.matches = { data: undefined, isLoading: true };
});

describe("the site's other pages wear the new look", () => {
  it.each(PAGES)("%s stands on the lit charcoal page", (_name, page, title) => {
    const { container } = show(page());
    const stages = container.querySelectorAll("[data-look-stage]");
    expect(stages).toHaveLength(1);
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).toHaveAccessibleName(title);
    expect(stages[0]).toContainElement(heading);
    // The gold line under the title's key word.
    expect(heading.querySelector(`.${look.underline}`)).not.toBeNull();
  });

  it("fills the shell edge to edge wherever it is shown, a missing page too", () => {
    const { container } = show(<NotFound />);
    expect(container.querySelector("[data-site-page]")).not.toBeNull();
    const shell = readFileSync(
      resolve(process.cwd(), "src/components/layout/index.tsx"),
      "utf8",
    );
    expect(shell).toContain("has-[[data-site-page]]:contents");
  });

  it("waits for the account on the same dark page", () => {
    state.checking = true;
    const { container } = show(<RequireAuth>داخل</RequireAuth>);
    expect(container.querySelector("[data-site-page]")).toContainElement(
      screen.getByRole("status"),
    );
  });

  it("a legal page is one column of words, with no characters", () => {
    const { container } = show(<TermsPage />);
    expect(container.querySelector("[data-character], [data-pose]")).toBeNull();
    expect(container.querySelector("aside")).toBeNull();
    expect(
      screen.getByRole("link", { name: /1\. الخدمة ومقدمها/ }),
    ).toHaveAttribute("href", "#section-1");
  });

  it("login is met by both teams' characters, whole", () => {
    const { container } = show(<LoginPage />);
    expect(container.querySelectorAll("[data-pose]")).toHaveLength(2);
  });
});
