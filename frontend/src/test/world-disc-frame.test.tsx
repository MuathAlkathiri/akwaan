import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { WorldDisc } from "@/features/worlds/components/world-disc";
import type { PlayableWorld } from "@/features/worlds/types";

/**
 * The frame round a World's picture.
 *
 * World art is a transparent square that already carries its own glow and
 * ground shadow. The frame's job is to add an orbit and nothing else: a disc
 * behind the picture, a clip round it or a second copy of it is what made the
 * planet look set into a coin.
 */
function world(overrides: Partial<PlayableWorld> = {}): PlayableWorld {
  return {
    id: "world-1",
    name: "عالم",
    slug: "world",
    sortOrder: 0,
    scopeCount: 3,
    challengeConfigurationCount: 4,
    ...overrides,
  };
}

const art = { url: "/uploads/world-content/worlds/planet.webp" };

describe("the World frame", () => {
  it("draws the picture once, with no disc behind it and no clip", () => {
    const { container } = render(<WorldDisc world={world({ icon: art })} />);

    expect(container.querySelectorAll("img")).toHaveLength(1);
    expect(screen.queryByTestId("world-disc-placeholder")).toBeNull();
    const slot = screen.getByTestId("world-artwork");
    expect(slot.className).not.toMatch(/overflow-hidden|rounded-full/);
    expect(slot.style.background).toBe("");
  });

  it("draws the picture larger than its box, so the planet fills the box", () => {
    render(<WorldDisc world={world({ icon: art })} />);

    expect(
      parseFloat(screen.getByTestId("world-artwork").style.width),
    ).toBeGreaterThan(120);
  });

  it("wraps the orbit: one half behind the picture, one half over it", () => {
    const { container } = render(<WorldDisc world={world({ icon: art })} />);

    const order = [...container.firstElementChild!.children].map((node) =>
      node.tagName.toLowerCase(),
    );
    expect(order).toEqual(["svg", "span", "svg"]);
  });

  it("gives a World with no picture a plain disc instead of an empty orbit", () => {
    const { container } = render(<WorldDisc world={world()} />);

    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByTestId("world-disc-placeholder")).toBeInTheDocument();
  });
});
