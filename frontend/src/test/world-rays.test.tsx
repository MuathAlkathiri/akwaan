import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { WorldRays } from "@/components/akwaan/world-rays";

/** The shared World rays: a background the board and the lobby both draw. */
describe("WorldRays", () => {
  it("is hidden from screen readers and never takes a click", () => {
    const { container } = render(<WorldRays color="#D9F5E5" />);
    const rays = container.firstElementChild as HTMLElement;
    expect(rays.getAttribute("aria-hidden")).toBe("true");
    expect(rays.className).toContain("pointer-events-none");
    expect(rays.className).toContain("inset-0");
  });

  it("sets the World's colour as --world-ray and never a white gap", () => {
    const { container } = render(<WorldRays color="#DAF1FF" />);
    const rays = container.firstElementChild as HTMLElement;
    expect(rays.style.getPropertyValue("--world-ray")).toBe("#DAF1FF");
    expect(rays.dataset.worldRay).toBe("#DAF1FF");
  });

  it("glows softly around the centre it is given, with no rays", () => {
    const { container } = render(
      <WorldRays color="#EFEAFC" centerX={212.5} centerY="40%" />,
    );
    const rays = container.firstElementChild as HTMLElement;
    const gradient = rays.getAttribute("style") ?? "";
    expect(gradient).toContain("radial-gradient(75% 85% at 212.5px 40%");
    expect(gradient).not.toContain("conic");
  });

  it("defaults to the middle of its box", () => {
    const { container } = render(<WorldRays color="#EFEAFC" />);
    const gradient =
      (container.firstElementChild as HTMLElement).getAttribute("style") ?? "";
    expect(gradient).toContain("at 50% 50%");
  });
});
