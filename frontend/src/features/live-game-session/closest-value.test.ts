import { describe, expect, it } from "vitest";
import {
  closestUnitFor,
  formatClosestValue,
  type ClosestSlider,
} from "./closest-value";

/**
 * Arabic counts 3 to 10 with the plural («7 دول») and 11 upwards with the
 * singular («11 دولة»), so a bank that knows both words writes both and the
 * screen picks by the number.
 */
const countries: ClosestSlider = {
  mode: "numeric-range",
  min: 0,
  max: 40,
  step: 1,
  unit: "دولة",
  unitPlural: "دول",
};

describe("the unit a مين أقرب number is written with", () => {
  it("uses the plural for whole numbers from 3 to 10", () => {
    expect(formatClosestValue(7, countries)).toBe("7 دول");
    expect(formatClosestValue(3, countries)).toBe("3 دول");
    expect(formatClosestValue(10, countries)).toBe("10 دول");
  });

  it("uses the singular for every other number", () => {
    expect(formatClosestValue(11, countries)).toBe("11 دولة");
    expect(formatClosestValue(2, countries)).toBe("2 دولة");
    expect(formatClosestValue(0, countries)).toBe("0 دولة");
    // Half a degree is no count of things.
    expect(formatClosestValue(4.5, { ...countries, step: 0.5 })).toBe(
      "4.5 دولة",
    );
  });

  it("is unchanged where the item has no plural", () => {
    const rooms: ClosestSlider = {
      mode: "numeric-range",
      min: 0,
      max: 40,
      unit: "غرفة",
    };
    expect(formatClosestValue(7, rooms)).toBe("7 غرفة");
    expect(formatClosestValue(7, { mode: "numeric-range", min: 0, max: 40 })).toBe(
      "7",
    );
  });

  it("writes no unit where the caller took it out, plural or not", () => {
    // The phone draws the unit beside the number, in its own smaller size.
    expect(formatClosestValue(7, { ...countries, unit: undefined })).toBe("7");
    expect(closestUnitFor(7, countries)).toBe("دول");
    expect(closestUnitFor(12, countries)).toBe("دولة");
    expect(closestUnitFor(7, { ...countries, unit: undefined })).toBeUndefined();
    expect(closestUnitFor(7, undefined)).toBeUndefined();
  });
});
