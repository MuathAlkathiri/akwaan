import { act, fireEvent, render, screen } from "@testing-library/react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from "vitest";
import { useBoundedAudio } from "@/features/live-game-session/hooks/use-bounded-audio";

function Clip() {
  const ref = useBoundedAudio({
    src: "/uploads/clip.mp3",
    seconds: 4,
    autoStart: false,
  });
  return <audio ref={ref} data-testid="clip" />;
}

describe("the bought seconds of a song", () => {
  let pause: MockInstance;
  beforeEach(() => {
    vi.useFakeTimers();
    pause = vi
      .spyOn(HTMLMediaElement.prototype, "pause")
      .mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("are not spent while the phone waits for the file", () => {
    render(<Clip />);
    const clip = screen.getByTestId("clip");
    fireEvent.play(clip);
    fireEvent.waiting(clip);
    act(() => void vi.advanceTimersByTime(10_000));
    expect(pause).not.toHaveBeenCalled();

    fireEvent.playing(clip);
    act(() => void vi.advanceTimersByTime(4_000));
    expect(pause).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(200));
    expect(pause).toHaveBeenCalledTimes(1);
  });
});
