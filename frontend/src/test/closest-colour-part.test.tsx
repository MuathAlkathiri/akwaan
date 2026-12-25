import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ColourPartPicture,
  colourPartPixels,
  useColourPart,
} from "@/features/live-game-session/components/closest-colour-part";
import { loadImage } from "@/features/live-game-session/match/result-card-image";

vi.mock("@/features/live-game-session/match/result-card-image", () => ({
  loadImage: vi.fn(),
}));

const pixel = (light: number, alpha = 255) => [light, light, light, alpha];

describe("painting the asked part", () => {
  // One pixel inside the part (the cover is open there), one outside it.
  const layers = {
    width: 2,
    height: 1,
    picture: new Uint8ClampedArray([...pixel(120), ...pixel(120)]),
    cover: new Uint8ClampedArray([...pixel(120, 0), ...pixel(120)]),
  };

  it("leaves everything grey until a colour is chosen", () => {
    expect([...colourPartPixels(layers, null)]).toEqual([
      ...pixel(120),
      ...pixel(120),
    ]);
  });

  it("colours the part and nothing else", () => {
    const [r, g, b, , ...outside] = colourPartPixels(layers, 240);
    expect(b).toBeGreaterThan(r! + 60);
    expect(b).toBeGreaterThan(g! + 60);
    expect(outside).toEqual(pixel(120));
  });

  it("keeps the part's light and shade", () => {
    const shaded = {
      ...layers,
      picture: new Uint8ClampedArray([...pixel(60), ...pixel(180)]),
      cover: new Uint8ClampedArray([...pixel(60, 0), ...pixel(180, 0)]),
    };
    const out = colourPartPixels(shaded, 0);
    const light = (at: number) =>
      0.3 * out[at]! + 0.59 * out[at + 1]! + 0.11 * out[at + 2]!;
    expect(light(0)).toBeCloseTo(60, -0.5);
    expect(light(4)).toBeCloseTo(180, -0.5);
  });
});

describe("the picture on the phone", () => {
  const urls = {
    picture: "/colour-parts/q/v/picture.webp",
    cover: "/colour-parts/q/v/cover.webp",
  };
  const put = vi.fn();
  const image = { naturalWidth: 1, naturalHeight: 1 } as HTMLImageElement;
  let readable = true;

  beforeEach(() => {
    put.mockReset();
    readable = true;
    vi.mocked(loadImage).mockReset();
    vi.stubGlobal(
      "ImageData",
      class {
        constructor(
          public data: Uint8ClampedArray,
          public width: number,
        ) {}
      },
    );
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      () =>
        ({
          clearRect: vi.fn(),
          drawImage: vi.fn(),
          getImageData: () => {
            if (!readable) throw new DOMException("tainted", "SecurityError");
            return { data: new Uint8ClampedArray(pixel(120, 0)) };
          },
          putImageData: put,
        }) as never,
    );
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  function Phone({ hue }: { hue: number | null }) {
    const part = useColourPart(urls);
    return part ? (
      <ColourPartPicture part={part} hue={hue} label="صورة" />
    ) : (
      <span>circle</span>
    );
  }
  const show = async (hue: number | null) => {
    const view = render(<Phone hue={hue} />);
    await act(() => new Promise((done) => setTimeout(done, 0)));
    return view;
  };

  it("repaints on every move and asks the server for nothing more", async () => {
    vi.mocked(loadImage).mockResolvedValue(image);
    const { rerender } = await show(null);
    expect(screen.getByRole("img", { name: "صورة" })).toBeInTheDocument();
    const painted = () => [...(put.mock.lastCall![0] as ImageData).data];
    const grey = painted();
    rerender(<Phone hue={0} />);
    const red = painted();
    rerender(<Phone hue={240} />);
    expect(red).not.toEqual(grey);
    expect(painted()).not.toEqual(red);
    expect(loadImage).toHaveBeenCalledTimes(2);
  });

  it("falls back to the circle when a layer does not load", async () => {
    vi.mocked(loadImage).mockResolvedValueOnce(image).mockResolvedValue(null);
    await show(120);
    expect(loadImage).toHaveBeenCalledTimes(2);
    expect(screen.getByText("circle")).toBeInTheDocument();
  });

  it("falls back to the circle when the layers cannot be read", async () => {
    vi.mocked(loadImage).mockResolvedValue(image);
    readable = false;
    await show(120);
    expect(loadImage).toHaveBeenCalledTimes(2);
    expect(screen.getByText("circle")).toBeInTheDocument();
  });
});
