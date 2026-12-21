import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CLOSEST_VOICE_MIMIC_MODE,
  formatClosestValue,
} from "@/features/live-game-session/closest-value";
import { closestRevealAdapter } from "@/features/live-game-session/match/reveal/adapters/closest";
import type {
  GameplayRuntimeSnapshot,
  LiveSessionSnapshot,
} from "@/features/live-game-session/model";
import type { MatchChallengeResult } from "@/features/live-game-session/match/types";

const mocks = vi.hoisted(() => ({
  gameplayCommand: vi.fn(),
  resync: vi.fn(),
  remaining: {} as Record<string, number>,
  phone: false,
  submitClosestVoiceMimic: vi.fn(),
  fetchVoiceMimicClipBlobUrl: vi.fn(),
  resolveLiveSessionAuthToken: vi.fn(),
  consentToKeepVoiceClip: vi.fn(),
}));

vi.mock("@/features/live-game-session/hooks/live-session-context", () => ({
  useLiveSession: () => ({
    connection: "connected",
    gameplayCommand: mocks.gameplayCommand,
    resync: mocks.resync,
    snapshot: {
      sessionId: "session-1",
      teams: [
        { id: "team-1", name: "الفريق الأول", active: true },
        { id: "team-2", name: "الفريق الثاني", active: true },
      ],
      participants: [
        { id: "player-1", displayName: "معاذ", role: "team-player" },
        { id: "player-2", displayName: "سارة", role: "team-player" },
      ],
    },
  }),
}));

vi.mock("@/features/live-game-session/hooks/use-interaction-deadline", () => ({
  useInteractionDeadline: (deadlineAt?: string, terminal = false) =>
    !deadlineAt || terminal ? undefined : mocks.remaining[deadlineAt],
}));

vi.mock(
  "@/features/live-game-session/match/components/mobile-gameplay-shell",
  async (original) => ({
    ...(await original<
      typeof import("@/features/live-game-session/match/components/mobile-gameplay-shell")
    >()),
    useMobileSurface: () => mocks.phone,
  }),
);

vi.mock(
  "@/features/live-game-session/api/live-session-api",
  async (original) => ({
    ...(await original<
      typeof import("@/features/live-game-session/api/live-session-api")
    >()),
    submitClosestVoiceMimic: mocks.submitClosestVoiceMimic,
    consentToKeepVoiceClip: mocks.consentToKeepVoiceClip,
    fetchVoiceMimicClipBlobUrl: mocks.fetchVoiceMimicClipBlobUrl,
    resolveLiveSessionAuthToken: mocks.resolveLiveSessionAuthToken,
  }),
);

import { VoiceMimicRecorder } from "@/features/live-game-session/components/voice-mimic-recorder";
import { ClosestGameplayPanel } from "@/features/live-game-session/components/closest-gameplay-panel";
import { ClosestResultRecap } from "@/features/live-game-session/match/components/closest-result-recap";

const DEADLINE = "2026-01-01T00:00:20.000Z";

const voiceMimicItem = {
  id: "item-voice-1",
  prompt: "قلّد صوت لوفي وهو يصيح!",
  media: {
    type: "audio" as const,
    url: "https://cdn.example/luffy.mp3",
  },
  slider: {
    mode: "voice-mimic" as const,
    min: 0,
    max: 100,
    step: 1,
    clipKind: "speech" as const,
    maxRecordSeconds: 6,
    targetTranscript: "سأصبح ملك القراصنة!",
  },
};

const makeRuntime = (modeState: Record<string, unknown> = {}) =>
  ({
    runtimeId: "runtime-1",
    sessionId: "session-1",
    status: "round-active",
    revision: 1,
    mode: { key: "closest", version: 1, stateSchemaVersion: 1 },
    modeState: {
      currentItemJson: JSON.stringify(voiceMimicItem),
      teamIdsJson: JSON.stringify(["team-1", "team-2"]),
      submissionStatusJson: JSON.stringify({
        "team-1": false,
        "team-2": false,
      }),
      assignedParticipantIdsJson: JSON.stringify({
        "team-1": "player-1",
        "team-2": "player-2",
      }),
      currentItemIndex: 0,
      phase: "collecting",
      deadlineAt: DEADLINE,
      // Recording already open: the clip has been heard.
      recordOpensAt: "2020-01-01T00:00:00.000Z",
      actorTeamId: "team-1",
      isAssignedActor: true,
      assignmentSequence: 3,
      ...modeState,
    },
    activeRound: {
      id: "round-1",
      sequence: 1,
      status: "active",
      modeState: {},
      transitionRevision: 1,
      createdAt: "2026-01-01T00:00:00.000Z",
    },
    completedRounds: [],
    transitions: [],
    availableActions: ["mode:submit-estimate"],
    serverTimestamp: "2026-01-01T00:00:00.000Z",
  }) satisfies GameplayRuntimeSnapshot;

class FakeMediaRecorder {
  static isTypeSupported = vi.fn((type: string) =>
    type.startsWith("audio/webm"),
  );
  static instances: FakeMediaRecorder[] = [];

  state: "inactive" | "recording" | "paused" = "inactive";
  mimeType: string;
  ondataavailable: ((event: BlobEvent) => void) | null = null;
  onstop: (() => void) | null = null;
  onerror: (() => void) | null = null;

  constructor(
    public stream: MediaStream,
    options?: MediaRecorderOptions,
  ) {
    this.mimeType = options?.mimeType ?? "audio/webm";
    FakeMediaRecorder.instances.push(this);
  }

  start() {
    this.state = "recording";
  }

  stop() {
    if (this.state === "inactive") return;
    this.state = "inactive";
    const blob = new Blob(["fake-audio-bytes"], { type: this.mimeType });
    this.ondataavailable?.({ data: blob } as BlobEvent);
    this.onstop?.();
  }
}

/** Plays `audio` on a hand-driven clock and checks where it is stopped. */
function expectClipPausesAtFour(audio: HTMLAudioElement) {
  let position = 0;
  Object.defineProperty(audio, "currentTime", {
    configurable: true,
    get: () => position,
    set: (value: number) => {
      position = value;
    },
  });
  const pause = vi.mocked(HTMLMediaElement.prototype.pause);
  pause.mockClear();
  fireEvent.play(audio);
  position = 3.9;
  fireEvent.timeUpdate(audio);
  expect(pause).not.toHaveBeenCalled();
  position = 4.1;
  fireEvent.timeUpdate(audio);
  expect(pause).toHaveBeenCalledTimes(1);
  expect(position).toBe(4);
}

describe("مين أقرب — تقليد الصوت (voice-mimic)", () => {
  const originalMediaDevices = navigator.mediaDevices;
  const originalMediaRecorder = globalThis.MediaRecorder;
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;

  let trackStopSpy: ReturnType<typeof vi.fn>;
  let getUserMediaMock: ReturnType<typeof vi.fn>;
  let createObjectUrlSpy: ReturnType<typeof vi.fn<[Blob | MediaSource], string>>;
  let revokeObjectUrlSpy: ReturnType<typeof vi.fn<[string], void>>;

  beforeEach(() => {
    mocks.gameplayCommand.mockReset();
    mocks.resync.mockReset();
    mocks.submitClosestVoiceMimic.mockReset();
    mocks.consentToKeepVoiceClip.mockReset().mockResolvedValue(undefined);
    mocks.fetchVoiceMimicClipBlobUrl.mockReset();
    mocks.resolveLiveSessionAuthToken.mockReset();
    mocks.resolveLiveSessionAuthToken.mockReturnValue("participant-token-123");
    // Recording is open: the clip has played.
    mocks.remaining = { [DEADLINE]: 20_000, "2020-01-01T00:00:00.000Z": 0 };
    mocks.phone = false;

    FakeMediaRecorder.instances = [];
    FakeMediaRecorder.isTypeSupported.mockClear();
    trackStopSpy = vi.fn();
    const fakeStream = {
      getTracks: () => [{ stop: trackStopSpy }],
    } as unknown as MediaStream;
    getUserMediaMock = vi.fn().mockResolvedValue(fakeStream);

    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia: getUserMediaMock },
    });
    Object.defineProperty(globalThis, "MediaRecorder", {
      configurable: true,
      value: FakeMediaRecorder,
    });

    let blobCounter = 0;
    createObjectUrlSpy = vi.fn<[Blob | MediaSource], string>(
      () => `blob:voice-test-${++blobCounter}`,
    );
    revokeObjectUrlSpy = vi.fn<[string], void>();
    URL.createObjectURL = createObjectUrlSpy;
    URL.revokeObjectURL = revokeObjectUrlSpy;
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(() =>
      Promise.resolve(),
    );
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: originalMediaDevices,
    });
    Object.defineProperty(globalThis, "MediaRecorder", {
      configurable: true,
      value: originalMediaRecorder,
    });
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
  });

  describe("formatClosestValue", () => {
    it("formats voice-mimic scores as rounded percentages", () => {
      const slider = {
        mode: CLOSEST_VOICE_MIMIC_MODE,
        min: 0,
        max: 100,
      } as const;
      expect(formatClosestValue(84, slider)).toBe("84%");
      expect(formatClosestValue(71.6, slider)).toBe("72%");
      expect(formatClosestValue(100, slider)).toBe("100%");
      expect(formatClosestValue(0, slider)).toBe("0%");
    });
  });

  describe("VoiceMimicRecorder", () => {
    it("renders attempt counter 1 من 2, clip kind hint, transcript, and reference replay", () => {
      render(
        <VoiceMimicRecorder
          clipKind="speech"
          maxRecordSeconds={8}
          targetTranscript="يا هلا والله!"
          referenceAudioUrl="https://cdn.example/clip.mp3"
          onSubmit={vi.fn()}
        />,
      );

      expect(
        screen.getByTestId("voice-mimic-attempt-counter").textContent,
      ).toContain("1");
      expect(
        screen.getByTestId("voice-mimic-attempt-counter").textContent,
      ).toContain("2");
      expect(screen.getByTestId("voice-mimic-clip-kind").textContent).toBe(
        "النبرة + الكلمات",
      );
      expect(screen.getByTestId("voice-mimic-transcript").textContent).toContain(
        "يا هلا والله!",
      );
      expect(
        screen.getByTestId("voice-mimic-reference-replay"),
      ).toBeTruthy();
    });

    it("does not repeat the brief a surface already shows", () => {
      render(
        <VoiceMimicRecorder
          clipKind="speech"
          maxRecordSeconds={8}
          targetTranscript="يا هلا والله!"
          referenceAudioUrl="https://cdn.example/clip.mp3"
          briefShown
          onSubmit={vi.fn()}
        />,
      );
      expect(screen.queryByTestId("voice-mimic-clip-kind")).toBeNull();
      expect(screen.queryByTestId("voice-mimic-transcript")).toBeNull();
      expect(screen.queryByTestId("voice-mimic-reference-replay")).toBeNull();
      // Which take this is still belongs to the recorder.
      expect(screen.getByTestId("voice-mimic-attempt-counter")).toBeTruthy();
      expect(screen.getByTestId("voice-mimic-record-button")).toBeTruthy();
    });

    it("locks recording while the room is still hearing the clip", () => {
      render(
        <VoiceMimicRecorder
          clipKind="speech"
          listeningMs={4200}
          onSubmit={vi.fn()}
        />,
      );
      expect(screen.queryByTestId("voice-mimic-record-button")).toBeNull();
      const listening = screen.getByTestId("voice-mimic-listening");
      expect(listening.textContent).toContain("5");
      // A team can still pass on the item while it listens.
      expect(screen.getByTestId("voice-mimic-skip")).toBeTruthy();
    });

    it("stays locked until the server has armed the clock", () => {
      render(
        <VoiceMimicRecorder
          clipKind="speech"
          listeningMs={null}
          onSubmit={vi.fn()}
        />,
      );
      expect(screen.getByTestId("voice-mimic-listening")).toBeTruthy();
    });

    it("opens recording once the clip has played", () => {
      render(
        <VoiceMimicRecorder clipKind="speech" listeningMs={0} onSubmit={vi.fn()} />,
      );
      expect(screen.getByTestId("voice-mimic-record-button")).toBeTruthy();
      expect(screen.queryByTestId("voice-mimic-listening")).toBeNull();
    });

    it("shows sound-effect hint when clipKind is sound-effect", () => {
      render(
        <VoiceMimicRecorder clipKind="sound-effect" onSubmit={vi.fn()} />,
      );
      expect(screen.getByTestId("voice-mimic-clip-kind").textContent).toBe(
        "النبرة والصوت",
      );
    });

    it("handles mic permission denied cleanly and submits skip payload", async () => {
      const deniedError = new Error("Permission denied");
      deniedError.name = "NotAllowedError";
      getUserMediaMock.mockRejectedValueOnce(deniedError);
      const onSubmit = vi.fn();

      render(<VoiceMimicRecorder clipKind="speech" onSubmit={onSubmit} />);

      fireEvent.click(screen.getByTestId("voice-mimic-record-button"));

      await waitFor(() => {
        expect(
          screen.getByTestId("voice-mimic-mic-unavailable"),
        ).toBeTruthy();
      });
      expect(screen.getByText(/ما سمحت للمايكروفون/)).toBeTruthy();

      fireEvent.click(screen.getByTestId("voice-mimic-skip"));
      expect(onSubmit).toHaveBeenCalledWith({ skip: true });
    });

    it("handles unsupported browser cleanly and submits skip payload", () => {
      Object.defineProperty(globalThis, "MediaRecorder", {
        configurable: true,
        value: undefined,
      });
      const onSubmit = vi.fn();

      render(<VoiceMimicRecorder clipKind="speech" onSubmit={onSubmit} />);

      expect(screen.getByTestId("voice-mimic-mic-unavailable")).toBeTruthy();
      fireEvent.click(screen.getByTestId("voice-mimic-skip"));
      expect(onSubmit).toHaveBeenCalledWith({ skip: true });
    });

    it("records up to 2 takes, cleans up stream tracks & object URLs, and submits base64", async () => {
      const onSubmit = vi.fn().mockResolvedValue(undefined);
      const { unmount } = render(
        <VoiceMimicRecorder
          clipKind="speech"
          maxRecordSeconds={6}
          onSubmit={onSubmit}
        />,
      );

      // Take 1
      await act(async () => {
        fireEvent.click(screen.getByTestId("voice-mimic-record-button"));
      });
      expect(getUserMediaMock).toHaveBeenCalledWith({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      expect(screen.getByTestId("voice-mimic-recording-active")).toBeTruthy();

      fireEvent.click(screen.getByTestId("voice-mimic-stop-button"));
      expect(trackStopSpy).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId("voice-mimic-preview")).toBeTruthy();
      expect(screen.getByTestId("voice-mimic-preview-play")).toBeTruthy();
      expect(screen.getByTestId("voice-mimic-rerecord-button")).toBeTruthy();

      // Take 2
      await act(async () => {
        fireEvent.click(screen.getByTestId("voice-mimic-rerecord-button"));
      });
      fireEvent.click(screen.getByTestId("voice-mimic-stop-button"));
      expect(trackStopSpy).toHaveBeenCalledTimes(2);
      // Old preview blob URL was revoked when take 2 replaced it
      expect(revokeObjectUrlSpy).toHaveBeenCalledWith("blob:voice-test-1");
      // Max 2 attempts reached -> no re-record button
      expect(screen.queryByTestId("voice-mimic-rerecord-button")).toBeNull();
      expect(
        screen.getByTestId("voice-mimic-attempt-counter").textContent,
      ).toContain("2");

      // Submit take 2
      fireEvent.click(screen.getByTestId("voice-mimic-submit"));
      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledWith(
          expect.objectContaining({
            audioBase64: expect.any(String),
            mimeType: "audio/webm;codecs=opus",
            durationMs: expect.any(Number),
          }),
        );
      });

      unmount();
      expect(revokeObjectUrlSpy).toHaveBeenCalledWith("blob:voice-test-2");
    });

    it.each([undefined, 4, 8])(
      "stops recording by itself at 4 s (item says %s)",
      async (maxRecordSeconds) => {
        vi.useFakeTimers();
        try {
          render(
            <VoiceMimicRecorder
              clipKind="speech"
              {...(maxRecordSeconds ? { maxRecordSeconds } : {})}
              onSubmit={vi.fn()}
            />,
          );
          await act(async () => {
            fireEvent.click(screen.getByTestId("voice-mimic-record-button"));
          });
          act(() => void vi.advanceTimersByTime(3_900));
          expect(FakeMediaRecorder.instances[0]?.state).toBe("recording");
          act(() => void vi.advanceTimersByTime(200));
          expect(FakeMediaRecorder.instances[0]?.state).toBe("inactive");
          expect(screen.getByTestId("voice-mimic-preview")).toBeTruthy();
        } finally {
          vi.useRealTimers();
        }
      },
    );

    it("pauses the phone's copy of the clip at 4 s", () => {
      const { container } = render(
        <VoiceMimicRecorder
          clipKind="speech"
          referenceAudioUrl="https://cdn.example/clip.mp3"
          onSubmit={vi.fn()}
        />,
      );
      expectClipPausesAtFour(container.querySelector("audio")!);
    });

    it("pauses the shared screen's clip at 4 s", async () => {
      mocks.phone = false;
      await act(async () => {
        render(
          <ClosestGameplayPanel
            runtime={makeRuntime({ isAssignedActor: false })}
          />,
        );
      });
      expectClipPausesAtFour(
        screen
          .getByTestId("voice-mimic-reference-audio")
          .querySelector("audio")!,
      );
    });

    /** The page goes to the background, or comes back. */
    const setHidden = (hidden: boolean) => {
      vi.spyOn(document, "visibilityState", "get").mockReturnValue(
        hidden ? "hidden" : "visible",
      );
      act(() => void document.dispatchEvent(new Event("visibilitychange")));
    };
    const startRecordingWith = async (
      onSubmit: (payload: unknown) => void = vi.fn(),
    ) => {
      render(<VoiceMimicRecorder clipKind="speech" onSubmit={onSubmit} />);
      await act(async () => {
        fireEvent.click(screen.getByTestId("voice-mimic-record-button"));
      });
      return FakeMediaRecorder.instances[0]!;
    };

    it("stops cleanly and keeps the take when the page is hidden mid-recording", async () => {
      const recorder = await startRecordingWith();
      setHidden(true);
      expect(recorder.state).toBe("inactive");
      expect(trackStopSpy).toHaveBeenCalled();
      setHidden(false);
      expect(screen.getByTestId("voice-mimic-preview")).toBeTruthy();
    });

    it("does not stick on «recording» when the phone never reports the stop", async () => {
      vi.useFakeTimers();
      try {
        const recorder = await startRecordingWith();
        // A phone that took the microphone away: no data and no stop event.
        recorder.stop = () => {
          recorder.state = "inactive";
        };
        setHidden(true);
        act(() => void vi.advanceTimersByTime(1_500));
        expect(screen.queryByTestId("voice-mimic-recording-active")).toBeNull();
        // Nothing was heard, so the attempt is not used up.
        expect(screen.getByTestId("voice-mimic-record-button")).toBeTruthy();
        expect(
          screen.getByTestId("voice-mimic-attempt-counter").textContent,
        ).toContain("محاولة1");
        expect(screen.getByTestId("voice-mimic-error").textContent).toContain(
          "انقطع التسجيل",
        );
      } finally {
        vi.useRealTimers();
      }
    });

    it("waits for the audio of a stop that is already under way", async () => {
      const recorder = await startRecordingWith();
      const deliver = recorder.stop.bind(recorder);
      // A real recorder goes inactive at once and hands its audio over later.
      recorder.stop = () => {
        recorder.state = "inactive";
      };
      fireEvent.click(screen.getByTestId("voice-mimic-stop-button"));
      setHidden(true);
      recorder.state = "recording";
      act(() => deliver());
      expect(screen.getByTestId("voice-mimic-preview")).toBeTruthy();
      expect(screen.queryByTestId("voice-mimic-error")).toBeNull();
    });

    it("says the take is being sent, not judged", () => {
      render(
        <VoiceMimicRecorder clipKind="speech" submitting onSubmit={vi.fn()} />,
      );
      expect(screen.getByTestId("voice-mimic-submitting").textContent).toBe(
        "نرسل صوتك…",
      );
    });

    it("auto-submits a ready take when remainingMs reaches 0", async () => {
      const onSubmit = vi.fn().mockResolvedValue(undefined);
      const { rerender } = render(
        <VoiceMimicRecorder
          clipKind="speech"
          remainingMs={5_000}
          onSubmit={onSubmit}
        />,
      );

      await act(async () => {
        fireEvent.click(screen.getByTestId("voice-mimic-record-button"));
      });
      fireEvent.click(screen.getByTestId("voice-mimic-stop-button"));
      expect(screen.getByTestId("voice-mimic-preview")).toBeTruthy();

      rerender(
        <VoiceMimicRecorder
          clipKind="speech"
          remainingMs={0}
          onSubmit={onSubmit}
        />,
      );

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledTimes(1);
        expect(onSubmit).toHaveBeenCalledWith(
          expect.objectContaining({
            audioBase64: expect.any(String),
          }),
        );
      });
    });
  });

  describe("ClosestGameplayPanel — voice-mimic", () => {
    it("renders the shared screen: the line to imitate, the clip, and whose turn it is", async () => {
      mocks.phone = false;
      await act(async () => {
        render(
          <ClosestGameplayPanel
            runtime={makeRuntime({ isAssignedActor: false })}
          />,
        );
      });

      expect(screen.getByTestId("closest-tv-question")).toHaveAttribute(
        "data-form",
        "voice",
      );
      // The room's own copy of the clip, never a phone's.
      expect(screen.getByTestId("voice-mimic-reference-audio")).toBeTruthy();
      expect(screen.getByTestId("closest-tv-question").textContent).toContain(
        "سأصبح ملك القراصنة!",
      );
      // Whose turn it is: the first team, named on the room's screen.
      expect(screen.getByTestId("closest-tv-question").textContent).toContain(
        "الفريق الأول",
      );
    });

    it("keeps the other team's phone waiting while one team records", () => {
      mocks.phone = true;
      render(
        <ClosestGameplayPanel
          runtime={makeRuntime({
            actorTeamId: "team-2",
            voiceTurnTeamId: "team-1",
            voiceJudgingTeamId: null,
          })}
        />,
      );
      expect(screen.queryByTestId("voice-mimic-recorder")).toBeNull();
      expect(
        screen.getByTestId("closest-voice-wait-turn").textContent,
      ).toContain("الفريق الأول يسجّلون الحين");
    });

    it("shows whose turn it is and stops the clock while a take is judged", () => {
      mocks.phone = false;
      mocks.remaining[DEADLINE] = 40_000;
      // Recording is open: the clip has played.
      mocks.remaining["2020-01-01T00:00:00.000Z"] = 0;
      const { rerender } = render(
        <ClosestGameplayPanel
          runtime={makeRuntime({
            isAssignedActor: false,
            voiceTurnTeamId: "team-1",
            voiceJudgingTeamId: null,
          })}
        />,
      );
      expect(screen.getByText("الحين الفريق الأول")).toBeTruthy();
      expect(screen.getByText("بعدهم الفريق الثاني")).toBeTruthy();
      expect(screen.getByRole("timer")).toBeTruthy();

      rerender(
        <ClosestGameplayPanel
          runtime={makeRuntime({
            isAssignedActor: false,
            voiceTurnTeamId: "team-1",
            voiceJudgingTeamId: "team-1",
            recordOpensAt: null,
          })}
        />,
      );
      // The clock stands still while the take is judged.
      expect(screen.queryByRole("timer")).toBeNull();
      delete mocks.remaining[DEADLINE];
      delete mocks.remaining["2020-01-01T00:00:00.000Z"];
    });

    it("renders VoiceMimicRecorder on the assigned player's phone and submits via HTTP API", async () => {
      mocks.phone = true;
      mocks.submitClosestVoiceMimic.mockResolvedValueOnce({
        score: 0,
        commentAr: "تخطّيتم الجولة",
        judgeSource: "dsp-fallback",
        clipId: null,
      });

      render(<ClosestGameplayPanel runtime={makeRuntime()} />);

      expect(screen.getByTestId("voice-mimic-recorder")).toBeTruthy();
      expect(screen.queryByTestId("closest-estimate-slider")).toBeNull();

      fireEvent.click(screen.getByTestId("voice-mimic-skip"));

      await waitFor(() => {
        expect(mocks.submitClosestVoiceMimic).toHaveBeenCalledWith(
          "session-1",
          "participant-token-123",
          {
            roundId: "round-1",
            skip: true,
            assignmentSequence: 3,
          },
        );
      });
    });

    describe("judged behind the play", () => {
      /** Records and sends a take from the first team's phone. */
      const sendTake = async (response: unknown) => {
        mocks.phone = true;
        mocks.submitClosestVoiceMimic.mockResolvedValueOnce(response);
        const view = render(<ClosestGameplayPanel runtime={makeRuntime()} />);
        await act(async () => {
          fireEvent.click(screen.getByTestId("voice-mimic-record-button"));
        });
        fireEvent.click(screen.getByTestId("voice-mimic-stop-button"));
        fireEvent.click(screen.getByTestId("voice-mimic-submit"));
        await screen.findByTestId("closest-phone-locked");
        return view;
      };

      it("tells the sender the take arrived, and the other team is up", async () => {
        await sendTake({ received: true });
        const locked = screen.getByTestId("closest-phone-locked");
        expect(locked.textContent).toContain("وصل صوتك");
        expect(locked.textContent).toContain("الفريق الثاني");
        expect(locked.textContent).toContain("دورهم الحين");
      });

      it("never shows a score a server still on the old release sends back", async () => {
        const { container } = await sendTake({
          score: 83,
          commentAr: "نبرة ممتازة",
          judgeSource: "ai",
        });
        expect(container.textContent).not.toMatch(/83|نبرة ممتازة/);
      });

      const awaiting = {
        voiceTurnTeamId: null,
        voiceVerdictPending: true,
        voiceJudgingTeamId: "team-2",
        recordOpensAt: null,
        deadlineAt: null,
        submissionStatusJson: JSON.stringify({
          "team-1": true,
          "team-2": true,
        }),
      };

      it.each(["team-1", "team-2"])(
        "shows %s's phones that both voices are being judged",
        (actorTeamId) => {
          mocks.phone = true;
          render(
            <ClosestGameplayPanel
              runtime={makeRuntime({
                ...awaiting,
                actorTeamId,
                isAssignedActor: false,
              })}
            />,
          );
          expect(screen.getByTestId("closest-voice-judging").textContent).toBe(
            "نحكم بين الصوتين…",
          );
        },
      );

      it("shows the room that both voices are being judged, and is quiet", async () => {
        const play = vi.mocked(HTMLMediaElement.prototype.play);
        await act(async () => {
          render(
            <ClosestGameplayPanel
              runtime={makeRuntime({ ...awaiting, isAssignedActor: false })}
            />,
          );
        });
        const screenText = screen.getByTestId("closest-tv-question").textContent;
        expect(screenText).toContain("نحكم بين الصوتين…");
        expect(screenText).not.toContain("ثبّتوا رقمهم");
        expect(screenText).not.toContain("الحين الفريق");
        expect(screen.queryByRole("timer")).toBeNull();
        // The clip belongs to a turn; it must not start over here.
        expect(play).not.toHaveBeenCalled();
      });

      const unjudged = {
        itemIndex: 0,
        correctValue: 100,
        sliderMode: "voice-mimic",
        answers: { "team-1": null, "team-2": null },
        distances: { "team-1": null, "team-2": null },
        winnerTeamId: null,
        tie: false,
        noScoreReason: "voice-unjudged",
        resolvedAt: "2026-01-01T00:00:20.000Z",
        voiceClips: { "team-1": "clip-a", "team-2": null },
        voiceComments: { "team-1": null, "team-2": null },
      };

      it.each([true, false])(
        "says plainly that nobody was scored (phone: %s)",
        async (phone) => {
          mocks.phone = phone;
          mocks.fetchVoiceMimicClipBlobUrl.mockResolvedValue("blob:clip");
          let view!: ReturnType<typeof render>;
          await act(async () => {
            view = render(
              <ClosestGameplayPanel
                runtime={makeRuntime({
                  phase: "revealed",
                  isAssignedActor: false,
                  revealedResultJson: JSON.stringify(unjudged),
                })}
              />,
            );
          });
          expect(view.container.textContent).toContain(
            "ما قدرنا نحكم هالمرة، ولا نقطة لأحد",
          );
          expect(view.container.textContent).not.toContain("تعادل");
        },
      );

      it("makes no reveal moment, so no «correct» sound, of an item nobody scored", () => {
        expect(
          closestRevealAdapter(
            {
              phase: "revealed",
              currentItemJson: JSON.stringify(voiceMimicItem),
              revealedResultJson: JSON.stringify(unjudged),
            },
            {},
          ),
        ).toBeUndefined();
      });
    });

    describe("asking to keep a take", () => {
      const reveal = (own: Record<string, unknown> = {}) => (
        <ClosestGameplayPanel
          runtime={makeRuntime({
            phase: "revealed",
            isAssignedActor: false,
            revealedResultJson: JSON.stringify({
              itemIndex: 0,
              correctValue: 100,
              sliderMode: "voice-mimic",
              answers: { "team-1": 84, "team-2": 71 },
              distances: { "team-1": 16, "team-2": 29 },
              winnerTeamId: "team-1",
              tie: false,
              voiceClips: { "team-1": "clip-a", "team-2": "clip-b" },
              voiceComments: { "team-1": "حلو", "team-2": "زين" },
            }),
            ...own,
          })}
        />
      );
      const own = { ownVoiceClipId: "clip-a" };

      it("asks the player who recorded it, with nothing chosen for them", () => {
        mocks.phone = true;
        render(reveal(own));
        const question = screen.getByTestId("voice-clip-consent");
        expect(question.textContent).toContain(
          "نحفظ صوتك وننشره في حسابات أكوان؟",
        );
        expect(question.textContent).toContain("18 سنة أو أكثر");
        expect(question.textContent).toContain("support@playakwaan.com");
        expect(question.querySelector("input,[aria-pressed='true']")).toBeNull();
        expect(mocks.consentToKeepVoiceClip).not.toHaveBeenCalled();
      });

      it("asks nobody else: not another phone, and never the room's screen", async () => {
        mocks.phone = true;
        const { unmount } = render(reveal());
        expect(screen.queryByTestId("voice-clip-consent")).toBeNull();
        unmount();
        mocks.phone = false;
        mocks.fetchVoiceMimicClipBlobUrl.mockResolvedValue("blob:clip");
        await act(async () => {
          render(reveal(own));
        });
        expect(screen.queryByTestId("voice-clip-consent")).toBeNull();
      });

      it("sends a yes once, with the wording it was given to", async () => {
        mocks.phone = true;
        render(reveal(own));
        const yes = screen.getByTestId("voice-clip-consent-yes");
        fireEvent.click(yes);
        fireEvent.click(yes);
        await screen.findByText("وصلت موافقتك، وحفظنا صوتك.");
        expect(mocks.consentToKeepVoiceClip).toHaveBeenCalledTimes(1);
        expect(mocks.consentToKeepVoiceClip).toHaveBeenCalledWith(
          "session-1",
          "participant-token-123",
          "clip-a",
          "2026-12-22",
        );
      });

      it("sends nothing for a no, and stops asking", () => {
        mocks.phone = true;
        const view = render(reveal(own));
        fireEvent.click(screen.getByTestId("voice-clip-consent-no"));
        view.rerender(reveal(own));
        expect(screen.queryByTestId("voice-clip-consent-yes")).toBeNull();
        expect(view.container.textContent).toContain("ما راح نحفظ صوتك.");
        expect(mocks.consentToKeepVoiceClip).not.toHaveBeenCalled();
      });

      it("lets a failed yes be tried again, unless the take is gone", async () => {
        mocks.phone = true;
        mocks.consentToKeepVoiceClip
          .mockRejectedValueOnce(new Error("offline"))
          .mockRejectedValueOnce({ response: { status: 410 } });
        render(reveal(own));
        fireEvent.click(screen.getByTestId("voice-clip-consent-yes"));
        await screen.findByText("ما قدرنا نحفظه. جرّب مرة ثانية.");
        fireEvent.click(screen.getByTestId("voice-clip-consent-yes"));
        await screen.findByText("راح التسجيل قبل ما نحفظه.");
        expect(screen.queryByTestId("voice-clip-consent-yes")).toBeNull();
      });
    });

    it("renders reveal scores as %, Saudi judge comments, and team clip replay buttons, revoking blob URLs on unmount", async () => {
      mocks.phone = false;
      mocks.fetchVoiceMimicClipBlobUrl
        .mockResolvedValueOnce("blob:clip-team-1")
        .mockResolvedValueOnce("blob:clip-team-2");

      const { unmount } = render(
        <ClosestGameplayPanel
          runtime={makeRuntime({
            phase: "revealed",
            isAssignedActor: false,
            revealedResultJson: JSON.stringify({
              correctValue: 100,
              sliderMode: "voice-mimic",
              answers: { "team-1": 84, "team-2": 71 },
              distances: { "team-1": 16, "team-2": 29 },
              winnerTeamId: "team-1",
              tie: false,
              voiceClips: { "team-1": "clip-a", "team-2": "clip-b" },
              voiceComments: {
                "team-1": "النبرة مضبوطة كأنك الشخصية نفسها!",
                "team-2": "قريب بس يبيلها شوي حماس زيادة.",
              },
              voiceJudgeSources: { "team-1": "ai", "team-2": "ai" },
            }),
          })}
        />,
      );

      const take1 = screen.getByTestId("closest-voice-take-team-1");
      const take2 = screen.getByTestId("closest-voice-take-team-2");
      expect(take1.textContent).toContain("84%");
      expect(take2.textContent).toContain("71%");
      expect(take1).toHaveAttribute("data-winner", "true");
      expect(take1.textContent).toContain("النبرة مضبوطة كأنك الشخصية نفسها!");
      expect(take2.textContent).toContain("قريب بس يبيلها شوي حماس زيادة.");

      await waitFor(() => {
        expect(mocks.fetchVoiceMimicClipBlobUrl).toHaveBeenCalledWith(
          "session-1",
          "clip-a",
          "participant-token-123",
        );
        expect(mocks.fetchVoiceMimicClipBlobUrl).toHaveBeenCalledWith(
          "session-1",
          "clip-b",
          "participant-token-123",
        );
      });

      // Each podium plays its team's take once the clip has arrived.
      await waitFor(() => {
        expect(screen.getByTestId("closest-voice-play-team-1")).toBeEnabled();
        expect(screen.getByTestId("closest-voice-play-team-2")).toBeEnabled();
      });

      unmount();
      expect(revokeObjectUrlSpy).toHaveBeenCalledWith("blob:clip-team-1");
      expect(revokeObjectUrlSpy).toHaveBeenCalledWith("blob:clip-team-2");
    });
  });

  describe("ClosestResultRecap & closestRevealAdapter", () => {
    it("formats voice-mimic recap scores with % and renders judge comments", () => {
      const snapshot = {
        sessionId: "session-1",
        mode: { key: "closest", version: 1 },
        status: "active",
        revision: 1,
        serverTimestamp: "2026-01-01T00:00:00.000Z",
        round: { number: 1 },
        teams: [
          {
            id: "team-1",
            name: "الفريق الأول",
            active: true,
            clock: {
              allocatedMs: 0,
              consumedMs: 0,
              remainingMs: 0,
              running: false,
              expired: false,
            },
          },
          {
            id: "team-2",
            name: "الفريق الثاني",
            active: true,
            clock: {
              allocatedMs: 0,
              consumedMs: 0,
              remainingMs: 0,
              running: false,
              expired: false,
            },
          },
        ],
        participants: [],
        readiness: {
          canMarkSessionReady: false,
          readyPlayers: 2,
          totalPlayers: 2,
          readyTeamIds: ["team-1", "team-2"],
        },
        availableActions: [],
        createdAt: "2026-01-01T00:00:00.000Z",
        lastTransitionAt: "2026-01-01T00:00:00.000Z",
        expiresAt: "2026-01-01T01:00:00.000Z",
      } satisfies LiveSessionSnapshot;

      const result: MatchChallengeResult = {
        id: "res-1",
        positionKey: "pos-1",
        occurrenceIndex: 0,
        slotKey: "slot_1",
        worldId: "world-1",
        worldName: "أنمي",
        challengeTypeId: "closest",
        challengeKey: "closest",
        challengeName: "مين أقرب",
        selectedScopeIds: [],
        winnerTeamId: "team-1",
        tie: false,
        matchPoints: [{ teamId: "team-1", points: 1 }],
        startedAt: "2026-01-01T00:00:00.000Z",
        completedAt: "2026-01-01T00:02:00.000Z",
        details: {
          mechanicTotals: { "team-1": 1, "team-2": 0 },
          items: [
            {
              itemIndex: 0,
              correctValue: 100,
              sliderMode: "voice-mimic",
              answers: { "team-1": 84, "team-2": 71 },
              distances: { "team-1": 16, "team-2": 29 },
              winnerTeamId: "team-1",
              tie: false,
              voiceComments: {
                "team-1": "تقليد بطل وواضح!",
                "team-2": "الإيقاع ممتاز بس الصوت خفيف.",
              },
            },
          ],
        },
      };

      render(<ClosestResultRecap result={result} snapshot={snapshot} />);

      const recap = screen.getByTestId("closest-challenge-result");
      expect(recap.textContent).toContain("84%");
      expect(recap.textContent).toContain("71%");
      expect(recap.textContent).toContain("الأقرب الفريق الأول");
      expect(
        screen.getByTestId("closest-recap-voice-comments-0").textContent,
      ).toContain("تقليد بطل وواضح!");
      expect(
        screen.getByTestId("closest-recap-voice-comments-0").textContent,
      ).toContain("الإيقاع ممتاز بس الصوت خفيف.");

      cleanup();
      render(
        <ClosestResultRecap
          result={{
            ...result,
            details: {
              ...result.details,
              items: [
                {
                  itemIndex: 0,
                  correctValue: 100,
                  sliderMode: "voice-mimic",
                  answers: { "team-1": null, "team-2": null },
                  distances: { "team-1": null, "team-2": null },
                  winnerTeamId: null,
                  tie: false,
                  noScoreReason: "voice-unjudged",
                },
              ],
            },
          }}
          snapshot={snapshot}
        />,
      );
      const unjudged = screen.getByTestId("closest-result-item-0").textContent;
      expect(unjudged).toContain("ما قدرنا نحكم هالمرة");
      expect(unjudged).toContain("ولا نقطة لأحد");
      expect(unjudged).not.toMatch(/تعادل|ما جاوبوا/);
    });

    it("adapts voice-mimic reveal moment with percentage score and winner judge comment", () => {
      // مين أقرب draws its own reveal now (redesign batch 2); the adapter
      // is still what the result recap reads.
      const moment = closestRevealAdapter(
        {
          phase: "revealed",
          currentItemJson: JSON.stringify(voiceMimicItem),
          revealedResultJson: JSON.stringify({
            itemIndex: 0,
            correctValue: 100,
            sliderMode: "voice-mimic",
            answers: { "team-1": 84, "team-2": 71 },
            distances: { "team-1": 16, "team-2": 29 },
            winnerTeamId: "team-1",
            tie: false,
            resolvedAt: "2026-01-01T00:00:20.000Z",
            voiceComments: {
              "team-1": "تقليد رهيب ومطابق!",
              "team-2": "محاولة حلوة.",
            },
          }),
        },
        {},
      );

      expect(moment).toEqual({
        key: "closest:0:2026-01-01T00:00:20.000Z",
        resolvedAt: "2026-01-01T00:00:20.000Z",
        verdict: "correct",
        correctAnswer: "100%",
        submittedAnswer: "84%",
        detail: "تقليد رهيب ومطابق!",
        teamId: "team-1",
      });
    });
  });
});
