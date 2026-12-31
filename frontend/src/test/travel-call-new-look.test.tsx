import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * «رسالة من المسافر» in the new look, on the real host and phone screens:
 * every moment stands on the charcoal page, a screen opened in the middle
 * lands on the current step, the place is on the traveller's phone alone, and
 * the map is the released file's own.
 */
const nav = vi.hoisted(() => ({ query: "" }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(nav.query),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/dev/host-screens",
  useParams: () => ({}),
}));
import { HostScreensBench } from "@/app/dev/host-screens/bench";
import {
  forgetTravelCallMaps,
  TravelCallMap,
} from "@/features/live-game-session/components/travel-call-map";

const realNow = Date.now;
const realFetch = globalThis.fetch;
const asked: string[] = [];
const released = (key: string) =>
  JSON.parse(
    readFileSync(
      resolve(process.cwd(), `public/maps/travel-call/${key}.json`),
      "utf8",
    ),
  ) as { land: string; borders: string; faint: string };

beforeEach(() => {
  asked.length = 0;
  forgetTravelCallMaps();
  globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    asked.push(url);
    const key = /\/maps\/travel-call\/(.+)\.json$/.exec(url)?.[1];
    return key
      ? new Response(JSON.stringify(released(key)))
      : new Response("{}", { status: 404 });
  }) as typeof fetch;
});
afterEach(() => {
  cleanup();
  Date.now = realNow;
  globalThis.fetch = realFetch;
});

function open(query: string) {
  nav.query = query;
  return render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <HostScreensBench />
    </QueryClientProvider>,
  );
}
const tv = (variant: string) =>
  open(`screen=challenge&mechanic=travel-call&variant=${variant}`);
const phone = (variant: string) =>
  open(
    `screen=challenge&mechanic=travel-call&surface=phone&variant=${variant}`,
  );
const words = (node: HTMLElement) =>
  (node.textContent ?? "").replace(/\s+/g, " ").trim();
/** The page without the map's own lines, whose numbers mean nothing here. */
const page = () => document.body.innerHTML.replace(/ d="[^"]*"/g, "");
const mapDrawn = () =>
  waitFor(() =>
    expect(screen.getByTestId("travel-call-map-land")).toBeInTheDocument(),
  );

describe("a reload in the middle lands on the current step", () => {
  it.each([
    ["briefing", "وين المسافر بالضبط؟"],
    ["traveller", "وين المسافر بالضبط؟"],
    ["play", "وين رائد بالضبط؟"],
    ["awaited", "ننتظر لاعب يرجع"],
    ["reveal", "ملعب أنفيلد"],
    ["traveller-reveal", "ملعب أنفيلد"],
    ["country-reveal", "الجزائر"],
  ])("the big screen at %s, on the charcoal page", async (variant, title) => {
    tv(variant);
    await mapDrawn();
    const heading = screen.getByTestId("play-title");
    expect(words(heading)).toBe(title);
    // Its own charcoal page, and the gold line under the title.
    expect(heading.closest("[data-testid^='travel-call-tv-']")).toHaveAttribute(
      "data-look-stage",
    );
    expect(heading.querySelector("svg path")).not.toBeNull();
  });

  it.each(["result", "result&variant=tie"])("the %s", (query) => {
    open(query.replace("result", "screen=result&mechanic=travel-call"));
    const result = screen.getByTestId("travel-call-challenge-result");
    expect(result).toHaveAttribute("data-look-stage");
    const tie = query.includes("tie");
    expect(screen.getByTestId("travel-call-total-1")).toHaveTextContent(
      tie ? "3" : "6",
    );
    expect(screen.getByTestId("travel-call-result-chip-0-2")).toHaveTextContent(
      tie ? "+3" : "+1",
    );
  });

  it.each([
    ["writer", "travel-call-traveller-phone"],
    ["traveller-holder", "travel-call-phone-play"],
    ["locked", "travel-call-phone-play"],
    ["reveal", "travel-call-phone-reveal"],
  ])("the phone at %s", (variant, testId) => {
    phone(variant);
    expect(screen.getByTestId(testId)).toBeInTheDocument();
  });
});

/** The place in any form: its name, country, photo and spot. */
const PLACE = ["أنفيلد", "إنجلترا", "bench-media.test", "53.43", "-2.96"];

describe("the place before the reveal", () => {
  it("is on the traveller's phone", () => {
    phone("writer");
    expect(screen.getByAltText("صورة المكان")).toHaveAttribute(
      "src",
      expect.stringContaining("bench-media.test"),
    );
    expect(page()).toContain("أنفيلد");
  });

  it.each([
    "count",
    "briefing",
    "traveller",
    "traveller-locked",
    "play",
    "long",
    "awaited",
  ])("is nowhere on the big screen at %s", async (variant) => {
    tv(variant);
    if (variant !== "count") await mapDrawn();
    for (const part of PLACE) {
      expect(page()).not.toContain(part);
    }
    expect(screen.queryByTestId("travel-call-answer")).toBeNull();
    expect(screen.queryByTestId("travel-call-country")).toBeNull();
  });

  it.each(["traveller-holder", "traveller-mate", "play", "locked", "mate"])(
    "is nowhere on a teammate's phone at %s",
    async (variant) => {
      phone(variant);
      await mapDrawn();
      for (const part of PLACE) {
        expect(page()).not.toContain(part);
      }
      expect(screen.queryByTestId("travel-call-answer")).toBeNull();
    },
  );
});

describe("the map", () => {
  it.each([
    ["traveller", "western-europe"],
    ["country-reveal", "arab-countries"],
  ])("at %s is the released file, line for line", async (variant, key) => {
    tv(variant);
    await mapDrawn();
    expect(asked).toEqual([`/maps/travel-call/${key}.json`]);
    const file = released(key);
    const land = screen.getByTestId("travel-call-map-land");
    expect(land).toHaveAttribute("d", file.land);
    expect(
      [...land.parentElement!.querySelectorAll("path")].map((path) =>
        path.getAttribute("d"),
      ),
    ).toEqual([file.faint, file.land, file.borders]);
  });
});

describe("the traveller's phone", () => {
  it("names the forbidden word in red, struck through", () => {
    phone("writer-blocked");
    expect(screen.getByRole("alert").className).toContain("--look-wrong");
    const hit = document.querySelector<HTMLElement>("[data-hit='true']")!;
    expect(hit.className).toContain("--look-wrong");
    expect(hit).toHaveClass("line-through");
    // Words say it, on the phone: no icons.
    expect(
      document.querySelector(
        "[data-testid=question-sheet] :is(button, li, [role=alert]) svg",
      ),
    ).toBeNull();
  });
});

describe("the names over a phone beside a TV", () => {
  it("are the player's own team alone: the TV has the other", async () => {
    phone("play");
    await mapDrawn();
    expect(screen.getByText("صقور الرياض")).toBeInTheDocument();
    expect(screen.queryByText("أسود الشمال")).toBeNull();
  });
});

describe("the map's paint", () => {
  it("is the dark one in the game", async () => {
    tv("play");
    expect(await screen.findByTestId("travel-call-map")).toHaveAttribute(
      "data-paint",
      "night",
    );
  });

  // The review inbox shows this map too, and Admin keeps its look.
  it("stays the released one for whoever does not ask", () => {
    render(<TravelCallMap mapKey="western-europe" view="tv" pins={[]} />);
    expect(screen.getByTestId("travel-call-map")).toHaveAttribute(
      "data-paint",
      "paper",
    );
    const css = readFileSync(
      resolve(
        process.cwd(),
        "src/features/live-game-session/components/travel-call.module.css",
      ),
      "utf8",
    );
    const paper = css.slice(css.indexOf(".map {"), css.indexOf("}"));
    for (const paint of ["#cdebf0", "#e3dff0", "#fefdfb", "#1d173b"])
      expect(paper).toContain(paint);
  });
});

it("a message not sent yet is a lined envelope the room can count", () => {
  tv("traveller");
  const waiting = [...document.querySelectorAll("svg[data-sent='false'] rect")];
  expect(waiting.length).toBeGreaterThan(0);
  for (const envelope of waiting)
    expect(envelope.getAttribute("stroke")).toContain("-base");
});
