import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PlayableScope, PlayableWorld } from "@/features/worlds/types";

/**
 * The home page in the new look: what the drawings may promise.
 *
 * The approved mock lists nine Worlds and twelve challenges by hand. The page
 * may only show what the catalogue has open, so the wheel, the hero's
 * television and the list of challenges are all read from the same answer.
 */
const mocks = vi.hoisted(() => ({
  worlds: [] as PlayableWorld[],
  push: vi.fn(),
  isAuthenticated: false,
  signatures: {} as Record<string, [slug: string, name: string]>,
}));

vi.mock("@/features/worlds/api/player-catalog.api", () => ({
  fetchPlayableScopes: async (worldId: string) => scopesOf(worldId),
}));
vi.mock("@/features/worlds/hooks/use-player-catalog", () => ({
  playerCatalogKeys: { scopes: (id: string) => ["scopes", id] },
  usePlayableWorlds: () => ({
    data: mocks.worlds,
    isLoading: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    refetch: vi.fn(),
  }),
  usePlayableScopes: (worldId?: string) => ({
    data: scopesOf(worldId),
    isLoading: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    refetch: vi.fn(),
  }),
}));
vi.mock("@/features/worlds/api/world-remaining", () => ({
  useWorldRemaining: () => ({ data: undefined }),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, replace: vi.fn() }),
  usePathname: () => "/",
}));
vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => ({
    user: null,
    isAuthenticated: mocks.isAuthenticated,
    isAdmin: false,
    isLoading: false,
  }),
}));

import { WorldsHome } from "@/features/worlds";
import { CHALLENGE_STORIES } from "@/features/worlds/components/home/challenge-stories";
import { JoinByCodeLink } from "@/features/worlds/components/home/join-by-code-link";
import { HomeHero } from "@/features/worlds/components/home/home-hero";
import type { HomeChallenge } from "@/features/worlds/components/home/home-challenges";

function scopesOf(worldId?: string): PlayableScope[] {
  const signature = mocks.signatures[worldId ?? ""];
  return [1, 2, 3, 4].map((index) => ({
    id: `${worldId}-${index}`,
    worldId: worldId ?? "",
    name: `نطاق ${index}`,
    slug: `s${index}`,
    sortOrder: index,
    readyContentItemCount: 3,
    usableSlots: [
      {
        slotKey: "slot_1",
        challengeTypeSlug: "bomb",
        family: "coop",
        displayName: "القنبلة",
        sortOrder: 0,
      },
      ...(signature
        ? [
            {
              slotKey: "slot_2",
              challengeTypeSlug: signature[0],
              family: "signature",
              displayName: signature[1],
              sortOrder: 1,
            },
          ]
        : []),
    ],
  }));
}

const NINE: [slug: string, name: string, challenge: [string, string]][] = [
  ["music", "عالم الأغاني", ["first-note", "من أول نغمة"]],
  ["games", "عالم الألعاب", ["marhala", "المرحلة"]],
  ["movies", "عالم الأفلام", ["laqatha", "القطها"]],
  ["puzzles", "عالم الألغاز", ["moving-xo", "إكس أو"]],
  ["anime", "عالم الأنمي", ["combo", "الكومبو"]],
  ["test", "عالم كرة القدم", ["top-5", "أفضل 5"]],
  ["animals", "عالم الحيوانات", ["qassa-athar", "خمّن المخفي"]],
  ["cars", "عالم السيارات", ["drift", "التفحيط"]],
  ["food", "عالم الأكل", ["la-tahriqha", "لا تحرقها"]],
];

const world = (
  slug: string,
  name: string,
  sortOrder: number,
  availability: string = "available",
): PlayableWorld => ({
  id: `id-${slug}`,
  name,
  slug,
  sortOrder,
  scopeCount: 4,
  challengeConfigurationCount: 4,
  availability: availability as PlayableWorld["availability"],
});

const renderHome = () =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <WorldsHome />
    </QueryClientProvider>,
  );

const setMotion = (reduced: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("no-preference") ? !reduced : reduced,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));

beforeEach(() => {
  window.sessionStorage.clear();
  mocks.isAuthenticated = false;
  mocks.worlds = NINE.map(([slug, name], index) => world(slug, name, index));
  mocks.signatures = Object.fromEntries(
    NINE.map(([slug, , challenge]) => [`id-${slug}`, challenge]),
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("the hero", () => {
  it("opens the code box from the header without losing the page", async () => {
    renderHome();
    expect(screen.queryByRole("dialog")).toBeNull();
    // On the home itself the press is answered in place, so the Worlds already
    // picked stay picked.
    render(<JoinByCodeLink />);
    const link = screen.getByRole("link", { name: "ادخل بكود" });
    expect(link).toHaveAttribute("href", "/?join=1");
    expect(fireEvent.click(link)).toBe(false);
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it("offers one main action", () => {
    renderHome();
    const titles = screen.getAllByRole("heading", { level: 1 });
    expect(titles).toHaveLength(1);
    expect(titles[0]).toHaveTextContent("كل جولة لعبة ثانية");

    // One gold button in the hero, and it takes a visitor where it does today.
    const gold = screen
      .getByTestId("home-hero-band")
      .querySelectorAll('[data-tone="gold"]');
    expect([...gold]).toEqual([screen.getByTestId("hero-play-now")]);
    expect(gold[0]).toHaveTextContent("العب الحين");
    fireEvent.click(gold[0]);
    expect(mocks.push).toHaveBeenCalledWith("/login");
  });

  const CHALLENGES: HomeChallenge[] = [
    { slug: "bomb", name: "القنبلة" },
    {
      slug: "drift",
      name: "التفحيط",
      world: { name: "عالم السيارات", slug: "cars" },
    },
    {
      slug: "top-5",
      name: "أفضل 5",
      world: { name: "عالم كرة القدم", slug: "test" },
    },
  ];
  const renderHero = () =>
    render(
      <HomeHero challenges={CHALLENGES} disabled={false} onPlayNow={vi.fn()} />,
    );
  const shown = () => screen.getByTestId("hero-scene").dataset.challenge;

  it("turns through drawn challenges by itself and never asks the server", () => {
    vi.useFakeTimers();
    setMotion(false);
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    // Rendered without a query client: a query in here would throw.
    renderHero();
    expect(shown()).toBe("bomb");
    expect(screen.getByTestId("hero-scene")).toHaveTextContent("في كل العوالم");
    act(() => vi.advanceTimersByTime(4600));
    // «التفحيط» has no drawing yet, so the television skips it.
    expect(shown()).toBe("top-5");
    expect(screen.getByTestId("hero-scene")).toHaveTextContent(
      "خاص بعالم كرة القدم",
    );
    expect(screen.getByTestId("hero-scene")).toHaveTextContent("2 من 2");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("stands still under reduced motion, and a press still turns it", () => {
    vi.useFakeTimers();
    setMotion(true);
    renderHero();
    act(() => vi.advanceTimersByTime(30_000));
    expect(shown()).toBe("bomb");
    // A real button: the keyboard reaches it.
    fireEvent.click(screen.getByRole("button", { name: "التحدي التالي" }));
    expect(shown()).toBe("top-5");
  });
});

describe("the Worlds on the wheel", () => {
  const wheel = () => screen.getByTestId("world-wheel");

  it("every active World is listed", () => {
    mocks.worlds = [
      ...mocks.worlds,
      world("secret", "عالم سري", 10, "hidden"),
      world("series", "عالم المسلسلات", 11, "upcoming"),
    ];
    mocks.signatures["id-secret"] = ["travel-call", "رسالة من المسافر"];
    mocks.signatures["id-series"] = ["combo", "مشهد ناقص"];
    renderHome();
    const names = within(wheel())
      .getAllByRole("button")
      .map((button) => button.getAttribute("aria-label"));
    expect(names).toEqual(NINE.map(([, name]) => name));
    // A hidden World shows nowhere, and neither does the challenge only it has.
    expect(document.body.textContent).not.toContain("سري");
    expect(document.body.textContent).not.toContain("رسالة من المسافر");
    expect(document.body.textContent).not.toContain("مشهد ناقص");
  });

  it.each([1, 2, 4, 9, 12])(
    "has one World in the middle out of %i",
    (count) => {
      mocks.worlds = Array.from({ length: count }, (_, index) =>
        world(`w${index}`, `عالم ${index}`, index),
      );
      renderHome();
      const places = within(wheel())
        .getAllByRole("listitem")
        .map((item) => Number(item.dataset.place));
      expect(places.filter((place) => place === 0)).toHaveLength(1);
      expect(new Set(places).size).toBe(count);
    },
  );

  it("is walked with the arrow keys and picked with a press", () => {
    renderHome();
    const middle = () =>
      within(wheel())
        .getAllByRole("button")
        .find((button) => button.getAttribute("aria-current") === "true")!;
    const first = middle();
    first.focus();
    fireEvent.keyDown(first, { key: "ArrowLeft" });
    expect(middle()).not.toBe(first);
    expect(middle()).toHaveFocus();
    fireEvent.keyDown(middle(), { key: "ArrowRight" });
    expect(middle()).toBe(first);
    // A side World comes to the middle first; the one in the middle is picked.
    fireEvent.click(first);
    expect(first).toHaveAttribute("aria-pressed", "true");
    // Its Scopes are chosen in the room, so nothing opens here.
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("brings a side World to the middle without picking it", () => {
    renderHome();
    fireEvent.click(
      within(wheel()).getByRole("button", { name: "عالم الأنمي" }),
    );
    const anime = within(wheel()).getByRole("button", { name: "عالم الأنمي" });
    expect(anime).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByTestId("world-name")).toHaveTextContent("عالم الأنمي");
    expect(screen.getByTestId("world-signature")).toHaveTextContent("الكومبو");
    fireEvent.click(screen.getByTestId("world-pick"));
    expect(anime).toHaveAttribute("aria-pressed", "true");
  });
});

describe("the list of challenges", () => {
  const names = () =>
    within(screen.getByTestId("home-challenges"))
      .getAllByRole("listitem")
      .map((item) => item.querySelector("b")?.textContent);

  it("holds the shared three and what the open Worlds bring, nothing else", () => {
    mocks.worlds = mocks.worlds.filter(({ slug }) =>
      ["music", "cars"].includes(slug),
    );
    renderHome();
    // One without a drawn story yet is still a real challenge.
    expect(names()).toEqual([
      "اقرأ خصمك",
      "القنبلة",
      "مين أقرب",
      "من أول نغمة",
      "التفحيط",
    ]);
  });

  it.each([
    ["rakkibha", "ركّبها"],
    ["odd-piece", "القطعة الدخيلة"],
    ["ekshifni", "اكشفني"],
    ["distributed-information", "بدليل واحد"],
  ])("never advertises the paused %s", (slug, name) => {
    mocks.signatures["id-music"] = [slug, name];
    renderHome();
    expect(names()).not.toContain(name);
    expect(document.body.textContent).not.toContain(name);
  });

  describe("of a World that is only announced", () => {
    const FOOD = "world-1796835723444";
    const COUNTRIES = "world";
    const announce = (food: string, countries: string) => {
      mocks.worlds = [
        world(FOOD, "عالم الأكل", 0, food),
        world(COUNTRIES, "عالم الدول", 1, countries),
        world("music", "عالم الأغاني", 2),
      ];
      mocks.signatures = {
        "id-music": ["first-note", "من أول نغمة"],
        [`id-${FOOD}`]: ["la-tahriqha", "لا تحرقها"],
        [`id-${COUNTRIES}`]: ["travel-call", "رسالة من المسافر"],
      };
    };
    const row = (name: RegExp) =>
      within(screen.getByTestId("home-challenges")).getByRole("button", {
        name,
      });

    it("comes last, marked «قريب» on its row and on its story", () => {
      announce("upcoming", "upcoming");
      renderHome();
      expect(names()).toEqual([
        "اقرأ خصمك",
        "القنبلة",
        "مين أقرب",
        "من أول نغمة",
        "لا تحرقها",
        "رسالة من المسافر",
      ]);
      expect(row(/لا تحرقها/)).toHaveTextContent(/قريب.*عالم الأكل/);
      expect(row(/رسالة من المسافر/)).toHaveTextContent(/قريب.*عالم الدول/);
      expect(row(/من أول نغمة/)).not.toHaveTextContent("قريب");
      expect(screen.queryByTestId("story-soon")).toBeNull();
      fireEvent.click(row(/لا تحرقها/));
      expect(screen.getByTestId("story-soon")).toHaveTextContent("قريب");
      fireEvent.click(row(/من أول نغمة/));
      expect(screen.queryByTestId("story-soon")).toBeNull();
    });

    it("stays out of the hero's TV", () => {
      announce("upcoming", "upcoming");
      renderHome();
      const list = screen.getByTestId("home-challenges");
      for (const name of ["لا تحرقها", "رسالة من المسافر"])
        for (const found of screen.getAllByText(name))
          expect(list).toContainElement(found);
    });

    it("stays out while its World is hidden or missing", () => {
      announce("hidden", "upcoming");
      mocks.worlds = mocks.worlds.filter(({ slug }) => slug !== COUNTRIES);
      renderHome();
      expect(names()).toEqual([
        "اقرأ خصمك",
        "القنبلة",
        "مين أقرب",
        "من أول نغمة",
      ]);
    });

    it("is listed once and without the tag when its World opens", () => {
      announce("available", "upcoming");
      renderHome();
      expect(names().filter((name) => name === "لا تحرقها")).toHaveLength(1);
      expect(row(/لا تحرقها/)).not.toHaveTextContent("قريب");
      expect(names().at(-1)).toBe("رسالة من المسافر");
    });
  });

  it("draws both teams in the stories of the two on their way", () => {
    for (const slug of ["la-tahriqha", "travel-call"]) {
      const drawn = CHALLENGE_STORIES[slug].map((beat) => beat.drawing).join();
      expect(drawn).toContain("--team-1-base");
      expect(drawn).toContain("--team-2-base");
    }
  });

  it("plays the story of the one pressed", async () => {
    renderHome();
    const list = screen.getByTestId("home-challenges");
    const bomb = within(list).getByRole("button", { name: /القنبلة/ });
    fireEvent.click(bomb);
    expect(bomb).toHaveAttribute("aria-current", "true");
    expect(await within(list).findByText("صورة وحدة، وش اسمها؟")).toBeVisible();
  });
});

describe("«كيف تلعب» on the home", () => {
  it("is the video and one quiet link, with the steps left to their page", () => {
    renderHome();
    const how = within(document.getElementById("how")!);
    expect(how.getByTestId("how-to-play-stage")).toBeInTheDocument();
    expect(how.queryByRole("list")).toBeNull();
    expect(how.queryByText(/لعبة تحديات جماعية/)).toBeNull();
    expect(how.getAllByRole("link")).toHaveLength(1);
    expect(how.getByRole("link")).toHaveAttribute("href", "/how-to-play");
  });
});

describe("the hero's other ways in", () => {
  it("are two small links in one line", () => {
    renderHome();
    const more = within(screen.getByTestId("hero-more"));
    expect(more.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "العب ضد مقمق",
      "أو اختر عوالمك بنفسك",
    ]);
    // The header's «ادخل بكود» is on every screen of a signed-out visitor.
    expect(more.queryByRole("button")).toBeNull();
  });

  it("keep the code box only where the header's button is in its menu", () => {
    mocks.isAuthenticated = true;
    renderHome();
    const join = screen.getByTestId("hero-join-code-trigger");
    // The header hides its own under 520px once someone is signed in.
    expect(join).toHaveClass("min-[520px]:hidden");
    fireEvent.click(join);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});

it("lists the converted files", () => {
  const listed = JSON.parse(
    readFileSync(
      resolve(process.cwd(), "src/test/look-converted/home.json"),
      "utf8",
    ),
  ) as string[];
  for (const path of [
    "features/worlds/components/worlds-home.tsx",
    "features/worlds/components/play-now-layer.tsx",
    "components/layout/header.tsx",
    "components/layout/footer.tsx",
    "components/layout/token-chip.tsx",
  ])
    expect(listed).toContain(path);
});
