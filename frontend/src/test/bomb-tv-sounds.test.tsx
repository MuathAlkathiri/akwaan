import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useBombTvSounds } from "@/features/live-game-session/components/use-bomb-tv-sounds";

/** The room hears how a question closed, as its answer appears in the box. */
const played = vi.hoisted(() => [] as Array<[string, number?]>);
vi.mock(
  "@/features/live-game-session/match/components/stage/play-sound",
  () => ({
    usePlaySound: () => (name: string, i?: number) =>
      played.push(i === undefined ? [name] : [name, i]),
  }),
);
beforeEach(() => {
  played.length = 0;
});

type Input = Parameters<typeof useBombTvSounds>[0];
const running: Input = {
  enabled: true,
  ticking: true,
  clockKey: "a",
  seconds: 30,
  audioItem: false,
  wrongRevision: undefined,
  closed: undefined,
  boom: false,
};
const right = { at: "2026-01-01T00:00:10.000Z", right: true };
const skipped = { at: "2026-01-01T00:00:20.000Z", right: false };
const screenOn = (first: Input) =>
  renderHook((input: Input) => useBombTvSounds(input), { initialProps: first });

describe("القنبلة's sounds when a question closes", () => {
  it("plays the short right sound once", () => {
    const room = screenOn(running);
    const beat = { ...running, ticking: false, closed: right };
    room.rerender(beat);
    room.rerender({ ...beat });
    expect(played).toEqual([["right", 1]]);
    // The beat is over, then an older snapshot shows it again.
    room.rerender(running);
    room.rerender(beat);
    expect(played).toEqual([["right", 1]]);
  });

  it("plays the quiet skip sound for a skip, never the right one", () => {
    const room = screenOn(running);
    room.rerender({ ...running, ticking: false, closed: skipped });
    expect(played).toEqual([["skip"]]);
  });

  it("plays each outcome of a run", () => {
    const room = screenOn(running);
    room.rerender({ ...running, ticking: false, closed: right });
    room.rerender(running);
    room.rerender({ ...running, ticking: false, closed: skipped });
    expect(played).toEqual([["right", 1], ["skip"]]);
  });

  it("stays silent on a screen reloaded in the middle of the beat", () => {
    const beat = { ...running, ticking: false, closed: right };
    const room = screenOn(beat);
    room.rerender({ ...beat });
    room.rerender(running);
    expect(played).toEqual([]);
  });

  it("stays silent off the room's screen", () => {
    const phone = { ...running, enabled: false };
    const room = screenOn(phone);
    room.rerender({ ...phone, ticking: false, closed: right });
    act(() => undefined);
    expect(played).toEqual([]);
  });
});
