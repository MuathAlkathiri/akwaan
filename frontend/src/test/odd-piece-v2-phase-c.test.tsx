import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OddPieceGameplayPanel } from "@/features/live-game-session/components/odd-piece-gameplay-panel";

const mocks = vi.hoisted(() => ({
  command: vi.fn(),
  ready: vi.fn(() => Promise.resolve()),
}));

vi.mock(
  "@/features/live-game-session/hooks/live-session-clock-context",
  () => ({
    useLiveSessionClock: () => Date.parse("2026-09-05T12:00:00.000Z"),
  }),
);
vi.mock("@/features/live-game-session/hooks/live-session-context", () => ({
  useLiveSession: () => ({
    snapshot: {
      revision: 9,
      serverTimestamp: "2026-09-05T12:00:00.000Z",
      teams: [
        { id: "team-a", name: "ألفا" },
        { id: "team-b", name: "بيتا" },
      ],
    },
    gameplayCommand: mocks.command,
    presentationReadySocket: mocks.ready,
    connection: "connected",
  }),
}));

const image = (url = "https://media.test/modified.jpg") => ({
  width: 1200,
  height: 800,
  orientation: "landscape",
  media: { type: "image", assets: [{ url }] },
});
const v2State = (overrides: Record<string, unknown> = {}) => ({
  phase: "open",
  currentPuzzleIndex: 0,
  puzzleCount: 3,
  prompt: "أين القطعة الدخيلة؟",
  modifiedImageJson: JSON.stringify(image()),
  actorTeamId: "team-a",
  canClaim: true,
  canSelect: false,
  attemptUsed: false,
  deadlineAt: "2026-09-05T12:00:30.000Z",
  attemptsJson: "[]",
  ...overrides,
});
const runtime = (
  modeState: Record<string, unknown>,
  overrides: Record<string, unknown> = {},
) =>
  ({
    runtimeId: "runtime-odd-v2",
    sessionId: "session-1",
    revision: 4,
    status: "round-active",
    mode: { key: "odd-piece", version: 2, stateSchemaVersion: 2 },
    modeState,
    activeRound: { id: "round-1", status: "active" },
    availableActions: [
      "mode:claim-odd-piece-hotspot",
      "mode:submit-odd-piece-hotspot",
    ],
    ...overrides,
  }) as never;

beforeEach(() => {
  mocks.command.mockReset();
  mocks.ready.mockClear();
});

describe("Odd Piece V2 Phase C player surface", () => {
  // The redesign (batch 5) keeps the picture on a team that missed: they
  // keep looking while the other team taps, and their own tap stays hidden.
  it("keeps the picture on a team that spent its attempt, never its tap", () => {
    render(
      <OddPieceGameplayPanel
        runtime={runtime(
          v2State({
            phase: "answering",
            canClaim: false,
            attemptUsed: true,
            answerOwnerTeamId: "team-b",
            spentAttemptsJson: JSON.stringify([
              { teamId: "team-a", outcome: "wrong" },
            ]),
          }),
        )}
        actor="participant"
      />,
    );
    const out = screen.getByTestId("odd-piece-phone-out");
    expect(out).toBeInTheDocument();
    expect(document.body).toHaveTextContent("الفرصة لـبيتا");
    expect(document.body).toHaveTextContent("مكان لمستكم ينكشف بعدين");
    expect(screen.getByTestId("odd-piece-phone-picture")).toBeInTheDocument();
  });

  it("shows the waiting team the zoomable picture while the other taps", () => {
    render(
      <OddPieceGameplayPanel
        runtime={runtime(
          v2State({
            phase: "answering",
            canClaim: false,
            answerOwnerTeamId: "team-b",
          }),
        )}
        actor="participant"
      />,
    );
    expect(screen.getByTestId("odd-piece-phone-wait")).toBeInTheDocument();
    expect(document.body).toHaveTextContent("بيتا يقولون لقوها!");
    expect(document.body).toHaveTextContent("لو غلطوا تجيكم الفرصة");
    expect(screen.getByTestId("odd-piece-phone-picture")).toBeInTheDocument();
  });

  it("gives the holder «لقيناها!» and the teammate a line naming the holder", () => {
    const { unmount } = render(
      <OddPieceGameplayPanel
        runtime={runtime(v2State({ isAssignedActor: true }))}
        actor="participant"
      />,
    );
    fireEvent.click(screen.getByTestId("odd-piece-phone-claim"));
    expect(mocks.command).toHaveBeenCalledWith(
      "gameplay-command",
      expect.objectContaining({ commandType: "claim-odd-piece-hotspot" }),
    );
    unmount();
    render(
      <OddPieceGameplayPanel
        runtime={runtime(
          v2State({
            isAssignedActor: false,
            standInAt: "2026-09-05T12:10:00.000Z",
          }),
        )}
        actor="participant"
      />,
    );
    expect(screen.getByTestId("odd-piece-phone-mate")).toBeInTheDocument();
    expect(screen.queryByTestId("odd-piece-phone-claim")).toBeNull();
  });

  it("keeps the modified image mounted and submits one normalized tap from the answer phone", () => {
    const { container } = render(
      <OddPieceGameplayPanel
        runtime={runtime(
          v2State({
            phase: "answering",
            canClaim: false,
            canSelect: true,
            isAssignedActor: true,
            answerOwnerTeamId: "team-a",
            deadlineAt: "2026-09-05T12:00:05.000Z",
          }),
        )}
        actor="participant"
      />,
    );
    const surface = screen.getByTestId("odd-piece-phone-picture");
    Object.defineProperty(surface, "getBoundingClientRect", {
      configurable: true,
      value: () => ({
        left: 0,
        top: 0,
        width: 300,
        height: 200,
        right: 300,
        bottom: 200,
      }),
    });
    fireEvent.pointerDown(surface, {
      pointerId: 1,
      clientX: 150,
      clientY: 100,
    });
    fireEvent.pointerUp(surface, { pointerId: 1, clientX: 150, clientY: 100 });
    fireEvent.click(surface, { clientX: 150, clientY: 100 });
    expect(mocks.command).toHaveBeenCalledWith(
      "gameplay-command",
      expect.objectContaining({
        roundId: "round-1",
        commandType: "submit-odd-piece-hotspot",
        payload: expect.objectContaining({
          x: expect.any(Number),
          y: expect.any(Number),
        }),
      }),
    );
    const point = mocks.command.mock.calls[0][1].payload;
    expect(point.x).toBeGreaterThanOrEqual(0);
    expect(point.x).toBeLessThanOrEqual(1);
    expect(point.y).toBeGreaterThanOrEqual(0);
    expect(point.y).toBeLessThanOrEqual(1);
    expect(container.querySelector("img")).toHaveAttribute(
      "src",
      "https://media.test/modified.jpg",
    );
  });

  it("acknowledges only after the real image load on a preparing surface", async () => {
    render(
      <OddPieceGameplayPanel
        runtime={runtime(
          { awaitingPresentation: true },
          {
            presentationSurface: {
              running: true,
              required: true,
              capability: "answering",
              preloadImageUrl: "https://media.test/modified.jpg",
              generation: 2,
            },
          },
        )}
        actor="participant"
      />,
    );
    const imageNode = screen.getByTestId("odd-piece-v2-preload-image");
    expect(mocks.ready).not.toHaveBeenCalled();
    fireEvent.load(imageNode);
    await Promise.resolve();
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 25));
    expect(mocks.ready).toHaveBeenCalledWith({
      expectedSessionRevision: 9,
      expectedRuntimeRevision: 4,
      presentationGeneration: 2,
    });
  });

  it("says it is ready again when refused, and when asked after the others began", async () => {
    mocks.ready.mockImplementationOnce(() => Promise.reject(new Error("busy")));
    const surface = {
      running: true,
      required: true,
      capability: "answering",
      preloadImageUrl: "https://media.test/modified.jpg",
    };
    const { rerender } = render(
      <OddPieceGameplayPanel
        runtime={runtime(
          { awaitingPresentation: true },
          { presentationSurface: { ...surface, generation: 2 } },
        )}
        actor="participant"
      />,
    );
    fireEvent.load(screen.getByTestId("odd-piece-v2-preload-image"));
    await vi.waitFor(() => expect(mocks.ready).toHaveBeenCalledTimes(2));

    rerender(
      <OddPieceGameplayPanel
        runtime={runtime(v2State(), {
          revision: 6,
          presentationSurface: surface,
        })}
        actor="participant"
      />,
    );
    await vi.waitFor(() =>
      expect(mocks.ready).toHaveBeenLastCalledWith({
        expectedSessionRevision: 9,
        expectedRuntimeRevision: 6,
      }),
    );
    expect(mocks.ready).toHaveBeenCalledTimes(3);
  });

  // Real items store the picture as an API-relative path. Loaded as-is it is
  // asked of the website, not the API, and fails — which left every surface
  // on «ما قدرنا نحمّل الصورة» with no phone ever acknowledging (prod, 4/12).
  it("loads an API-relative preload picture from the API, not the website", () => {
    render(
      <OddPieceGameplayPanel
        runtime={runtime(
          { awaitingPresentation: true },
          {
            presentationSurface: {
              running: true,
              required: true,
              capability: "answering",
              preloadImageUrl:
                "/uploads/world-content/content-items/modified.png",
            },
          },
        )}
        actor="participant"
      />,
    );
    const src = screen
      .getByTestId("odd-piece-v2-preload-image")
      .getAttribute("src");
    expect(src).toMatch(
      /^https?:\/\/[^/]+\/uploads\/world-content\/content-items\/modified\.png$/,
    );
  });

  it("never submits drags, pinch gestures, or taps in image letterbox margins", () => {
    render(
      <OddPieceGameplayPanel
        runtime={runtime(
          v2State({
            phase: "answering",
            canClaim: false,
            canSelect: true,
            isAssignedActor: true,
            answerOwnerTeamId: "team-a",
            deadlineAt: "2026-09-05T12:00:05.000Z",
          }),
        )}
        actor="participant"
      />,
    );
    const surface = screen.getByTestId("odd-piece-phone-picture");
    Object.defineProperty(surface, "getBoundingClientRect", {
      configurable: true,
      value: () => ({
        left: 0,
        top: 0,
        width: 300,
        height: 300,
        right: 300,
        bottom: 300,
      }),
    });

    fireEvent.pointerDown(surface, {
      pointerId: 1,
      clientX: 120,
      clientY: 150,
    });
    fireEvent.pointerMove(surface, {
      pointerId: 1,
      clientX: 160,
      clientY: 150,
    });
    fireEvent.pointerUp(surface, {
      pointerId: 1,
      clientX: 160,
      clientY: 150,
    });

    fireEvent.pointerDown(surface, {
      pointerId: 2,
      clientX: 100,
      clientY: 150,
    });
    fireEvent.pointerDown(surface, {
      pointerId: 3,
      clientX: 200,
      clientY: 150,
    });
    fireEvent.pointerMove(surface, {
      pointerId: 3,
      clientX: 240,
      clientY: 150,
    });
    fireEvent.pointerUp(surface, {
      pointerId: 3,
      clientX: 240,
      clientY: 150,
    });
    fireEvent.pointerUp(surface, {
      pointerId: 2,
      clientX: 100,
      clientY: 150,
    });

    fireEvent.pointerDown(surface, {
      pointerId: 4,
      clientX: 150,
      clientY: 10,
    });
    fireEvent.pointerUp(surface, {
      pointerId: 4,
      clientX: 150,
      clientY: 10,
    });

    expect(mocks.command).not.toHaveBeenCalled();
  });

  it("does not expose the hotspot or original identity before reveal", () => {
    render(
      <OddPieceGameplayPanel
        runtime={runtime(v2State())}
        actor="shared-screen"
      />,
    );
    expect(document.body).toHaveTextContent("أين القطعة الدخيلة؟");
    expect(document.body).not.toHaveTextContent("bmw-m4-g82");
    expect(document.body).not.toHaveTextContent("original.jpg");
    expect(document.body).not.toHaveTextContent("polygon");
  });

  it("lets the shared screen advance each resolved puzzle", () => {
    render(
      <OddPieceGameplayPanel
        runtime={runtime(
          v2State({
            phase: "revealed",
            revealJson: JSON.stringify({
              originalImage: image("https://media.test/original.jpg"),
              targetVehicleLabel: "BMW M4 G82",
              intruderVehicleLabel: "Mercedes-AMG C63 W206",
              intruderPartLabel: "مصباح أمامي",
              hotspot: { polygon: [], tolerance: 0.01 },
            }),
            resultJson: JSON.stringify({
              winnerTeamId: "team-a",
              tie: false,
              points: { "team-a": 1, "team-b": 0 },
            }),
          }),
          { availableActions: ["mode:advance-odd-piece-hotspot"] },
        )}
        actor="shared-screen"
      />,
    );
    fireEvent.click(screen.getByTestId("navigator-next"));
    expect(mocks.command).toHaveBeenCalledWith(
      "gameplay-command",
      expect.objectContaining({
        commandType: "advance-odd-piece-hotspot",
      }),
    );
  });

  it("reveals each team's tap in its colour, the ring and the two crops", () => {
    render(
      <OddPieceGameplayPanel
        runtime={runtime(
          v2State({
            phase: "revealed",
            attemptsJson: JSON.stringify([
              { teamId: "team-a", correct: false, outcome: "wrong", x: 0.2, y: 0.3 },
              { teamId: "team-b", correct: true, outcome: "correct", x: 0.5, y: 0.5 },
            ]),
            revealJson: JSON.stringify({
              originalImage: image("https://media.test/original.jpg"),
              targetVehicleLabel: "BMW M4 G82",
              intruderVehicleLabel: "Mercedes-AMG C63 W206",
              intruderPartLabel: "مصباح أمامي",
              hotspot: {
                polygon: [
                  { x: 0.4, y: 0.4 },
                  { x: 0.6, y: 0.4 },
                  { x: 0.6, y: 0.6 },
                  { x: 0.4, y: 0.6 },
                ],
                tolerance: 0.01,
              },
            }),
          }),
          { availableActions: [] },
        )}
        actor="shared-screen"
      />,
    );
    expect(screen.getByTestId("odd-piece-tv-reveal")).toHaveTextContent(
      "بيتا لقوها!",
    );
    expect(document.body).toHaveTextContent("مصباح أمامي مو من هالسيارة");
    const pins = screen.getAllByTestId("odd-piece-reveal-pin");
    expect(pins.map((pin) => pin.getAttribute("data-correct"))).toEqual([
      "false",
      "true",
    ]);
    expect(screen.getAllByTestId("odd-piece-reveal-ring")).toHaveLength(1);
    expect(screen.getByTestId("odd-piece-crop-modified")).toHaveTextContent(
      "الدخيلة",
    );
    expect(
      screen
        .getByTestId("odd-piece-crop-original")
        .querySelector("img")
        ?.getAttribute("src"),
    ).toBe("https://media.test/original.jpg");
  });

  it("rings both changed lamps of a paired part on the reveal", () => {
    render(
      <OddPieceGameplayPanel
        runtime={runtime(
          v2State({
            phase: "revealed",
            revealJson: JSON.stringify({
              originalImage: image("https://media.test/original.jpg"),
              targetVehicleLabel: "BMW M4 G82",
              intruderVehicleLabel: "Mercedes-AMG C63 W206",
              intruderPartLabel: "مصباح أمامي",
              hotspot: {
                polygon: [
                  { x: 0.1, y: 0.4 },
                  { x: 0.3, y: 0.4 },
                  { x: 0.3, y: 0.6 },
                  { x: 0.1, y: 0.6 },
                ],
                secondaryPolygon: [
                  { x: 0.7, y: 0.4 },
                  { x: 0.9, y: 0.4 },
                  { x: 0.9, y: 0.6 },
                  { x: 0.7, y: 0.6 },
                ],
                tolerance: 0.01,
              },
            }),
          }),
          { availableActions: [] },
        )}
        actor="shared-screen"
      />,
    );
    expect(screen.getByTestId("odd-piece-tv-none")).toHaveTextContent(
      "محد لقاها!",
    );
    const rings = screen.getAllByTestId("odd-piece-reveal-ring");
    expect(
      rings.map((ring) => ring.querySelector("ellipse")?.getAttribute("cx")),
    ).toEqual(["240", "960"]);
  });
});
