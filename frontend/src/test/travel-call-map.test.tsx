import { readFileSync } from "node:fs";
import path from "node:path";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  forgetTravelCallMaps,
  TravelCallMap,
} from "@/features/live-game-session/components/travel-call-map";
import {
  mapProjection,
  type TravelCallMapFile,
} from "@/features/live-game-session/match/travel-call-map.geometry";

const mapFile = JSON.parse(
  readFileSync(
    path.resolve(
      __dirname,
      "../../public/maps/travel-call/western-europe.json",
    ),
    "utf8",
  ),
) as TravelCallMapFile;
const project = mapProjection(mapFile);

/** The drawing on a phone: the frame at its own size, 10 px in, 200 down. */
const WIDTH = 354;
const HEIGHT = 392;
const LEFT = 10;
const TOP = 200;
const FINGER_GAP = 56;
const ROME = { lat: 41.9, lng: 12.5 };
const LONDON = { lat: 51.5, lng: -0.12 };
const LIVERPOOL = { lat: 53.43, lng: -2.96 };

/** jsdom has no PointerEvent, so its events would carry no position. */
class TestPointerEvent extends MouseEvent {
  readonly pointerId: number;
  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init);
    this.pointerId = init.pointerId ?? 0;
  }
}

const load = vi.fn();
const finger = (clientX: number, clientY: number) => ({
  pointerId: 1,
  clientX,
  clientY,
  button: 0,
});
const surface = () => screen.getByTestId("travel-call-map-surface");
const pinAt = (slot: string) => {
  const { left, top } = screen.getByTestId(`travel-call-pin-${slot}`).style;
  return { x: parseFloat(left), y: parseFloat(top) };
};

beforeEach(() => {
  forgetTravelCallMaps();
  load.mockReset();
  load.mockResolvedValue({ ok: true, json: async () => mapFile });
  vi.stubGlobal("fetch", load);
  vi.stubGlobal("PointerEvent", TestPointerEvent);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(LEFT, TOP, WIDTH, HEIGHT),
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("the travel-call map", () => {
  it("reports the place under the pin's tip once, when the finger lifts", async () => {
    const onPin = vi.fn();
    render(
      <TravelCallMap
        mapKey="western-europe"
        view="phone"
        slot="1"
        pins={[]}
        onPin={onPin}
      />,
    );
    await screen.findByTestId("travel-call-map-land");
    fireEvent.pointerDown(surface(), finger(100, 500));
    fireEvent.pointerMove(surface(), finger(180, 450));
    fireEvent.pointerMove(surface(), finger(200, 430));
    expect(onPin).not.toHaveBeenCalled();
    expect(pinAt("1")).toEqual({ x: 190, y: 430 - FINGER_GAP - TOP });
    fireEvent.pointerUp(surface(), finger(200, 430));

    expect(onPin).toHaveBeenCalledTimes(1);
    const at = onPin.mock.calls[0]![0] as { lat: number; lng: number };
    const [x, y] = project([at.lng, at.lat])!;
    expect(x).toBeCloseTo(190, 0);
    expect(y).toBeCloseTo(430 - FINGER_GAP - TOP, 0);
  });

  it("keeps the tip on the map when the finger leaves it, and ignores a second finger", async () => {
    const onPin = vi.fn();
    render(
      <TravelCallMap
        mapKey="western-europe"
        view="phone"
        slot="1"
        pins={[]}
        onPin={onPin}
      />,
    );
    await screen.findByTestId("travel-call-map-land");
    fireEvent.pointerDown(surface(), finger(100, 500));
    fireEvent.pointerMove(surface(), { ...finger(40, 300), pointerId: 2 });
    expect(pinAt("1").x).toBe(90);
    fireEvent.pointerMove(surface(), finger(900, 900));
    expect(pinAt("1")).toEqual({ x: WIDTH, y: HEIGHT });
    fireEvent.pointerCancel(surface(), finger(900, 900));
    expect(onPin).not.toHaveBeenCalled();
    expect(screen.queryByTestId("travel-call-pin-1")).toBeNull();
  });

  it("does not move without onPin", async () => {
    render(
      <TravelCallMap
        mapKey="western-europe"
        view="phone"
        pins={[{ slot: "2", at: ROME }]}
      />,
    );
    await screen.findByTestId("travel-call-map-land");
    const before = pinAt("2");
    fireEvent.pointerDown(surface(), finger(100, 500));
    fireEvent.pointerMove(surface(), finger(200, 430));
    fireEvent.keyDown(surface(), { key: "ArrowLeft" });
    expect(pinAt("2")).toEqual(before);
    expect(screen.queryByTestId("travel-call-magnifier")).toBeNull();
    expect(surface()).not.toHaveAttribute("tabindex");
  });

  it("shows the magnifier only while dragging, away from the finger", async () => {
    render(
      <TravelCallMap
        mapKey="western-europe"
        view="phone"
        slot="1"
        pins={[]}
        onPin={vi.fn()}
      />,
    );
    await screen.findByTestId("travel-call-map-land");
    expect(screen.queryByTestId("travel-call-magnifier")).toBeNull();
    fireEvent.pointerDown(surface(), finger(LEFT + 60, 500));
    expect(screen.getByTestId("travel-call-magnifier")).toHaveAttribute(
      "data-side",
      "right",
    );
    fireEvent.pointerMove(surface(), finger(LEFT + 300, TOP + 110));
    expect(screen.getByTestId("travel-call-magnifier")).toHaveAttribute(
      "data-side",
      "left",
    );
    fireEvent.pointerUp(surface(), finger(LEFT + 300, TOP + 110));
    expect(screen.queryByTestId("travel-call-magnifier")).toBeNull();
  });

  it("zooms the reveal to hold every point with room around it", async () => {
    render(
      <TravelCallMap
        mapKey="western-europe"
        view={{ fit: [LIVERPOOL, LONDON, ROME] }}
        answer={LIVERPOOL}
        pins={[
          { slot: "1", at: LONDON, large: true },
          { slot: "2", at: ROME },
        ]}
      />,
    );
    await screen.findByTestId("travel-call-map-land");
    const star = screen.getByTestId("travel-call-answer").style;
    for (const { x, y } of [
      pinAt("1"),
      pinAt("2"),
      { x: parseFloat(star.left), y: parseFloat(star.top) },
    ]) {
      expect(x).toBeGreaterThanOrEqual(WIDTH * 0.12 - 0.5);
      expect(x).toBeLessThanOrEqual(WIDTH * 0.88 + 0.5);
      expect(y).toBeGreaterThanOrEqual(HEIGHT * 0.12 - 0.5);
      expect(y).toBeLessThanOrEqual(HEIGHT * 0.88 + 0.5);
    }
    // Nearer together than on the whole map.
    const whole = Math.hypot(
      project([ROME.lng, ROME.lat])![0] - project([LONDON.lng, LONDON.lat])![0],
      project([ROME.lng, ROME.lat])![1] - project([LONDON.lng, LONDON.lat])![1],
    );
    const a = pinAt("1");
    const b = pinAt("2");
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(whole);
  });

  it("moves the pin with the arrow keys and reports it on Enter", async () => {
    const onPin = vi.fn();
    render(
      <TravelCallMap
        mapKey="western-europe"
        view="phone"
        slot="1"
        pins={[{ slot: "1", at: ROME }]}
        onPin={onPin}
      />,
    );
    await screen.findByTestId("travel-call-map-land");
    const before = pinAt("1");
    fireEvent.keyDown(surface(), { key: "ArrowLeft" });
    fireEvent.keyDown(surface(), { key: "ArrowUp" });
    const after = pinAt("1");
    expect(after.x).toBeLessThan(before.x);
    expect(after.y).toBeLessThan(before.y);
    expect(onPin).not.toHaveBeenCalled();
    fireEvent.keyDown(surface(), { key: "Enter" });
    expect(onPin).toHaveBeenCalledTimes(1);
    expect(onPin.mock.calls[0]![0].lng).toBeLessThan(ROME.lng);
  });

  it("says the map did not open, and opens it on the retry", async () => {
    load.mockRejectedValueOnce(new Error("offline"));
    render(<TravelCallMap mapKey="western-europe" view="tv" pins={[]} />);
    expect(await screen.findByText("الخريطة ما فتحت")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "حاول مرة ثانية" }));
    expect(
      await screen.findByTestId("travel-call-map-land"),
    ).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("downloads each map once", async () => {
    const first = render(
      <TravelCallMap mapKey="western-europe" view="tv" pins={[]} />,
    );
    await screen.findByTestId("travel-call-map-land");
    first.unmount();
    render(<TravelCallMap mapKey="western-europe" view="phone" pins={[]} />);
    await screen.findByTestId("travel-call-map-land");
    expect(load).toHaveBeenCalledTimes(1);
  });
});
