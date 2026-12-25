import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import type { PlayableScope, PlayableWorld } from "@/features/worlds/types";

/**
 * Which Worlds a player may open, and which are only announced.
 *
 * The bug these exist for was one screen holding two opinions: الأغاني shipped
 * and appeared in the selectable grid, while a hardcoded roadmap array below it
 * went on calling the same World «قريبًا». Both rows now partition one catalog
 * response, so the contradiction is not a thing that can be reintroduced by
 * forgetting to edit a list.
 */

const mocks = vi.hoisted(() => ({
  worlds: { data: [] as PlayableWorld[], isLoading: false, isError: false },
  scopes: [] as PlayableScope[],
  isAuthenticated: true,
  push: vi.fn(),
}));

vi.mock("@/features/worlds/hooks/use-player-catalog", () => ({
  usePlayableWorlds: () => ({
    ...mocks.worlds,
    isSuccess: !mocks.worlds.isLoading && !mocks.worlds.isError,
    refetch: vi.fn(),
    isFetching: false,
  }),
  usePlayableScopes: (worldId?: string) => ({
    data: mocks.scopes.filter((scope) => scope.worldId === worldId),
    isLoading: false,
    isError: false,
    isSuccess: true,
    refetch: vi.fn(),
    isFetching: false,
  }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, replace: mocks.push }),
  useParams: () => ({}),
}));

vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => ({
    user: { fullName: "معاذ" },
    isAuthenticated: mocks.isAuthenticated,
    isAdmin: false,
    isLoading: false,
  }),
}));

import { WorldsHome } from "@/features/worlds";
import {
  playableWorlds,
  upcomingWorlds,
} from "@/features/worlds/utils/featured-worlds";

const world = (
  slug: string,
  name: string,
  sortOrder: number,
  availability: PlayableWorld["availability"] = "available",
  art?: PlayableWorld["banner"],
): PlayableWorld => ({
  id: `id-${slug}`,
  name,
  slug,
  sortOrder,
  scopeCount: 4,
  challengeConfigurationCount: 4,
  availability,
  ...(art ? { banner: art } : {}),
});

/** الأغاني after it shipped, which is exactly the state that exposed the bug. */
const MUSIC_AVAILABLE = world("music", "الأغاني", 1);
const MUSIC_UPCOMING = world("music", "الأغاني", 1, "upcoming");
const MOVIES = world("movies", "الأفلام", 5, "upcoming");

const UPCOMING_SECTION = "عوالم جديدة في الطريق";

const setCatalog = (worlds: PlayableWorld[]) => {
  mocks.worlds = { data: worlds, isLoading: false, isError: false };
};

/** The home reads remaining-question counts through the app's query client. */
const renderHome = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <WorldsHome />
    </QueryClientProvider>,
  );

const upcomingList = () => screen.queryByTestId("upcoming-worlds");

beforeEach(() => {
  window.sessionStorage.clear();
  mocks.isAuthenticated = true;
  mocks.scopes = [];
  setCatalog([MUSIC_AVAILABLE, world("anime", "أنمي", 2), MOVIES]);
});

describe("the worlds page reads availability from the catalog", () => {
  it("never shows one World in both rows", () => {
    renderHome();
    const upcoming = upcomingList()!;
    // الأغاني is selectable, so it must not also be announced as coming.
    expect(within(upcoming).queryByText("الأغاني")).toBeNull();
    expect(within(upcoming).getByText("الأفلام")).toBeInTheDocument();
  });

  it("partitions the catalog, so the two groups can never intersect", () => {
    const catalog = [MUSIC_AVAILABLE, MOVIES, world("q", "أسئلة", 9, "upcoming")];
    const available = playableWorlds(catalog).map((entry) => entry.id);
    const upcoming = upcomingWorlds(catalog).map((entry) => entry.id);
    expect(available.filter((id) => upcoming.includes(id))).toEqual([]);
    expect([...available, ...upcoming].sort()).toEqual(
      catalog.map((entry) => entry.id).sort(),
    );
  });

  it("announces an upcoming World without making it selectable", () => {
    renderHome();
    const card = screen.getByTestId("upcoming-world-movies");
    // A sleeping planet and its name: nothing to press, nothing to pick.
    expect(card.tagName).toBe("LI");
    expect(card).toHaveTextContent("الأفلام");
    expect(within(card).queryByRole("button")).toBeNull();
    expect(within(card).queryByRole("link")).toBeNull();
  });

  it("promotes a World on new API data alone, with no code that knows its slug", () => {
    // Before: the catalog calls الأغاني upcoming, so it is announced only.
    setCatalog([MUSIC_UPCOMING, world("anime", "أنمي", 2), MOVIES]);
    const first = renderHome();
    expect(
      within(upcomingList()!).getByText("الأغاني"),
    ).toBeInTheDocument();
    first.unmount();

    // After: the same World, now available. Nothing about this page changed.
    setCatalog([MUSIC_AVAILABLE, world("anime", "أنمي", 2), MOVIES]);
    renderHome();
    expect(within(upcomingList()!).queryByText("الأغاني")).toBeNull();
  });

  it.each([
    ["food", "عالم الأكل", "الأكل"],
    ["countries", "عالم الدول", "الدول"],
  ])("takes %s out of what is coming once it opens", (slug, name, short) => {
    setCatalog([world("anime", "أنمي", 1), MOVIES, world(slug, name, 3, "upcoming")]);
    const before = renderHome();
    expect(within(upcomingList()!).getByText(short)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name })).toBeNull();
    before.unmount();

    setCatalog([world("anime", "أنمي", 1), MOVIES, world(slug, name, 3)]);
    renderHome();
    expect(within(upcomingList()!).queryByText(short)).toBeNull();
    expect(screen.getByRole("button", { name })).toBeInTheDocument();
  });

  it("invites a World suggestion with a real link out", () => {
    renderHome();
    const box = screen.getByTestId("suggest-world");
    expect(box).toHaveTextContent("تبي عالم ثاني؟ قل لنا");
    const link = within(box).getByRole("link", { name: /اقترحه علينا في تيك توك/ });
    expect(link).toHaveAttribute("href", "https://www.tiktok.com/@playakwaan");
    expect(link).toHaveAttribute("target", "_blank");
    expect(
      within(box).getByRole("link", { name: "اقترحه علينا في إنستقرام @playakwaan" }),
    ).toHaveAttribute("href", "https://www.instagram.com/playakwaan/");
    expect(
      within(box).getByRole("link", { name: "اقترحه علينا في سناب شات playakwaan" }),
    ).toHaveAttribute("href", "https://www.snapchat.com/add/playakwaan");
    for (const item of within(box).getAllByRole("link")) {
      expect(item.querySelector("svg")).not.toBeNull();
    }
  });

  it("hides the whole section when nothing is coming", () => {
    setCatalog([MUSIC_AVAILABLE, world("anime", "أنمي", 2)]);
    renderHome();
    expect(screen.queryByText(UPCOMING_SECTION)).toBeNull();
    expect(upcomingList()).toBeNull();
    expect(screen.queryByText("قريبًا")).toBeNull();
  });

  it("names a World with no artwork without a broken image", () => {
    renderHome();
    const card = screen.getByTestId("upcoming-world-movies");
    expect(card.querySelector("img")).toBeNull();
    expect(card).toHaveTextContent("الأفلام");
  });

  it("keeps a World's own artwork hidden until it opens: an upcoming World is its name only", () => {
    setCatalog([
      MUSIC_AVAILABLE,
      world("series", "المسلسلات", 6, "upcoming", {
        url: "/uploads/series.webp",
        altText: "المسلسلات",
      }),
    ]);
    renderHome();
    const card = screen.getByTestId("upcoming-world-series");
    expect(card.querySelector("img")).toBeNull();
    expect(card.querySelector("[data-has-artwork]")).toBeNull();
    expect(card).toHaveTextContent("المسلسلات");
  });

  it("keeps every piece of artwork inside its own circle", () => {
    // The regression this exists for: `WorldCover`'s root is `absolute
    // inset-0`, and the upcoming card's circle was relying on a grayscale
    // filter to be its containing block. Removing the filter let the artwork
    // climb to the nearest positioned ancestor and cover the entire Worlds
    // section, taking every click with it — invisible without real artwork,
    // which is why no seeded render caught it.
    //
    // Written against every cover on the page rather than this one card, so a
    // future call site cannot reintroduce it quietly.
    setCatalog([
      world("music", "الأغاني", 6, "available", {
        url: "/uploads/music.webp",
        altText: "الأغاني",
      }),
      world("series", "المسلسلات", 6, "upcoming", {
        url: "/uploads/series.webp",
        altText: "المسلسلات",
      }),
    ]);
    renderHome();
    const covers = document.querySelectorAll("[data-has-artwork]");
    expect(covers.length).toBeGreaterThan(0);
    for (const cover of covers) {
      const parent = cover.parentElement;
      expect(parent).toBeTruthy();
      // Absolute, relative or fixed — anything that makes the parent a
      // containing block for `position: absolute`.
      expect(parent!.className).toMatch(/\b(relative|absolute|fixed)\b/);
    }
  });

  it("treats a World with no availability field as playable", () => {
    // An older backend only ever returned playable Worlds and sent no
    // availability at all; a deploy skew must not blank the page.
    const legacy = { ...MUSIC_AVAILABLE };
    delete legacy.availability;
    expect(playableWorlds([legacy])).toHaveLength(1);
    expect(upcomingWorlds([legacy])).toHaveLength(0);
  });

  it("orders both rows by the catalog's own sortOrder", () => {
    const catalog = [
      world("c", "ج", 3, "upcoming"),
      world("a", "أ", 1, "upcoming"),
      world("b", "ب", 2, "upcoming"),
    ];
    expect(upcomingWorlds(catalog).map((entry) => entry.slug)).toEqual([
      "a",
      "b",
      "c",
    ]);
  });
});
