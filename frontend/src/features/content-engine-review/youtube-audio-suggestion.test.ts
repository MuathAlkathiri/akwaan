import { describe, expect, it } from "vitest";
import { parseStartSeconds } from "./youtube-audio-suggestion";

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
