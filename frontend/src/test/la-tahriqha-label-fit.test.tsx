import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  FitLabel,
  fitLabel,
} from "@/features/live-game-session/components/fit-label";
import {
  REVEAL_LABEL,
  REVEAL_LABEL_TWO_ROWS,
  RevealSlots,
} from "@/features/live-game-session/components/la-tahriqha-tv-screen";

/**
 * Real names from `content-sources/food`, with their widths in ems measured in
 * Chrome with the play face: the whole name, and its wider half on two lines.
 */
const NAMES: Array<[name: string, lineEm: number, splitEm: number]> = [
  ["أعشاب بحرية (نوري)", 8.38, 5.36],
  ["بسكويت ليدي فنقرز", 8.17, 4.53],
  ["صلصة تشيلي حلوة", 7.86, 5.06],
  ["بسكويت دايجستف", 7.76, 4.11],
  ["فلفل أحمر مشوي", 7.39, 4.43],
  ["حليب جوز الهند", 6.53, 4.01],
  ["صفائح معكرونة", 6.51, 3.6],
  ["براعم فاصوليا", 5.56, 3.09],
  ["جبن بارميزان", 5.06, 3.17],
  ["بصل مقلي", 4.36, 2.4],
  ["ماسكربوني", 4.31, 4.31],
];

/** Inner widths of one card at 1440×810, and the room above its dots. */
const FIVE = { width: 115, height: 57, sizes: REVEAL_LABEL };
const SIX = { width: 90, height: 57, sizes: REVEAL_LABEL };
const TEN = { width: 115, height: 44, sizes: REVEAL_LABEL_TWO_ROWS };

describe("«لا تحرقها» ingredient names fit their cards", () => {
  it.each(NAMES)("shows «%s» in full", (_name, lineEm, splitEm) => {
    for (const box of [FIVE, SIX, TEN]) {
      const { size, lines } = fitLabel({ lineEm, splitEm, ...box });
      const widest = lines === 1 ? lineEm : splitEm;
      expect(size * widest).toBeLessThanOrEqual(box.width);
      expect(size * lines * (lines === 1 ? 1.33 : 1.2)).toBeLessThanOrEqual(
        box.height,
      );
      expect(size).toBeGreaterThanOrEqual(16);
    }
  });

  it("keeps a two-word name on one line and gives two only to a long one", () => {
    const at = (name: string, box: typeof FIVE) => {
      const [, lineEm, splitEm] = NAMES.find(([entry]) => entry === name)!;
      return fitLabel({ lineEm, splitEm, ...box });
    };
    expect(at("بصل مقلي", FIVE)).toEqual({ size: 26, lines: 1 });
    expect(at("بصل مقلي", SIX)).toEqual({ size: 20, lines: 1 });
    expect(at("جبن بارميزان", SIX).lines).toBe(1);
    expect(at("صفائح معكرونة", FIVE).lines).toBe(1);
    expect(at("بسكويت ليدي فنقرز", FIVE).lines).toBe(2);
  });

  describe("on the screen", () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("sizes the name from its measured width, not its letter count", () => {
      vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(115);
      vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(500);
      render(
        <div>
          <FitLabel text="بصل مقلي" sizes={REVEAL_LABEL} height={57} />
        </div>,
      );
      const label = screen.getByText("بصل مقلي");
      expect(label.style.fontSize).toBe("23px");
      expect(label.style.whiteSpace).toBe("nowrap");
      expect(label.children).toHaveLength(0);
    });

    it("never clamps a revealed name, and keeps its dots", () => {
      render(
        <RevealSlots
          slots={[{ key: "k", label: "بسكويت ليدي فنقرز", teamIds: [] }]}
          outside={[]}
          slotOf={() => "one" as never}
          animate={false}
        />,
      );
      expect(screen.getByText("بسكويت ليدي فنقرز").className).not.toMatch(
        /line-clamp|truncate/,
      );
      expect(screen.getByText("محد كتبه")).toBeInTheDocument();
    });
  });
});
