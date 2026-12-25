import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MicAsk } from "@/features/live-game-session/components/mic-ask";
import { useBombVoiceInput } from "@/features/live-game-session/hooks/use-bomb-voice-input";
import {
  askForMic,
  MIC_ASK_TIMEOUT_MS,
  resetMicPermission,
  useMicPermission,
} from "@/features/live-game-session/mic-permission";

/** The phone asks for the microphone while its player joins, not in the bomb. */
class FakeRecognition {
  static instances: FakeRecognition[] = [];
  started = 0;
  aborted = 0;
  onaudiostart: (() => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  constructor() {
    FakeRecognition.instances.push(this);
  }
  start() {
    this.started += 1;
  }
  stop() {}
  abort() {
    this.aborted += 1;
  }
}

const w = window as unknown as Record<string, unknown>;
const stopTrack = vi.fn();
const getUserMedia = vi.fn();
const query = vi.fn();
const engines = () => FakeRecognition.instances;

function browser(vendor: "Apple Computer, Inc." | "Google Inc.") {
  vi.spyOn(navigator, "vendor", "get").mockReturnValue(vendor);
}

const button = () => screen.findByRole("button", { name: "شغّل المايك" });

beforeEach(() => {
  resetMicPermission();
  FakeRecognition.instances = [];
  w.webkitSpeechRecognition = FakeRecognition;
  stopTrack.mockReset();
  getUserMedia.mockReset().mockResolvedValue({
    getTracks: () => [{ stop: stopTrack }],
  });
  query.mockReset().mockResolvedValue({ state: "prompt" });
  Object.defineProperty(navigator, "permissions", {
    configurable: true,
    value: { query },
  });
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia },
  });
  browser("Google Inc.");
});

afterEach(() => {
  delete w.webkitSpeechRecognition;
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("the button on a waiting phone", () => {
  it("shows when the browser has not been asked, and goes once allowed", async () => {
    render(<MicAsk explainBlocked />);
    await userEvent.click(await button());
    await waitFor(() =>
      expect(screen.queryByTestId("mic-ask")).toBeNull(),
    );
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    // Let go at once: no recording light in the lobby.
    expect(stopTrack).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("mic-blocked")).toBeNull();
  });

  it("is not there when it is already allowed, and nothing is asked", async () => {
    query.mockResolvedValue({ state: "granted" });
    const { container } = render(<MicAsk explainBlocked />);
    await act(async () => {});
    expect(container).toBeEmptyDOMElement();
    act(() => askForMic());
    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it("says how to undo a refusal, only where there is room for it", async () => {
    query.mockResolvedValue({ state: "denied" });
    const { container, rerender } = render(<MicAsk explainBlocked />);
    expect(await screen.findByTestId("mic-blocked")).toHaveTextContent(
      "اكتب إجاباتك",
    );
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<MicAsk />);
    expect(container).toBeEmptyDOMElement();
  });

  it("stays after a question that was closed without an answer", async () => {
    getUserMedia.mockRejectedValue({ name: "NotAllowedError" });
    render(<MicAsk explainBlocked />);
    await userEvent.click(await button());
    expect(await button()).toBeInTheDocument();
  });

  it("shows nothing in a browser without speech recognition", async () => {
    delete w.webkitSpeechRecognition;
    const { container } = render(<MicAsk explainBlocked />);
    await act(async () => {});
    act(() => askForMic());
    expect(container).toBeEmptyDOMElement();
    expect(getUserMedia).not.toHaveBeenCalled();
  });
});

describe("asking on an iPhone", () => {
  beforeEach(() => {
    browser("Apple Computer, Inc.");
    query.mockRejectedValue(new TypeError("not supported"));
  });

  it("asks through speech recognition inside the tap, and lets go", async () => {
    const { result } = renderHook(() => useMicPermission());
    await act(async () => {});
    expect(result.current).toBe("unasked");
    act(() => {
      askForMic();
      // Started before the tap's own call has returned.
      expect(engines()[0]!.started).toBe(1);
    });
    expect(result.current).toBe("asking");
    act(() => askForMic());
    expect(engines()).toHaveLength(1);
    await act(async () => engines()[0]!.onaudiostart!());
    expect(result.current).toBe("allowed");
    expect(engines()[0]!.aborted).toBe(1);
    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it.each(["not-allowed", "service-not-allowed"])(
    "knows it is blocked on %s",
    async (error) => {
      const { result } = renderHook(() => useMicPermission());
      act(() => askForMic());
      await act(async () => engines()[0]!.onerror!({ error }));
      expect(result.current).toBe("blocked");
    },
  );

  it("gives up on a question nobody reports back on", async () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useMicPermission());
    act(() => askForMic());
    await act(async () => {
      await vi.advanceTimersByTimeAsync(MIC_ASK_TIMEOUT_MS);
    });
    expect(result.current).toBe("unasked");
    expect(engines()[0]!.aborted).toBe(1);
  });

  it("keeps the bomb's own engine off until the question is answered", async () => {
    act(() => askForMic());
    renderHook(() =>
      useBombVoiceInput({
        enabled: true,
        connection: "connected",
        lifecycleKey: "turn-1",
        onAnswer: vi.fn(),
        onSkip: vi.fn(),
      }),
    );
    await act(async () => {});
    expect(engines()).toHaveLength(1);
    await act(async () => engines()[0]!.onaudiostart!());
    await waitFor(() => expect(engines()).toHaveLength(2));
    expect(engines()[1]!.started).toBe(1);
  });

  it("does not offer the button after the bomb was refused the mic", async () => {
    const permission = renderHook(() => useMicPermission());
    renderHook(() =>
      useBombVoiceInput({
        enabled: true,
        connection: "connected",
        lifecycleKey: "turn-1",
        onAnswer: vi.fn(),
        onSkip: vi.fn(),
      }),
    );
    await waitFor(() => expect(engines()).toHaveLength(1));
    act(() => engines()[0]!.onerror!({ error: "not-allowed" }));
    expect(permission.result.current).toBe("blocked");
  });
});
