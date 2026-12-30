import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import look from "@/components/look/look.module.css";
import own from "@/features/live-game-session/components/bomb-look.module.css";
import { PHONE_GOLD_BUTTON } from "@/features/live-game-session/components/bomb-phone-screen";

/**
 * «القنبلة» in the new look, through the whole released stack: the bench's
 * snapshots on the real host screen and the real phone, one fresh mount each,
 * which is what a reload is.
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
  // A count's bench freezes the clock.
  Date.now = realNow;
});

function open(query: string) {
  nav.query = `mechanic=bomb&${query}`;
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
const phone = (variant: string) =>
  open(`screen=challenge&surface=phone&variant=${variant}`);
const tv = (variant: string) => open(`screen=challenge&variant=${variant}`);
const drawn = (slot: "1" | "2") =>
  within(screen.getByTestId(`play-field-phone-${slot}`)).getByTestId(
    "drawn-phone",
  );

describe("a reload in the middle lands on the current step", () => {
  it.each([
    ["holder-setup", "bomb-holder-setup", /القنبلة عند مين/],
    ["count", "bomb-tv-count", /القنبلة/],
    ["image", "bomb-stage", /وش اسم هذا الملعب/],
    ["hurry", "bomb-stage", /وش اسم هذا الملعب/],
    ["beat", "bomb-stage", /وش اسم هذا الملعب/],
    ["beat-skip", "bomb-stage", /وش اسم هذا الملعب/],
    ["beat-card", "bomb-stage", /وش تكملة المثل/],
    ["text-long", "bomb-stage", /./],
    ["boom", "bomb-stage", /انفجرت عند/],
  ])("the big screen, %s", (variant, testId, heading) => {
    tv(variant);
    const step = screen.getByTestId(testId);
    expect(step.closest("[data-look-stage]")).not.toBeNull();
    expect(
      screen
        .getAllByRole("heading")
        .some((h) => heading.test(h.textContent!.replace(/\s+/g, " "))),
    ).toBe(true);
  });

  it.each([
    ["holder", "bomb-phone", /القنبلة عندك!/],
    ["holder-hurry", "bomb-phone", /بسرعة!/],
    ["beat", "bomb-phone", /وش اسم هذا الملعب/],
    ["beat-skip", "bomb-phone", /وش اسم هذا الملعب/],
    ["beat-wait", "bomb-phone-wait", /القنبلة عند/],
    ["wait", "bomb-phone-wait", /القنبلة عند/],
    ["teammate", "bomb-phone-wait", /القنبلة عند/],
    ["boom", "bomb-phone-boom", /انفجرت عند/],
    ["holder-pick", "bomb-holder-picker", /القنبلة عند مين؟/],
    ["holder-start", "bomb-holder-picker", /ابدأ التحدي/],
    ["holder-ready", "bomb-holder-phone-ready", /ابدأ التحدي/],
    ["holder-watch", "bomb-holder-waiting", /الوقت واقف لين يجهز الفريقين/],
  ])("the phone, %s", (variant, testId, text) => {
    phone(variant);
    const step = screen.getByTestId(testId);
    expect(step).toHaveTextContent(text);
    // Cream for what this phone does; a question's frame holds its own cream.
    expect(
      step.closest(`.${look.light}`) ?? step.querySelector("[data-look-stage]"),
    ).not.toBeNull();
  });
});

describe("the bomb and its clock", () => {
  it("runs only for the team that holds the bomb", () => {
    tv("image");
    const timers = screen.getAllByRole("timer");
    expect(timers).toHaveLength(1);
    expect(screen.getByTestId("play-field-phone-1")).toContainElement(
      timers[0]!,
    );
    expect(drawn("1")).toHaveAttribute("data-phone-state", "typing");
    expect(drawn("2")).toHaveAttribute("data-phone-state", "paused");
  });

  it("names the clock of the team waiting as stopped, on its own phone", () => {
    phone("wait");
    expect(screen.getByTestId("bomb-phone-stopped")).toHaveTextContent(
      "وقتكم واقف على",
    );
  });

  it("is gone from every screen once it has exploded", () => {
    tv("boom");
    expect(screen.getByTestId("bomb-boom")).toBeInTheDocument();
    expect(screen.queryByTestId("bomb-dial")).toBeNull();
    expect(drawn("1")).toHaveAttribute("data-phone-state", "cracked");
    cleanup();
    phone("boom");
    expect(screen.getByTestId("bomb-boom")).toBeInTheDocument();
    expect(screen.queryByTestId("bomb-dial")).toBeNull();
  });

  it("explodes as a soft fireball, with no thick dark edge", () => {
    tv("boom");
    const strokes = Array.from(
      screen.getByTestId("bomb-boom").querySelectorAll("svg [stroke]"),
    );
    expect(strokes).toEqual([]);
  });
});

describe("no screen says more than the released one", () => {
  it.each(["image", "hurry", "text-long"])(
    "the answer is nowhere on the big screen while it is asked, %s",
    (variant) => {
      const { container } = tv(variant);
      expect(screen.queryByTestId("answer-chip")).toBeNull();
      expect(container.innerHTML).not.toMatch(/أنفيلد"|>أنفيلد/);
    },
  );
  it.each(["holder", "wait", "teammate"])("nor on a phone, %s", (variant) => {
    const { container } = phone(variant);
    expect(container.textContent).not.toMatch(/أنفيلد/);
  });
});

describe("the phone's controls", () => {
  // A team of six is taller than a sideways phone: the names scroll, so the
  // Start button under them is never pushed off the screen.
  it("lets a long team's names scroll beside the title", () => {
    phone("holder-start");
    const list = within(screen.getByTestId("bomb-holder-picker")).getByRole(
      "list",
    );
    expect(list.className).toContain("overflow-y-auto");
    expect(list.parentElement).toHaveClass(own.names!);
  });

  it("skips from the tray, beside the throw, and says what it costs", () => {
    phone("holder");
    const skip = screen.getByTestId("bomb-phone-skip");
    expect(skip).toHaveTextContent("تخطي");
    expect(screen.getByTestId("question-tray")).toContainElement(skip);
    expect(screen.getByTestId("question-tray")).toContainElement(
      screen.getByTestId("bomb-phone-submit"),
    );
    expect(screen.getByTestId("bomb-phone-skip-cost")).toHaveTextContent(
      "سؤال جديد، ويروح منكم 3 ثواني",
    );
  });

  it("keeps the shared gold button flat for every phone that uses it", () => {
    expect(PHONE_GOLD_BUTTON).not.toMatch(/shadow-\[|border-\[/);
    expect(PHONE_GOLD_BUTTON).toContain("bg-[var(--look-gold)]");
  });
});

describe("the result explains itself", () => {
  // The winner may have fewer right answers: the other team ran out of time.
  it("says where the bomb went off, next to the list", () => {
    open("screen=result&variant=five");
    const recap = screen.getByTestId("bomb-terminal-summary");
    expect(recap).toHaveAttribute("data-look-stage");
    expect(
      screen.getByTestId("challenge-result-rows").parentElement,
    ).toHaveTextContent(/وين راحت القنبلة؟ انفجرت عند/);
    // On its question in the list, and on the team that lost to it.
    expect(within(recap).getAllByTestId("bomb-result-boom")).toHaveLength(2);
  });

  it("does not invent an explosion for a tie", () => {
    open("screen=result&variant=tie");
    expect(
      screen.getByTestId("challenge-result-rows").parentElement,
    ).not.toHaveTextContent(/انفجرت عند/);
  });
});
