import { describe, expect, it } from "vitest";
import { cardText } from "./copy";
import { CARD_WORDS } from "./link-card/words";
import { bombResultPath, readBombResult, type BombResult } from "./result-link";
import { REGION_KEYS } from "./regions";

const region = { key: "western", place: 1 } as const;

describe("a bomb result's own address", () => {
  it.each<[string, BombResult]>([
    ["b-0", { outcome: "blew-up", count: 0, region: null }],
    ["b-4", { outcome: "blew-up", count: 4, region: null }],
    ["s-128", { outcome: "survived", count: 128, region: null }],
    ["f", { outcome: "friend", count: 0, region: null }],
    ["s-12-western-1", { outcome: "survived", count: 12, region }],
    [
      "f-northern-borders-12",
      {
        outcome: "friend",
        count: 0,
        region: { key: "northern-borders", place: 12 },
      },
    ],
  ])("%s is read back as it was written", (code, result) => {
    expect(readBombResult(code)).toEqual(result);
    expect(bombResultPath(result)).toBe(`/bomb/r/${code}`);
  });

  it.each([
    "",
    "s",
    "s-0",
    "s-05",
    "s-1000",
    "b--1",
    "b-1.5",
    "x-4",
    "f-4",
    "s-5-western",
    "s-5-western-0",
    "s-5-western-13",
    "s-5-makkah-1",
    "s-5-toString-1",
    "s-5-outside-1",
    "s-5\n",
    "S-5",
    "s-٥",
    "s-5-فهد",
    "<b>s</b>-5",
  ])("refuses %j", (code) => {
    expect(readBombResult(code)).toBeNull();
  });

  it("has no address for a count it cannot hold", () => {
    const at = (count: number) =>
      bombResultPath({ outcome: "survived", count, region: null });
    expect(at(999)).toBe("/bomb/r/s-999");
    expect(at(1000)).toBe("/bomb");
  });
});

describe("the words of its picture", () => {
  const text = (code: string) => cardText(readBombResult(code)!);

  it("says what happened, and dares whoever sees it", () => {
    const dare = "دورك، عندك 7 ثواني";
    expect(text("b-4")).toEqual({
      title: "انفجرت عندي",
      line: "4 أشخاص نجوا قبلي",
      chip: dare,
    });
    expect(text("b-0").line).toBeNull();
    expect(text("b-1").line).toBe("شخص واحد نجا قبلي");
    expect(text("b-2").line).toBe("شخصين نجوا قبلي");
    expect(text("b-11").line).toBe("11 شخص نجوا قبلي");
    expect(text("s-5")).toEqual({
      title: "نجيت منها",
      line: "أنا رقم 5 اللي يمسكها",
      chip: dare,
    });
    expect(text("f")).toEqual({
      title: "فجّرت خويي",
      line: "رميتها عليه وانفجرت في يده",
      chip: dare,
    });
    expect(text("s-12-western-1").chip).toBe("الغربية الأولى اليوم، ومنطقتك؟");
  });

  it("has every one of them drawn", () => {
    const missing = new Set<string>();
    const look = (kind: keyof typeof CARD_WORDS, said: string | null) => {
      for (const word of said?.split(" ") ?? [])
        for (const part of /^\d+$/.test(word) ? word : [word])
          if (!CARD_WORDS[kind][part]) missing.add(`${kind} ${part}`);
    };
    const codes = [
      "f",
      ...Array.from({ length: 1000 }, (_, count) => `b-${count}`),
      ...Array.from({ length: 999 }, (_, count) => `s-${count + 1}`),
      ...REGION_KEYS.flatMap((key) =>
        Array.from({ length: 12 }, (_, place) => `f-${key}-${place + 1}`),
      ),
    ];
    for (const code of codes) {
      const { title, line, chip } = text(code);
      look("title", title);
      look("line", line);
      look("chip", chip);
    }
    expect([...missing]).toEqual([]);
  });
});
