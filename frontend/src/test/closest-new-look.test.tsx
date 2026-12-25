import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import look from "@/components/look/look.module.css";
import sideways from "@/features/live-game-session/match/components/phone-sideways.module.css";

/**
 * «مين أقرب» in the new look, through the whole released stack: the bench's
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
  nav.query = `mechanic=closest&${query}`;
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

/** The old look's thick edge and hard shadow, on anything drawn. */
const OLD =
  /shadow-\[\d+px_\d+px_0|border-\[(2\.5|3|4)px\][^"]*(brand-navy|foreground)|border-brand-navy/;

describe("a reload in the middle lands on the current step", () => {
  it.each([
    ["number", "closest-tv-question", "number"],
    ["number-picture", "closest-tv-question", "number"],
    ["number-refs", "closest-tv-question", "number"],
    ["hue-show", "closest-tv-question", "hue"],
    ["hue", "closest-tv-question", "hue"],
    ["line", "closest-tv-question", "line"],
    ["voice-hear", "closest-tv-question", "voice"],
    ["voice-turn", "closest-tv-question", "voice"],
    ["voice-judging", "closest-tv-question", "voice"],
    ["number-reveal", "closest-tv-reveal", "number"],
    ["number-tie", "closest-tv-reveal", "number"],
    ["hue-reveal", "closest-tv-reveal", "hue"],
    ["line-reveal", "closest-tv-reveal", "line"],
    ["voice-reveal", "closest-tv-reveal", "voice"],
    ["voice-unjudged", "closest-tv-reveal", "voice"],
  ])("the big screen, %s", (variant, testId, form) => {
    tv(variant);
    const step = screen.getByTestId(testId);
    expect(step).toHaveAttribute("data-form", form);
    expect(step).toHaveAttribute("data-look-stage");
    // The drawn phones are a shared drawing, with lines of their own.
    const own = step.cloneNode(true) as HTMLElement;
    own
      .querySelectorAll("[data-testid=drawn-phone]")
      .forEach((p) => p.remove());
    expect(own.innerHTML).not.toMatch(OLD);
  });

  it.each([
    ["number", "closest-phone-pointer"],
    ["hue", "closest-phone-pointer"],
    ["hue-paint", "closest-phone-pointer"],
    ["line", "closest-phone-pointer"],
    ["watching", "closest-phone-pointer"],
    ["locked", "closest-phone-locked"],
    ["voice", "closest-phone-voice"],
    ["voice-sent", "closest-phone-locked"],
    ["voice-judging", "closest-voice-judging"],
  ])("the phone, %s", (variant, testId) => {
    phone(variant);
    const step = screen.getByTestId(testId);
    expect(step.closest(`.${look.light}`)).not.toBeNull();
    expect(step.outerHTML).not.toMatch(OLD);
  });
});

describe("the four shapes on the big screen", () => {
  it("a number waits behind the ring, with a picture when it has one", () => {
    tv("number-picture");
    // A clear drawing needs a light ground on the dark page.
    expect(screen.getByTestId("closest-question-image").className).toContain(
      "bg-[var(--look-cream)]",
    );
    const stage = screen.getByTestId("closest-tv-question");
    expect(within(stage).getByRole("timer")).toBeInTheDocument();
    expect(screen.getByTestId("closest-question-image")).not.toHaveAttribute(
      "data-colour",
    );
  });

  it("a colour is shown, then turns grey while the teams choose", () => {
    tv("hue-show");
    expect(screen.getByTestId("closest-question-image")).toHaveAttribute(
      "data-colour",
      "shown",
    );
    cleanup();
    tv("hue");
    const picture = screen.getByTestId("closest-question-image");
    expect(picture).toHaveAttribute("data-colour", "grey");
    expect(picture).toHaveClass("grayscale");
  });

  it("a voice says whose turn it is and what to say", () => {
    tv("voice-turn");
    const stage = screen.getByTestId("closest-tv-question");
    expect(stage).toHaveTextContent("هدف قاتل في الدقيقة التسعين!");
    expect(
      within(stage)
        .getAllByTestId("drawn-phone")
        .some((p) => p.getAttribute("data-phone-state") === "recording"),
    ).toBe(true);
  });

  it("names the closer team in outlined letters, with its point", () => {
    tv("number-reveal");
    const reveal = screen.getByTestId("closest-tv-reveal");
    const winner = screen.getByTestId("closest-marker-team-a");
    expect(winner).toHaveAttribute("data-winner", "true");
    expect(winner).toHaveTextContent("+1");
    expect(screen.getByTestId("closest-winner-call").className).toContain(
      look.call!,
    );
    expect(screen.getByTestId("closest-winner-call")).toHaveTextContent(
      /أسود الشمال أقرب!/,
    );
    expect(reveal).toHaveTextContent("23 فيلم");
  });
});

describe("the phone's pointer", () => {
  it("puts what to press in its own column when held sideways", () => {
    phone("number");
    const page = screen.getByTestId("closest-phone-pointer");
    expect(page).toHaveClass(sideways.page!);
    const press = screen
      .getByTestId("closest-submit")
      .closest(`.${sideways.press}`);
    expect(press).not.toBeNull();
    expect(press).toContainElement(
      screen.getByTestId("closest-estimate-slider"),
    );
    // What is read never shares a column with it.
    expect(press).not.toContainElement(screen.getByTestId("closest-value"));
  });

  it("says nothing until the pointer moves, then the number", () => {
    phone("number");
    expect(screen.getByTestId("closest-value")).toHaveTextContent("؟");
    fireEvent.change(screen.getByTestId("closest-estimate-slider"), {
      target: { value: "21" },
    });
    expect(screen.getByTestId("closest-value")).toHaveTextContent("21");
    expect(screen.getByTestId("closest-submit")).toBeEnabled();
  });

  it("keeps the coloured disc for a picture without a marked part", () => {
    phone("hue");
    const disc = screen.getByTestId("closest-colour-swatch");
    expect(disc.style.background).toBe("");
    fireEvent.change(screen.getByTestId("closest-estimate-slider"), {
      target: { value: "200" },
    });
    expect(
      screen.getByTestId("closest-colour-swatch").style.background,
    ).not.toBe("");
  });
});

describe("no screen says more than the released one", () => {
  // The answer is sent only with the reveal; nothing here may draw a place.
  it.each(["number", "line", "hue", "voice-turn", "voice-judging"])(
    "%s, on the big screen",
    (variant) => {
      const { container } = tv(variant);
      expect(screen.queryByTestId("closest-answer")).toBeNull();
      expect(screen.queryByTestId("closest-correct-colour")).toBeNull();
      expect(
        container.querySelector("[data-testid^=closest-marker-]"),
      ).toBeNull();
      expect(container.textContent).not.toMatch(/23 فيلم|22 فبراير/);
    },
  );
  it("a locked phone shows its own pick and not the other team's", () => {
    const { container } = phone("locked");
    expect(screen.getByTestId("closest-phone-locked-pick")).toHaveTextContent(
      "21",
    );
    expect(container.textContent).not.toMatch(/28 فيلم/);
  });
});

describe("the result", () => {
  it.each(["default", "tie", "hue", "voice"])("%s has no old edges", (v) => {
    open(`screen=result${v === "default" ? "" : `&variant=${v}`}`);
    const recap = screen.getByTestId("closest-challenge-result");
    expect(recap).toHaveAttribute("data-look-stage");
    expect(recap.innerHTML).not.toMatch(OLD);
  });
});
