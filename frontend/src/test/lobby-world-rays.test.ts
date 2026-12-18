import { describe, expect, it } from "vitest";
import {
  DEFAULT_WORLD_RAY,
  WORLD_RAYS,
  worldRayColor,
} from "@/features/live-game-session/match/lobby-world-rays";

describe("worldRayColor", () => {
  it("gives a known World its own colour, by slug", () => {
    expect(worldRayColor("music")).toBe("#DAF1FF");
    expect(worldRayColor("world-1786388973542")).toBe("#D9F5E5");
    expect(worldRayColor("animals")).toBe("#FAEBD2");
  });

  it("gives an unknown World, or none, the lavender", () => {
    expect(DEFAULT_WORLD_RAY).toBe("#EFEAFC");
    expect(worldRayColor("test")).toBe(DEFAULT_WORLD_RAY);
    expect(worldRayColor("not-a-world")).toBe(DEFAULT_WORLD_RAY);
    expect(worldRayColor(undefined)).toBe(DEFAULT_WORLD_RAY);
    expect(worldRayColor("")).toBe(DEFAULT_WORLD_RAY);
  });

  it("is keyed by slug, not by an Arabic name", () => {
    expect(worldRayColor("الأغاني")).toBe(DEFAULT_WORLD_RAY);
    for (const key of Object.keys(WORLD_RAYS)) {
      expect(key).toMatch(/^[a-z0-9-]+$/);
    }
  });
});
