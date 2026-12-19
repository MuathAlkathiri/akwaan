import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TrialMedia } from "./trial-media";

const image = { type: "image" as const, url: "/try/x/a.webp", alt: "صورة" };
const audio = { type: "audio" as const, url: "/try/x/a.mp3", alt: "صوت" };
const again = () => screen.queryByRole("button", { name: "حاول مرة ثانية" });

const start = (media: typeof image | typeof audio) => {
  const onReady = vi.fn();
  const onGiveUp = vi.fn();
  const view = render(
    <TrialMedia media={media} onReady={onReady} onGiveUp={onGiveUp} />,
  );
  const node = () =>
    view.container.querySelector(media.type === "image" ? "img" : "audio")!;
  return { onReady, onGiveUp, node };
};

let play: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  play = vi
    .spyOn(HTMLMediaElement.prototype, "play")
    .mockResolvedValue(undefined) as never;
});
afterEach(() => {
  vi.useRealTimers();
});

describe("a question's picture", () => {
  it("is ready once it has loaded, straight from the page's own files", () => {
    const { onReady, node } = start(image);
    expect(node()).toHaveAttribute("src", "/try/x/a.webp");
    expect(onReady).not.toHaveBeenCalled();
    fireEvent.load(node());
    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it("offers one more try, then gives up", () => {
    const { onReady, onGiveUp, node } = start(image);
    fireEvent.error(node());
    expect(onGiveUp).not.toHaveBeenCalled();
    fireEvent.click(again()!);
    expect(again()).toBeNull();
    fireEvent.error(node());
    expect(onGiveUp).toHaveBeenCalledTimes(1);
    expect(onReady).not.toHaveBeenCalled();
  });

  it("is ready after a second try that works", () => {
    const { onReady, onGiveUp, node } = start(image);
    fireEvent.error(node());
    fireEvent.click(again()!);
    fireEvent.load(node());
    expect(onReady).toHaveBeenCalledTimes(1);
    expect(onGiveUp).not.toHaveBeenCalled();
  });

  it("does not wait for ever on a connection that hangs", () => {
    vi.useFakeTimers();
    const { onGiveUp } = start(image);
    act(() => void vi.advanceTimersByTime(12_100));
    fireEvent.click(again()!);
    act(() => void vi.advanceTimersByTime(12_100));
    expect(onGiveUp).toHaveBeenCalledTimes(1);
  });
});

describe("a question's clip", () => {
  it("is ready when the player first hears it, and can be heard again", () => {
    const { onReady, node } = start(audio);
    fireEvent.canPlay(node());
    expect(onReady).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "شغّل الصوت" }));
    expect(play).toHaveBeenCalledTimes(1);
    expect(onReady).not.toHaveBeenCalled();
    fireEvent.playing(node());
    expect(onReady).toHaveBeenCalledTimes(1);
    fireEvent.ended(node());
    fireEvent.click(screen.getByRole("button", { name: "إعادة" }));
    expect(play).toHaveBeenCalledTimes(2);
    fireEvent.playing(node());
    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it("offers one more try, then gives up", () => {
    const { onGiveUp, node } = start(audio);
    fireEvent.error(node());
    fireEvent.click(again()!);
    fireEvent.error(node());
    expect(onGiveUp).toHaveBeenCalledTimes(1);
  });

  it("does not wait for ever after the tap, but does before it", () => {
    vi.useFakeTimers();
    const { onGiveUp } = start(audio);
    act(() => void vi.advanceTimersByTime(60_000));
    expect(again()).toBeNull();
    for (let attempt = 0; attempt < 2; attempt += 1) {
      fireEvent.click(screen.getByRole("button", { name: "شغّل الصوت" }));
      act(() => void vi.advanceTimersByTime(12_100));
      if (again()) fireEvent.click(again()!);
    }
    expect(onGiveUp).toHaveBeenCalledTimes(1);
  });

  it("keeps the question when a replay fails after it was heard", () => {
    const { onGiveUp, node } = start(audio);
    fireEvent.click(screen.getByRole("button", { name: "شغّل الصوت" }));
    fireEvent.playing(node());
    fireEvent.error(node());
    expect(again()).toBeNull();
    expect(onGiveUp).not.toHaveBeenCalled();
  });
});
