import { describe, expect, it } from "vitest";
import type { Offer, ThrowState } from "./bomb.api";
import {
  arrival,
  lastLine,
  movedLine,
  neededLine,
  newsText,
  people,
  resultText,
  rowLine,
  survivedBefore,
  whereLine,
} from "./copy";
import { REGIONS, placeFromHeaders } from "./regions";

const thrown = (x: Partial<ThrowState> = {}): ThrowState => ({
  throwId: "t",
  to: "stranger",
  state: "waiting",
  target: null,
  hops: [],
  bomb: { count: 14, blewUp: false },
  canName: false,
  ...x,
});
const offer = (x: Partial<Offer> = {}): Offer => ({
  offerId: "o",
  count: 0,
  from: { kind: "maqmaq", name: null, region: null },
  linkState: "none",
  ...x,
});

describe("the bomb's words", () => {
  it("counts people as they are said", () => {
    expect([1, 2, 3, 10, 11, 311].map(people)).toEqual([
      "شخص واحد",
      "شخصين",
      "3 أشخاص",
      "10 أشخاص",
      "11 شخص",
      "311 شخص",
    ]);
    expect(survivedBefore(1)).toBe("شخص واحد نجا قبلك");
    expect(survivedBefore(2)).toBe("شخصين نجوا قبلك");
    expect(survivedBefore(0)).toBeNull();
    expect(neededLine(6)).toBe("باقي 6 لعبات وتدخل الترتيب");
    expect(
      [0, 1, 2, 3, 31].map((blewUp) => rowLine({ blewUp } as never)),
    ).toEqual([
      "ما انفجرت",
      "انفجرت مرة",
      "انفجرت مرتين",
      "انفجرت 3 مرات",
      "انفجرت 31 مرة",
    ]);
  });

  it("leaves out what nobody knows", () => {
    expect(lastLine(null)).toBeNull();
    expect(
      lastLine({
        name: null,
        thrower: { kind: "stranger", name: null, region: "riyadh" },
      })?.join(""),
    ).toBe("آخر مرة انفجرت عند واحد ما اعترف");
    expect(
      lastLine({
        name: "سعد",
        thrower: { kind: "stranger", name: "فهد", region: "riyadh" },
      })?.join(""),
    ).toBe("آخر مرة انفجرت عند سعد، ورماها عليه فهد");
    expect(
      whereLine(thrown({ state: "caught", hops: [{ region: null }] })),
    ).toBe("رميتها على واحد");
  });

  it("opens with whoever threw it, by name when there is one", () => {
    const from = (x: Partial<Offer["from"]>, linkState = "none" as const) =>
      arrival(
        offer({
          linkState,
          from: { kind: "stranger", name: null, region: null, ...x },
        }),
      );
    expect(arrival(offer())).toEqual({
      title: ["مقمق رمى", "عليك قنبلة"],
      line: null,
    });
    expect(from({ name: "سعد", region: "riyadh" }).title[0]).toBe("سعد رمى");
    expect(from({ region: "riyadh" })).toEqual({
      title: ["القنبلة وصلتك"],
      line: "رماها عليك واحد من الرياض",
    });
    expect(from({}).line).toBe("رماها عليك واحد");
    const friend = (name: string | null) =>
      arrival(
        offer({
          linkState: "ok",
          from: { kind: "friend", name, region: null },
        }),
      ).title[0];
    expect(friend("فهد")).toBe("فهد رمى");
    expect(friend(null)).toBe("خويك رمى");
    expect(arrival(null)).toEqual({ title: ["القنبلة وصلتك"], line: null });
  });

  it("says a region moved only when it did", () => {
    expect(movedLine({ key: "qassim", place: 3, moved: "same" })).toBeNull();
    expect(movedLine({ key: "qassim", place: 3, moved: "up" })).toBe(
      "رفعت القصيم إلى المركز 3",
    );
  });

  it("tells a thrower what became of the throw", () => {
    expect(
      newsText(
        thrown({
          state: "blew-up",
          target: { name: "سعد", region: null },
          bomb: { count: 14, blewUp: true },
        }),
      ).title,
    ).toBe("رميتك فجّرت سعد");
    expect(
      newsText(thrown({ state: "survived", bomb: { count: 20, blewUp: true } }))
        .title,
    ).toBe("مو أنت اللي فجّرتها");
  });

  it("carries the region in a shared result", () => {
    expect(resultText("blew-up", 14, { key: "qassim", place: 3 })).toBe(
      "انفجرت عندي بعد 14 شخص\nالقصيم الثالثة اليوم، ومنطقتك؟",
    );
    expect(resultText("blew-up", 14, { key: "qassim", place: null })).toBe(
      "انفجرت عندي بعد 14 شخص",
    );
  });
});

describe("the first guess of a region", () => {
  const guess = (country?: string, region?: string) =>
    placeFromHeaders(
      new Headers({
        ...(country && { "x-vercel-ip-country": country }),
        ...(region && { "x-vercel-ip-country-region": region }),
      }),
    );
  it("reads Vercel's codes, and admits what it does not know", () => {
    expect(guess("SA", "05")).toBe("qassim");
    expect(guess("SA", "02")).toBe("western");
    expect(guess("SA", "03")).toBe("western");
    expect(guess("SA")).toBeNull();
    expect(guess("AE", "DU")).toBe("outside");
    expect(guess()).toBeNull();
  });
  it("never names a holy city", () => {
    expect(Object.values(REGIONS)).toHaveLength(12);
    expect(Object.values(REGIONS).join()).not.toMatch(/مكة|المدينة/);
  });
});
