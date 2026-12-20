import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Providers } from "@/app/providers";
import { games1 } from "./packs/games-1";
import type { ChallengeResult } from "./rules";
import { trackTrial } from "./track";
import { TrialPage } from "./trial-page";

vi.mock("./track", async (original) => ({
  ...(await original<typeof import("./track")>()),
  trackTrial: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/try",
}));
vi.mock("./trial-card-image", async (original) => ({
  ...(await original<typeof import("./trial-card-image")>()),
  renderTrialCardPng: () => Promise.resolve(null),
}));

// Each challenge is one button here; what it reports is set by the test.
const outcome: { current: ChallengeResult } = {
  current: { winner: "player", points: 30, max: 30 },
};
function fake(name: string) {
  return function Fake({
    onFinish,
  }: {
    onFinish: (result: ChallengeResult) => void;
  }) {
    return (
      <button
        onClick={() => {
          onFinish(outcome.current);
          onFinish(outcome.current);
        }}
      >
        {name}
      </button>
    );
  };
}
vi.mock("./challenges/colour-challenge", () => ({
  ColourChallenge: fake("colour"),
}));
vi.mock("./challenges/ryo-challenge", () => ({ RyoChallenge: fake("ryo") }));
vi.mock("./challenges/race-challenge", () => ({
  RaceChallenge: fake("race"),
}));

const events = () => vi.mocked(trackTrial).mock.calls.map((call) => call[2]);
let now = 0;
/** A tap with no pause before it, as the second of a double tap. */
const tapAtOnce = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));
const tap = (name: string | RegExp) => {
  now += 1_000;
  tapAtOnce(name);
};

const results: Record<string, ChallengeResult> = {
  colour: { winner: "player", points: 30, max: 30 },
  ryo: { winner: "player", points: 40, max: 40 },
  race: { winner: "player", points: 30, max: 30 },
};
function play(name: string, result = results[name]) {
  tap("يلا");
  outcome.current = result;
  tap(name);
}
async function open() {
  render(<TrialPage pack={games1} />);
  await act(async () => undefined);
}

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
  vi.spyOn(Date, "now").mockImplementation(() => now);
  window.localStorage.clear();
  window.history.replaceState(null, "", "/try?from=snap");
  vi.mocked(trackTrial).mockClear();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("the solo trial page", () => {
  it("opens on the dare, with no game picture in sight", async () => {
    await open();
    expect(
      screen.getByRole("heading", { name: "تقدر على مقمق؟" }),
    ).toBeVisible();
    expect(
      screen.getByText(
        "أنت ضده في 3 تحديات قصيرة، واللي يفوز بتحديات أكثر يكسب.",
      ),
    ).toBeVisible();
    expect(screen.getByText("بدون تسجيل")).toBeVisible();
    expect(
      screen.getByText("مقمق خصم تجريبي، وحركاته نفسها للكل"),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "ابدأ" })).toBeVisible();
    // Akwaan's own logo is the only picture.
    expect([...document.querySelectorAll("img")].map((img) => img.alt)).toEqual(
      ["أكوان"],
    );
  });

  it("leads home from the opening screen, and never during play", async () => {
    const home = () => screen.queryByRole("link", { name: "الصفحة الرئيسية" });
    await open();
    expect(home()).toHaveAttribute("href", "/");
    expect(
      screen.getByRole("link", { name: "أكوان، الصفحة الرئيسية" }),
    ).toHaveAttribute("href", "/");
    tap("ابدأ");
    for (const name of ["colour", "ryo", "race"]) {
      // The explanation, then the challenge itself.
      expect(screen.queryAllByRole("link")).toEqual([]);
      tap("يلا");
      expect(screen.queryAllByRole("link")).toEqual([]);
      outcome.current = results[name];
      tap(name);
    }
    expect(home()).toBeNull();
  });

  it("plays the three challenges to a result and counts each step once", async () => {
    await open();
    tap("ابدأ");
    expect(screen.getByText("التحدي 1 من 3")).toBeVisible();
    play("colour");
    expect(screen.getByText("التحدي 2 من 3")).toBeVisible();
    play("ryo");
    play("race");
    expect(screen.getByRole("heading")).toHaveTextContent("غلبت مقمق 3-0");
    expect(screen.getByTestId("trial-score-total")).toHaveTextContent("100");
    expect(
      screen.getAllByRole("listitem").map((item) => item.textContent),
    ).toEqual(["تذكّر اللون: لك", "اقرأ خصمك: لك", "المرحلة: لك"]);
    expect(events()).toEqual([
      "open",
      "start",
      "finish-1",
      "finish-2",
      "finish-3",
      "complete",
      "player-won",
    ]);
    expect(vi.mocked(trackTrial).mock.calls[0]).toEqual([
      games1,
      "snap",
      "open",
    ]);
  });

  it("explains each challenge in three steps, and says where things stand", async () => {
    const steps = () =>
      screen
        .getAllByRole("listitem")
        .map((item) => item.querySelector("p")?.textContent);
    await open();
    tap("ابدأ");
    expect(steps()).toEqual([
      "شوف الصورة 3 ثواني واحفظ لونها.",
      "يختفي اللون، وأنت ترجّعه بالمؤشر.",
      "الأقرب للون الصح ياخذ النقطة.",
    ]);
    expect(screen.queryByTestId("trial-standing")).toBeNull();
    play("colour");
    expect(steps()).toEqual([
      "جاوب على السؤال.",
      "مقمق يتوقع: بتعرفها أو لا؟",
      "جاوبت صح وهو شاك فيك؟ النقطة لك. متأكد منك؟ النقطة له.",
    ]);
    expect(screen.getByTestId("trial-standing")).toHaveTextContent(
      "أنت 1 - مقمق 0",
    );
    play("ryo", { winner: "opponent", points: 10, max: 40 });
    expect(steps()).toEqual([
      "اختر المستوى: كل ما صعب السؤال، مشيت أكثر.",
      "جاوبت صح؟ ارم النرد وامش. غلطت؟ تبقى مكانك.",
      "السلم يرفعك والزحليقة ترجعك. الأبعد بعد 3 أدوار يفوز، أو أول واصل للنهاية.",
    ]);
    expect(screen.getByTestId("trial-standing")).toHaveTextContent(
      "أنت 1 - مقمق 1",
    );
  });

  it("picks up where the player left off, without counting a second start", async () => {
    await open();
    tap("ابدأ");
    play("colour");
    document.body.innerHTML = "";
    vi.mocked(trackTrial).mockClear();
    await open();
    expect(screen.getByRole("button", { name: "من البداية" })).toBeVisible();
    tap("كمّل");
    expect(screen.getByText("التحدي 2 من 3")).toBeVisible();
    expect(events()).toEqual(["open"]);
  });

  it("counts a level game as a draw, and nothing again on the next visit", async () => {
    await open();
    tap("ابدأ");
    play("colour");
    play("ryo", { winner: "opponent", points: 10, max: 40 });
    play("race", { winner: null, points: 15, max: 30 });
    expect(events().slice(-2)).toEqual(["complete", "draw"]);
    document.body.innerHTML = "";
    vi.mocked(trackTrial).mockClear();
    await open();
    expect(events()).toEqual(["open"]);
  });

  it("ignores the second of a double tap on the screen it opened", async () => {
    await open();
    tap("ابدأ");
    tapAtOnce("يلا");
    expect(screen.getByText("التحدي 1 من 3")).toBeVisible();
    tap("يلا");
    expect(screen.getByRole("button", { name: "colour" })).toBeVisible();
  });

  it("opens inside the whole site when the browser refuses storage", async () => {
    vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
    render(
      <Providers>
        <TrialPage pack={games1} />
      </Providers>,
    );
    await act(async () => undefined);
    expect(
      screen.getByRole("heading", { name: "تقدر على مقمق؟" }),
    ).toBeVisible();
  });

  it("forgets the old run when the player starts over", async () => {
    await open();
    tap("ابدأ");
    play("colour");
    document.body.innerHTML = "";
    await open();
    tap("من البداية");
    expect(screen.getByText("التحدي 1 من 3")).toBeVisible();
    document.body.innerHTML = "";
    await open();
    expect(screen.queryByRole("button", { name: "كمّل" })).toBeNull();
  });

  it("shares the first result after a replay, even when storage is blocked", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    await open();
    tap("ابدأ");
    const lost = { winner: "opponent" as const, points: 10 };
    play("colour", { ...lost, max: 30 });
    play("ryo", { ...lost, max: 40 });
    play("race", { ...lost, max: 30 });
    expect(screen.getByTestId("trial-score-total")).toHaveTextContent("30");
    tap("العب مرة ثانية");
    play("colour");
    play("ryo");
    play("race");
    expect(screen.getByTestId("trial-score-total")).toHaveTextContent("100");
    expect(screen.getByText(/تنشر أول نتيجة لك: 30 من 100/)).toBeVisible();
    // Who won is counted per run, from the run itself.
    expect(events().filter((event) => /won|draw/.test(event))).toEqual([
      "opponent-won",
      "player-won",
    ]);
    // The second run is a run of its own.
    expect(events().filter((event) => event === "complete")).toHaveLength(2);
    expect(events().filter((event) => event === "open")).toHaveLength(1);
  });
});
