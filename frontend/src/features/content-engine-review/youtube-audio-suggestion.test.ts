import { describe, expect, it } from "vitest";
import {
  buildYoutubeEmbedUrl,
  clock,
  initialStartInput,
  parseStartSeconds,
  START_TIME_PRESETS,
} from "./youtube-audio-suggestion";

describe("parseStartSeconds", () => {
  it("reads seconds and minutes:seconds", () => {
    expect(parseStartSeconds("95")).toBe(95);
    expect(parseStartSeconds(" 1:35 ")).toBe(95);
    expect(parseStartSeconds("0:07")).toBe(7);
  });
  it("reads Arabic digits and a dot between minutes and seconds", () => {
    expect(parseStartSeconds("٩٥")).toBe(95);
    expect(parseStartSeconds("١:٣٥")).toBe(95);
    expect(parseStartSeconds("1.35")).toBe(95);
  });
  it("refuses what it cannot read, and reads nothing as nothing", () => {
    expect(parseStartSeconds("")).toBeUndefined();
    expect(parseStartSeconds("دقيقة")).toBeUndefined();
    expect(parseStartSeconds("1:75")).toBeUndefined();
  });
});

describe("START_TIME_PRESETS", () => {
  it("exposes the expected 1-click preset timestamps and round-trips through clock/parseStartSeconds", () => {
    expect(START_TIME_PRESETS).toEqual([0, 15, 30, 45, 60]);
    expect(START_TIME_PRESETS.map(clock)).toEqual([
      "0:00",
      "0:15",
      "0:30",
      "0:45",
      "1:00",
    ]);
    for (const seconds of START_TIME_PRESETS) {
      expect(parseStartSeconds(clock(seconds))).toBe(seconds);
    }
  });
});

describe("initialStartInput", () => {
  it("pre-fills clock(defaultStartSeconds) when waitingStart is not set", () => {
    expect(initialStartInput(0)).toBe("0:00");
    expect(initialStartInput(45)).toBe("0:45");
    expect(initialStartInput(95)).toBe("1:35");
  });
  it("stays empty when waitingStart is already set or defaultStartSeconds is absent/invalid", () => {
    expect(initialStartInput(0, 30)).toBe("");
    expect(initialStartInput(0, 0)).toBe("");
    expect(initialStartInput(undefined)).toBe("");
    expect(initialStartInput(-5)).toBe("");
    expect(initialStartInput(Number.NaN)).toBe("");
  });
});

describe("buildYoutubeEmbedUrl", () => {
  it("omits start when startSeconds is unset or invalid", () => {
    expect(buildYoutubeEmbedUrl("dQw4w9WgXcQ")).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1",
    );
    expect(buildYoutubeEmbedUrl("dQw4w9WgXcQ", -1)).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1",
    );
  });
  it("appends start=<seconds> when startSeconds is a valid non-negative number", () => {
    expect(buildYoutubeEmbedUrl("dQw4w9WgXcQ", 0)).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&start=0",
    );
    expect(buildYoutubeEmbedUrl("dQw4w9WgXcQ", 45)).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&start=45",
    );
    expect(buildYoutubeEmbedUrl("dQw4w9WgXcQ", 60.9)).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&start=60",
    );
  });
});
