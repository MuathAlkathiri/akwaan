import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { metadata } from "@/app/voice-test/page";
import { isAnswer, resultText, sumNumber } from "@/features/voice-test/results";
import type { CallView } from "@/features/voice-test/voice-call";
import { VoiceTestPage } from "@/features/voice-test/voice-test-page";

const call = vi.hoisted(() => ({
  tell: (_view: unknown) => {},
  join: vi.fn(async () => ({ room: "abcdefgh" })),
}));
vi.mock("@/features/voice-test/voice-call", () => ({
  PeerCall: class {
    constructor(tell: (view: unknown) => void) {
      call.tell = tell;
    }
    join = call.join;
    setMic = async () => {};
    levels = async () => ({ phones: {} });
    close = () => {};
  },
}));
const tell = (view: CallView) => act(() => call.tell(view));

describe("/voice-test", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/voice-test");
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockReturnValue();
  });

  it("is kept out of search", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it("is not there while the switch is off", () => {
    render(<VoiceTestPage />);
    tell({ link: "off", phones: [] });
    expect(screen.getByTestId("state-404")).toBeInTheDocument();
  });

  it("lets a phone with no microphone in, and says who never connected", async () => {
    render(<VoiceTestPage />);
    tell({ link: "ready", phones: [] });
    await act(async () => screen.getByRole("button", { name: "ادخل" }).click());
    expect(call.join).toHaveBeenCalledWith(undefined);
    expect(window.location.search).toBe("?room=abcdefgh");
    tell({
      link: "ready",
      me: 1,
      phones: [{ id: "x", number: 2, state: "failed", sound: null }],
    });
    expect(screen.getByText("بدون مايك")).toBeInTheDocument();
    expect(screen.getByText("ما اتصلوا")).toBeInTheDocument();
  });
});

describe("the result", () => {
  it("numbers what happened, with its verdict", () => {
    expect(
      resultText("iPhone", [
        { at: 1, step: "السماح للمايك", ok: true, note: "0.2 ث" },
        { at: 9, step: "رجعت للصفحة" },
      ]),
    ).toBe(
      "اختبار الصوت\niPhone\n\n1. (1 ث) السماح للمايك: تمام، 0.2 ث\n2. (9 ث) رجعت للصفحة",
    );
  });

  it("knows the sum's answer however it is written", () => {
    const sum = sumNumber(0);
    expect(sum.answer).toBe(5);
    for (const heard of ["5", "٥", "الجواب خمسة", "خَمسه"]) {
      expect(isAnswer(heard, sum)).toBe(true);
    }
    expect(isAnswer("15", sum)).toBe(false);
  });
});
