import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * «لا تحرقها» in the new look, on the real host and phone screens: every
 * moment stands on the charcoal page, a screen opened in the middle lands on
 * the current step, a wrong ingredient burns the whole dish as released, and
 * no photo of a dish is ever asked for.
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
  open(`screen=challenge&mechanic=la-tahriqha&variant=${variant}`);
const phone = (variant: string) =>
  open(`screen=challenge&mechanic=la-tahriqha&surface=phone&variant=${variant}`);
const words = (node: HTMLElement) =>
  (node.textContent ?? "").replace(/\s+/g, " ").trim();

const TV = ["pick", "cards", "burn", "full", "cards-revealed"];
const PHONE = [
  ["pick", "la-tahriqha-phone-ready"],
  ["empty", "la-tahriqha-phone-pick"],
  ["ready", "la-tahriqha-phone-lock"],
  ["mate", "la-tahriqha-phone-mate"],
  ["wait", "la-tahriqha-phone-wait"],
  ["burn", "la-tahriqha-phone-burn"],
  ["burn-navigator", "la-tahriqha-phone-next"],
  ["score", "ryo-phone-after"],
  ["full", "ryo-phone-after"],
  ["cards", "la-tahriqha-phone-cards"],
  ["cards-mate", "la-tahriqha-phone-mate"],
] as const;

describe("a reload in the middle lands on the current step", () => {
  it.each([
    ["pick", "la-tahriqha-tv-pick", "كبسة دجاج"],
    ["cards", "la-tahriqha-tv-cards", "المنسف الأردني بالجميد واللحم البلدي"],
    ["burn", "la-tahriqha-tv-burn", "انحرق طبق صقور الرياض!"],
    ["full", "la-tahriqha-tv-full", "أسود الشمال جابوا الطبق كامل!"],
    ["cards-revealed", "la-tahriqha-tv-burn", "انحرق طبق صقور الرياض!"],
  ])("the big screen at %s, on the charcoal page", (variant, testId, title) => {
    tv(variant);
    expect(screen.getByTestId(testId)).toHaveAttribute("data-look-stage");
    expect(words(screen.getByTestId("play-title"))).toBe(title);
    expect(
      screen.getByTestId("play-title").querySelector("svg path"),
    ).not.toBeNull();
    // Both drawn phones stay.
    expect(screen.getAllByTestId("drawn-phone")).toHaveLength(2);
  });

  it.each(PHONE)("the phone at %s", (variant, testId) => {
    phone(variant);
    expect(screen.getByTestId(testId)).toBeInTheDocument();
  });

  it("the result", () => {
    open("screen=result&mechanic=la-tahriqha");
    expect(screen.getByTestId("la-tahriqha-challenge-result")).toHaveAttribute(
      "data-look-stage",
    );
    expect(screen.getByTestId("la-tahriqha-total-1")).toHaveTextContent("14");
    expect(screen.getByTestId("la-tahriqha-total-2")).toHaveTextContent("7");
    expect(screen.getByTestId("la-tahriqha-result-chip-1-2")).toHaveTextContent(
      "انحرق",
    );
  });
});

describe("no photo of a dish", () => {
  const noPhoto = () => {
    // The header's logo is the one picture on the page.
    const pictures = [
      ...document.querySelectorAll("img, picture, image, video"),
    ].map((node) => node.getAttribute("src") ?? node.tagName);
    expect(pictures.filter((src) => !/akwaan-?(logo|mark)|brand/i.test(src))).toEqual(
      [],
    );
  };
  it.each(TV)("on the big screen at %s", (variant) => {
    tv(variant);
    noPhoto();
  });
  it.each(PHONE.map(([variant]) => variant))("on the phone at %s", (variant) => {
    phone(variant);
    noPhoto();
  });
  it("on the result", () => {
    open("screen=result&mechanic=la-tahriqha");
    noPhoto();
  });
  it("the one drawn plate wears the dish's name", () => {
    tv("burn");
    expect(screen.getByTestId("la-tahriqha-dish-picture-name")).toHaveTextContent(
      "كبسة دجاج",
    );
  });
});

describe("a wrong ingredient burns the dish", () => {
  it("on the big screen: the pick in red, and the burnt phone", () => {
    tv("burn");
    expect(screen.getByTestId("play-subtitle")).toHaveTextContent(
      "«زيتون» مو من مكونات الطبق",
    );
    const wrong = screen.getByTestId("la-tahriqha-outside-0");
    expect(wrong).toHaveTextContent("زيتون");
    expect(wrong.className).toContain("--look-wrong");
    // Whose pick it was: the dot stands on white, never on the red.
    expect(wrong.querySelector("[aria-hidden].bg-white > .bg-team-2-base")).not.toBeNull();
    expect(screen.getByLabelText("طبق محروق")).toBeInTheDocument();
  });

  it("on the team's phone, dark like the pot", () => {
    phone("burn");
    const burn = screen.getByTestId("la-tahriqha-phone-burn");
    expect(burn).toHaveTextContent("انحرق طبقكم!");
    expect(burn).toHaveTextContent("3 صح، بس الغلطة تحرق الطبق كله");
    expect(burn.querySelector("[data-look-stage]")).not.toBeNull();
  });
});

describe("nothing gives the dish away before its reveal", () => {
  it("typed: five hidden slots and no ingredient", () => {
    tv("pick");
    expect(screen.getByTestId("la-tahriqha-hidden-slots").children).toHaveLength(
      5,
    );
    for (const name of ["طماطم", "هيل", "لومي", "بصل"])
      expect(document.body.innerHTML).not.toContain(name);
  });
  it("cards: all eight look the same", () => {
    tv("cards");
    const cards = [...screen.getByTestId("la-tahriqha-cards").children];
    expect(cards).toHaveLength(8);
    expect(new Set(cards.map((card) => card.className)).size).toBe(1);
  });
});
