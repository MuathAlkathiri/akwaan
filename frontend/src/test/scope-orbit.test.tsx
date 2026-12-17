import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";

import {
  DISC,
  ScopeOrbit,
  ScopeTray,
  capsulePlacement,
  orbitGeometry,
} from "@/features/worlds/components/scope-orbit";
import { SCOPE_TINTS, scopeTint } from "@/features/worlds/components/scope-tint";
import type { PlayableScope } from "@/features/worlds/types";

/**
 * The Scope orbit (2026-12-05): the World in the middle, its Scopes as capsules
 * around it, no artwork per Scope. It inherits the step's law unchanged:
 * exactly four, and a fifth is refused rather than queued.
 */

const scope = (index: number): PlayableScope => ({
  id: `scope-${index}`,
  worldId: "world-1",
  name: `نطاق ${index}`,
  slug: `scope-${index}`,
  sortOrder: index,
  readyContentItemCount: 10,
  usableSlots: [],
});

const many = (count: number) => Array.from({ length: count }, (_, i) => scope(i));

function Harness({ scopes }: { scopes: PlayableScope[] }) {
  const [selected, setSelected] = useState<string[]>([]);
  const toggle = (id: string) =>
    setSelected((now) =>
      now.includes(id) ? now.filter((x) => x !== id) : [...now, id],
    );
  return (
    <>
      <ScopeOrbit
        scopes={scopes}
        selectedScopeIds={selected}
        complete={selected.length === 4}
        onToggle={toggle}
        animateOpen={false}
      />
      <ScopeTray scopes={scopes} selectedScopeIds={selected} onToggle={toggle} />
    </>
  );
}

const visibleNames = () =>
  screen
    .getAllByTestId("scope-orbit-slot")
    .filter((slot) => slot.dataset.visible === "true")
    .map((slot) => within(slot).getByRole("button").getAttribute("aria-label"));

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("scopeTint", () => {
  it("gives the first twelve Scopes of a World twelve different colours", () => {
    const first = Array.from({ length: 12 }, (_, i) => scopeTint(i));
    expect(new Set(first).size).toBe(12);
    expect(first).toEqual([...SCOPE_TINTS]);
  });

  it("repeats from the thirteenth", () => {
    expect(scopeTint(12)).toBe(scopeTint(0));
    expect(scopeTint(19)).toBe(scopeTint(7));
  });
});

describe("capsulePlacement", () => {
  it("stands eight in full view whenever the ring is at rest", () => {
    for (const offset of [0, 45, 90, -45, 900, 855]) {
      const placed = Array.from({ length: 20 }, (_, i) =>
        capsulePlacement(i, 20, offset),
      );
      expect(placed.filter((p) => p.opacity === 1)).toHaveLength(8);
      expect(placed.filter((p) => p.opacity > 0)).toHaveLength(8);
    }
  });

  it("never shows more than eight while it turns", () => {
    for (const offset of [7, 22.5, 31, 200, -13]) {
      const placed = Array.from({ length: 20 }, (_, i) =>
        capsulePlacement(i, 20, offset),
      );
      expect(placed.filter((p) => p.opacity > 0).length).toBeLessThanOrEqual(8);
    }
  });

  it("spaces four to twelve evenly and turns them as one ring", () => {
    for (const count of [4, 5, 8, 9, 12]) {
      const atRest = Array.from({ length: count }, (_, i) =>
        capsulePlacement(i, count, 0),
      );
      expect(atRest.map((a) => a.theta)).toEqual(
        Array.from({ length: count }, (_, i) => (i * 360) / count),
      );
      // Turned, every capsule moves by the same angle and none fades.
      const turned = Array.from({ length: count }, (_, i) =>
        capsulePlacement(i, count, 30),
      );
      turned.forEach((placed, i) => {
        expect((atRest[i].theta - placed.theta + 360) % 360).toBeCloseTo(30);
        expect(placed.opacity).toBe(1);
      });
    }
  });
});

describe("orbitGeometry", () => {
  /** Centre of capsule `index` on the ring, turned by `offset`. */
  const centre = (index: number, count: number, offset: number) => {
    const { theta } = capsulePlacement(index, count, offset);
    const { radius } = orbitGeometry(count);
    const radians = (theta * Math.PI) / 180;
    return { x: radius * Math.sin(radians), y: -radius * Math.cos(radians) };
  };

  it("keeps eight and fewer at today's size", () => {
    for (const count of [1, 4, 8]) {
      expect(orbitGeometry(count)).toMatchObject({
        radius: 280,
        capsuleScale: 1,
      });
    }
  });

  it("widens the ring and shrinks the capsules a little from nine to twelve", () => {
    let previous = orbitGeometry(8);
    for (const count of [9, 10, 11, 12]) {
      const next = orbitGeometry(count);
      expect(next.radius).toBeGreaterThan(previous.radius);
      expect(next.capsuleScale).toBeLessThan(previous.capsuleScale);
      // «a little»: never under four fifths of today's capsule.
      expect(next.capsuleScale).toBeGreaterThanOrEqual(0.8);
      previous = next;
    }
  });

  it("never lets two capsules touch, nor one touch the World, at any turn of the ring", () => {
    for (let count = 2; count <= 12; count += 1) {
      const { capsuleWidth: w, capsuleHeight: h } = orbitGeometry(count);
      // Room for the float (3 px each way) once the ring is crowded.
      const gap = count > 8 ? 6 : 0;
      for (let offset = 0; offset < 360; offset += 1) {
        const points = Array.from({ length: count }, (_, i) =>
          centre(i, count, offset),
        );
        for (let i = 0; i < count; i += 1) {
          const a = points[i];
          // Nearest point of the capsule to the World's centre.
          const nx = Math.max(Math.abs(a.x) - w / 2, 0);
          const ny = Math.max(Math.abs(a.y) - h / 2, 0);
          expect(Math.hypot(nx, ny)).toBeGreaterThan(DISC / 2);
          for (let j = i + 1; j < count; j += 1) {
            const b = points[j];
            const apart = Math.max(
              Math.abs(a.x - b.x) - w,
              Math.abs(a.y - b.y) - h,
            );
            expect(apart).toBeGreaterThanOrEqual(gap);
          }
        }
      }
    }
  });
});

describe("ScopeOrbit", () => {
  it("takes exactly four and refuses the fifth, visibly and to assistive tech", () => {
    render(<Harness scopes={many(6)} />);
    for (const i of [0, 1, 2, 3]) {
      fireEvent.click(screen.getByRole("button", { name: `نطاق ${i}` }));
    }
    const fifth = screen.getByRole("button", { name: "نطاق 4" });
    expect(fifth).toBeDisabled();
    expect(fifth).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(fifth);
    expect(screen.getByRole("button", { name: "نطاق 4" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("keeps the chosen in the tray, where each can be removed", () => {
    render(<Harness scopes={many(6)} />);
    fireEvent.click(screen.getByRole("button", { name: "نطاق 2" }));
    fireEvent.click(screen.getByRole("button", { name: "نطاق 5" }));

    const tray = screen.getByTestId("scope-orbit-tray");
    expect(tray).toHaveTextContent("نطاق 2");
    expect(tray).toHaveTextContent("نطاق 5");

    fireEvent.click(within(tray).getByRole("button", { name: "إزالة نطاق 2" }));
    expect(tray).not.toHaveTextContent("نطاق 2");
    expect(screen.getByRole("button", { name: "نطاق 2" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("colours a World's capsules by their order, each one different", () => {
    render(<Harness scopes={many(12)} />);
    const tints = screen
      .getAllByTestId("scope-star-disc")
      .map((disc) => disc.getAttribute("data-tint"));
    expect(tints).toEqual([...SCOPE_TINTS]);
  });

  it("floats every capsule on its own timing, on a ring that stands still", () => {
    render(<Harness scopes={many(8)} />);
    const floats = screen
      .getAllByTestId("scope-orbit-slot")
      .map((slot) => slot.querySelector<HTMLElement>(".akwaan-float-x"));
    expect(floats.every(Boolean)).toBe(true);
    const timings = floats.map((el) => el!.style.getPropertyValue("--float-delay"));
    expect(new Set(timings).size).toBe(8);
    // The ring does not drift: placements stay as they were drawn.
    const before = screen
      .getAllByTestId("scope-orbit-slot")
      .map((slot) => slot.style.transform);
    return new Promise<void>((resolve) =>
      setTimeout(() => {
        expect(
          screen.getAllByTestId("scope-orbit-slot").map((slot) => slot.style.transform),
        ).toEqual(before);
        resolve();
      }, 250),
    );
  });

  it("shows all of a World of five, with no arrows to step through", () => {
    render(<Harness scopes={many(5)} />);
    expect(visibleNames()).toHaveLength(5);
    expect(screen.queryByTestId("scope-orbit-window")).toBeNull();
    expect(screen.queryByRole("button", { name: "النطاقات التالية" })).toBeNull();
  });

  it("shows every Scope of a World of nine to twelve at once, with no arrows (owner, 2026-12-15)", () => {
    for (const count of [9, 12]) {
      const { unmount } = render(<Harness scopes={many(count)} />);
      expect(visibleNames()).toEqual(many(count).map((s) => s.name));
      expect(screen.queryByTestId("scope-orbit-window")).toBeNull();
      expect(
        screen.queryByRole("button", { name: "النطاقات التالية" }),
      ).toBeNull();
      // Every capsule shrunk by the same amount.
      const scales = screen
        .getAllByTestId("scope-orbit-slot")
        .map((slot) => /scale\(([\d.]+)\)/.exec(slot.style.transform)?.[1]);
      expect(new Set(scales)).toEqual(
        new Set([String(orbitGeometry(count).capsuleScale)]),
      );
      unmount();
    }
  });

  it("keeps the turning window for a World past twelve", () => {
    render(<Harness scopes={many(13)} />);
    expect(screen.getByTestId("scope-orbit-window")).toHaveTextContent("8 من 13");
    expect(visibleNames()).toHaveLength(8);
  });

  it("turns a World of twenty through all of them, eight at a time", () => {
    // Reduced motion makes each step land at once instead of easing.
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("reduce"),
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    render(<Harness scopes={many(20)} />);

    expect(screen.getByTestId("scope-orbit-window")).toHaveTextContent("8 من 20");
    expect(visibleNames()).toHaveLength(8);

    const seen = new Set(visibleNames());
    for (let turn = 0; turn < 20; turn += 1) {
      act(() => {
        fireEvent.click(screen.getByRole("button", { name: "النطاقات التالية" }));
      });
      for (const name of visibleNames()) seen.add(name);
    }
    expect(seen.size).toBe(20);
  });

  it("keeps a chosen Scope in the tray after it turns out of view", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("reduce"),
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    render(<Harness scopes={many(20)} />);
    const name = visibleNames()[0]!;
    fireEvent.click(screen.getByRole("button", { name }));
    for (let turn = 0; turn < 8; turn += 1) {
      act(() => {
        fireEvent.click(screen.getByRole("button", { name: "النطاقات التالية" }));
      });
      if (!visibleNames().includes(name)) break;
    }
    expect(visibleNames()).not.toContain(name);
    expect(screen.getByTestId("scope-orbit-tray")).toHaveTextContent(name);
  });

  it("orders focus by sortOrder, not by place on the ring", () => {
    render(<Harness scopes={many(20)} />);
    const capsules = screen.getAllByTestId("scope-capsule");
    expect(capsules.map((c) => c.getAttribute("aria-label"))).toEqual(
      many(20).map((s) => s.name),
    );
    // Every capsule is a real, reachable button, in view or not.
    for (const capsule of capsules) {
      expect(capsule.tagName).toBe("BUTTON");
      expect(capsule).not.toHaveAttribute("tabindex", "-1");
    }
  });

  it("brings a capsule that is out of view to the top when it takes focus", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("reduce"),
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    render(<Harness scopes={many(20)} />);
    expect(visibleNames()).not.toContain("نطاق 15");
    act(() => {
      screen.getByRole("button", { name: "نطاق 15" }).focus();
    });
    expect(visibleNames()).toContain("نطاق 15");
  });
});
