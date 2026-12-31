import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * «خمّن المخفي» in the new look, on the real host and phone screens: every
 * moment stands on the charcoal page, a screen opened in the middle lands on
 * the current step, and the hidden animal is nowhere before it is found.
 */
const nav = vi.hoisted(() => ({ query: "" }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(nav.query),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/dev/host-screens",
  useParams: () => ({}),
}));
import { HostScreensBench } from "@/app/dev/host-screens/bench";

const realNow = Date.now;
afterEach(() => {
  cleanup();
  Date.now = realNow;
});

function open(query: string) {
  nav.query = query;
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <HostScreensBench />
    </QueryClientProvider>,
  );
}
const tv = (variant: string) =>
  open(`screen=challenge&mechanic=qassa-athar&variant=${variant}`);
const phone = (variant: string) =>
  open(`screen=challenge&mechanic=qassa-athar&surface=phone&variant=${variant}`);
const words = (node: HTMLElement) =>
  (node.textContent ?? "").replace(/\s+/g, " ").trim();

const HIDDEN = "وحيد القرن";

describe("a reload in the middle lands on the current step", () => {
  it.each([
    ["first", "وش الحيوان المخفي؟"],
    ["table", "وش الحيوان المخفي؟"],
    ["guess", "خمّنوا الزرافة!"],
    ["last", "وش الحيوان المخفي؟"],
    ["won", "وحيد القرن!"],
    ["none", "محد عرفه! وحيد القرن"],
  ])("the big screen at %s, on the charcoal page", (variant, title) => {
    tv(variant);
    expect(words(screen.getByTestId("play-title"))).toBe(title);
    // On the charcoal page, and every title carries the gold line.
    expect(
      screen.getByTestId("play-title").closest("[data-look-stage]"),
    ).not.toBeNull();
    expect(
      screen.getByTestId("play-title").querySelector("svg path"),
    ).not.toBeNull();
    // The released board: eight rows and the three point groups, always.
    const rows = document.querySelectorAll(
      "[data-testid^='qassa-athar-row-'], [data-testid^='qassa-athar-empty-'], [data-testid='qassa-athar-turn-row']",
    );
    expect(rows).toHaveLength(8);
    for (const points of [3, 2, 1])
      expect(
        screen.getByTestId(`qassa-athar-group-${points}`),
      ).toBeInTheDocument();
    // Both drawn phones stay.
    expect(screen.getAllByTestId("drawn-phone")).toHaveLength(2);
  });

  it.each([
    ["search", "qassa-athar-search"],
    ["teammate", "qassa-athar-decider"],
    ["wait", "qassa-athar-phone-wait"],
    ["won-navigator", "ryo-phone-next"],
    ["none", "ryo-phone-after"],
  ])("the phone at %s", (variant, testId) => {
    phone(variant);
    expect(screen.getByTestId(testId)).toBeInTheDocument();
  });

  it("the result", () => {
    open("screen=result&mechanic=qassa-athar");
    const result = screen.getByTestId("qassa-athar-challenge-result");
    expect(result).toHaveAttribute("data-look-stage");
    expect(screen.getByTestId("qassa-athar-total-1")).toHaveTextContent("5");
    expect(screen.getByTestId("qassa-athar-result-round-1")).toHaveTextContent(
      "محد عرفه",
    );
  });
});

describe("the hidden animal", () => {
  it.each(["count", "first", "table", "guess", "last"])(
    "is nowhere on the big screen at %s",
    (variant) => {
      tv(variant);
      expect(document.body.innerHTML).not.toContain(HIDDEN);
      expect(document.body.innerHTML).not.toContain("rhino");
    },
  );

  it("is nowhere on the waiting team's phone", () => {
    phone("wait");
    expect(document.body.innerHTML).not.toContain(HIDDEN);
    expect(document.body.innerHTML).not.toContain("rhino");
  });

  it("is one name among all the others on the phone that guesses", () => {
    phone("search");
    const free = [
      ...document.querySelectorAll<HTMLElement>(
        "[data-testid^='qassa-athar-animal-']:not(:disabled)",
      ),
    ];
    expect(free.length).toBeGreaterThan(5);
    const looks = new Set(
      free.map((node) => `${node.className}|${node.getAttribute("style")}`),
    );
    expect(looks.size).toBe(1);
  });
});

describe("the phone that guesses", () => {
  it("wears its team's colour on the animal picked", () => {
    phone("search");
    const camel = screen.getByTestId("qassa-athar-animal-camel");
    fireEvent.click(camel);
    expect(camel).toHaveAttribute("aria-pressed", "true");
    // Its own side's colour, from the frame: `aria-pressed` is what paints it.
    expect(camel.closest("[data-question-frame]")).toHaveStyle({
      "--q-own": "hsl(var(--team-2-base))",
    });
    expect(screen.getByTestId("qassa-athar-submit")).toHaveTextContent(
      "خمّنوا الجمل",
    );
  });
});
