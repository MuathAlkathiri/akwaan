import { fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

const catalog = vi.hoisted(() => ({
  worlds: [
    {
      id: "w-football",
      name: "كرة القدم",
      slug: "football",
      banner: { url: "/uploads/world-content/worlds/football.png" },
      sortOrder: 1,
      scopeCount: 4,
      challengeConfigurationCount: 4,
    },
    {
      id: "w-anime",
      name: "الأنمي",
      slug: "anime",
      banner: { url: "/uploads/world-content/worlds/anime.png" },
      sortOrder: 2,
      scopeCount: 4,
      challengeConfigurationCount: 4,
    },
    {
      id: "w-games",
      name: "الألعاب",
      slug: "video-games",
      banner: { url: "/uploads/world-content/worlds/games.png" },
      sortOrder: 3,
      scopeCount: 4,
      challengeConfigurationCount: 4,
    },
    {
      id: "w-puzzles",
      name: "الألغاز",
      slug: "puzzles",
      banner: { url: "/uploads/world-content/worlds/puzzles.png" },
      sortOrder: 4,
      scopeCount: 4,
      challengeConfigurationCount: 4,
    },
  ],
  fetch: vi.fn(),
}));

vi.mock("@/features/worlds/api/player-catalog.api", () => ({
  fetchPlayableWorlds: () => catalog.fetch(),
  fetchPlayableWorld: vi.fn(),
  fetchPlayableScopes: vi.fn(),
}));

vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => ({
    user: null,
    isAdmin: false,
    isAuthenticated: false,
    logout: vi.fn(),
  }),
}));

import { Footer } from "@/components/layout/footer";
import { Header, smoothScrollToHash } from "@/components/layout/header";
import { HowToPlayPage } from "@/features/how-to-play";

beforeEach(() => {
  window.history.replaceState(null, "", "/");
  catalog.fetch.mockReset();
  catalog.fetch.mockResolvedValue(catalog.worlds);
});

/** The walkthrough reads the shared catalogue query, so it needs the app's client. */
function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <HowToPlayPage />
    </QueryClientProvider>,
  );
}

function renderHeader() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <Header />
    </QueryClientProvider>,
  );
}

describe("the how to play walkthrough", () => {
  it("opens on the hero the navigation promises", () => {
    renderPage();

    expect(
      screen.getByRole("heading", { level: 1, name: "كيف تلعب أكوان؟" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("شاشة وحدة للكل، وجوال لكل لاعب — في دقيقة وحدة."),
    ).toBeInTheDocument();
  });

  it("keeps the explainer video behind one click, so nothing autoplays on arrival", async () => {
    const { container } = renderPage();

    expect(container.querySelector("video")).toBeNull();
    fireEvent.click(screen.getByTestId("how-to-play-stage-play"));
    const video = await screen.findByTestId("how-to-play-video");
    expect(video).toHaveAttribute("src", "/video/how-to-play.mp4");
  });

  it("tells the four steps in the order a group lives them", () => {
    renderPage();

    const steps = within(
      screen
        .getByRole("heading", { name: "خطوات اللعب" })
        .closest("section") as HTMLElement,
    )
      .getAllByRole("listitem")
      .map((item) => item.querySelector("h3")?.textContent);
    expect(steps).toEqual([
      "مضيف واحد يفتح المباراة",
      "شاشة وحدة للكل — حضوري أو عن بُعد",
      "اربطوا جوالاتكم بمسحة وحدة",
      "العبوا، تراهنوا، واقرأوا خصمكم",
    ]);
  });

  it("ends on the existing way into a Match, not a new one", () => {
    renderPage();

    // The walkthrough must not open its own entry point: this is the same
    // destination the home page's Worlds grid already uses.
    expect(screen.getByRole("link", { name: "ابدأ اللعبة" })).toHaveAttribute(
      "href",
      "/#worlds",
    );
  });

  it("shows no scannable code, because there is no Match to join yet", () => {
    const { container } = renderPage();

    // A real QR here would encode a join URL for a Match that does not exist.
    expect(container.querySelector("canvas")).toBeNull();
    expect(
      container.querySelector('[data-testid="qr-enlarge-trigger"]'),
    ).toBeNull();
  });
});

describe("scrolling to a section", () => {
  /** A click we can ask afterwards whether the handler took it over. */
  function clickEvent() {
    const prevented = { current: false };
    const event = {
      preventDefault: () => {
        prevented.current = true;
      },
    } as unknown as React.MouseEvent<HTMLAnchorElement>;
    return { prevented, event };
  }

  it("glides to a section on this page instead of jumping to it", () => {
    const section = document.createElement("section");
    section.id = "how-to-play";
    const scrollIntoView = vi
      .spyOn(HTMLElement.prototype, "scrollIntoView")
      .mockImplementation(() => {});
    document.body.append(section);

    const { event, prevented } = clickEvent();
    smoothScrollToHash(event, "/#how-to-play");

    expect(prevented.current).toBe(true);
    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "start",
    });
    expect(window.location.hash).toBe("#how-to-play");

    section.remove();
    scrollIntoView.mockRestore();
  });

  it("leaves navigation to another page alone", () => {
    const { event, prevented } = clickEvent();
    smoothScrollToHash(event, "/somewhere-else#how-to-play");

    expect(prevented.current).toBe(false);
  });

  it("leaves a section that is not on the page to the browser", () => {
    const { event, prevented } = clickEvent();
    smoothScrollToHash(event, "/#not-rendered");

    expect(prevented.current).toBe(false);
  });
});

describe("site chrome", () => {
  it("offers the how-to-play link from the header", () => {
    renderHeader();

    expect(
      screen.getByRole("link", { name: "كيف تلعب" }),
    ).toHaveAttribute("href", "/how-to-play");
  });

  it("carries the brand, both link columns, and the notice", () => {
    render(<Footer />);

    // The brand block is the canonical mark, not the word set in body type.
    expect(screen.getByAltText("أكوان")).toBeInTheDocument();
    expect(
      screen.getByText(/لعبة جماعية تجمع المعرفة/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "روابط سريعة" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "الدعم والقانونية" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "مبارياتي" })).toHaveAttribute(
      "href",
      "/matches",
    );
    // The footer points to the dedicated Worlds explainer page.
    expect(screen.getByRole("link", { name: "العوالم" })).toHaveAttribute(
      "href",
      "/worlds",
    );
    expect(screen.getByRole("link", { name: "كيف تلعب" })).toHaveAttribute(
      "href",
      "/how-to-play",
    );
    expect(
      screen.getByRole("link", { name: "support@playakwaan.com" }),
    ).toHaveAttribute("href", "mailto:support@playakwaan.com");
    expect(
      screen.getByText("© 2026 أكوان. جميع الحقوق محفوظة."),
    ).toBeInTheDocument();
  });
});
