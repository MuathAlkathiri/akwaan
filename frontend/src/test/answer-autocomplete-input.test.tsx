import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import {
  type AnswerChoice,
  AnswerAutocompleteInput,
} from "@/features/answer-autocomplete";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { ComboGameplayPanel } from "@/features/live-game-session/components/combo-gameplay-panel";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/join/live-session/ABC123",
}));

const CHOICES: AnswerChoice[] = [
  { key: "ايتاتشي", label: "إيتاتشي", forms: ["إيتاتشي", "Itachi"] },
  { key: "ساسكي", label: "ساسكي", forms: ["ساسكي", "Sasuke"] },
  { key: "ساكورا", label: "ساكورا", forms: ["ساكورا"] },
  { key: "ناروتو", label: "ناروتو", forms: ["ناروتو", "Naruto"] },
  { key: "كاكاشي", label: "كاكاشي", forms: ["كاكاشي"] },
  { key: "مادارا", label: "مادارا", forms: ["مادارا"] },
  { key: "جيرايا", label: "جيرايا", forms: ["جيرايا"] },
  { key: "اوبيتو", label: "أوبيتو", forms: ["أوبيتو"] },
];

function Harness({ onPick = vi.fn() }: { onPick?: (key?: string) => void }) {
  const [selected, setSelected] = useState<AnswerChoice>();
  return (
    <AnswerAutocompleteInput
      choices={CHOICES}
      selected={selected}
      onSelect={(choice) => {
        setSelected(choice);
        onPick(choice?.key);
      }}
      inputTestId="input"
    />
  );
}

describe("AnswerAutocompleteInput", () => {
  it("shows nothing under two letters, then up to five options", () => {
    render(<Harness />);
    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "س" } });
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    expect(input).toHaveAttribute("aria-expanded", "false");
    fireEvent.change(input, { target: { value: "سا" } });
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
      "ساسكي",
      "ساكورا",
    ]);
    expect(input).toHaveAttribute("aria-expanded", "true");
  });

  it("finds «إيتاتشي» from «اتا» and picks it by tap", () => {
    const onPick = vi.fn();
    render(<Harness onPick={onPick} />);
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "اتا" },
    });
    fireEvent.click(screen.getByRole("option", { name: "إيتاتشي" }));
    expect(onPick).toHaveBeenCalledWith("ايتاتشي");
    expect(screen.getByTestId("answer-autocomplete-chosen")).toHaveTextContent(
      "إيتاتشي",
    );
  });

  it("works by keyboard and lets the player change the pick", () => {
    const onPick = vi.fn();
    render(<Harness onPick={onPick} />);
    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "سا" } });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(screen.getAllByRole("option")[1]).toHaveAttribute(
      "aria-selected",
      "true",
    );
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onPick).toHaveBeenLastCalledWith("ساكورا");
    fireEvent.click(screen.getByTestId("answer-autocomplete-change"));
    expect(onPick).toHaveBeenLastCalledWith(undefined);
    expect(screen.getByRole("combobox")).toBeInTheDocument();
  });

  it("says so when nothing matches", () => {
    render(<Harness />);
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "zz" },
    });
    expect(screen.getByTestId("answer-autocomplete-empty")).toBeInTheDocument();
  });
});

const state = (overrides: Record<string, unknown> = {}) => ({
  phase: "question",
  runIndex: 0,
  questionIndex: 0,
  questionNumber: 1,
  questionsPerRun: 4,
  activeTeamId: "team-alpha",
  actorTeamId: "team-alpha",
  isActiveTeam: true,
  canArmComboBreak: false,
  unbankedPoints: 0,
  forcedQuestion: false,
  teamIdsJson: JSON.stringify(["team-alpha", "team-beta"]),
  chargesJson: JSON.stringify({
    "team-alpha": "available",
    "team-beta": "available",
  }),
  runResultsJson: "[]",
  deadlineAt: "2099-01-01T00:00:30.000Z",
  questionPrompt: JSON.stringify({ ar: "من قتل عشيرة أوتشيها؟" }),
  questionStage: 1,
  answerInput: "autocomplete",
  answerChoicesJson: JSON.stringify(CHOICES),
  ...overrides,
});

const runtime = (modeState: Record<string, unknown>) =>
  ({
    runtimeId: "runtime-1",
    sessionId: "session-1",
    mode: { key: "combo", version: 1 },
    status: "in-round",
    revision: 4,
    availableActions: ["mode:submit-combo-answer"],
    activeRound: { id: "round-1", sequence: 1, status: "active" },
    modeState,
  }) as unknown as GameplayRuntimeSnapshot;

const renderPhone = (modeState = state(), gameplayCommand = vi.fn()) => {
  render(
    <LiveSessionContext.Provider
      value={
        {
          snapshot: {
            sessionId: "session-1",
            revision: 4,
            serverTimestamp: "2026-01-01T00:00:10.000Z",
            teams: [
              { id: "team-alpha", name: "ألفا", active: true },
              { id: "team-beta", name: "بيتا", active: true },
            ],
            participants: [
              {
                id: "p-1",
                displayName: "لاعب ألفا",
                teamId: "team-alpha",
                role: "player",
              },
              {
                id: "p-3",
                displayName: "قائد ألفا",
                teamId: "team-alpha",
                role: "player",
              },
            ],
            availableActions: [],
          },
          connection: "connected",
          gameplayCommand,
          resync: vi.fn(),
        } as never
      }
    >
      <MobileGameplayShell participantId="p-1">
        <ComboGameplayPanel runtime={runtime(modeState)} />
      </MobileGameplayShell>
    </LiveSessionContext.Provider>,
  );
  return gameplayCommand;
};

describe("الكومبو with answer autocomplete", () => {
  it("submits the picked name's key, not typed text", () => {
    const gameplayCommand = renderPhone();
    expect(screen.getByTestId("combo-answer-submit")).toBeDisabled();
    fireEvent.change(screen.getByTestId("combo-answer-input"), {
      target: { value: "ita" },
    });
    // While names are suggested the field takes the room; nothing to send yet.
    expect(screen.queryByTestId("combo-answer-submit")).toBeNull();
    fireEvent.click(screen.getByRole("option", { name: "إيتاتشي" }));
    // Picked: the name in its pill with «غيّر», and the send button back.
    expect(screen.getByTestId("answer-autocomplete-chosen")).toHaveTextContent(
      "إيتاتشي",
    );
    const submit = screen.getByTestId("combo-answer-submit");
    expect(submit).toBeEnabled();
    fireEvent.click(submit);
    expect(gameplayCommand).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "submit-combo-answer",
      payload: { answerKey: "ايتاتشي" },
    });
  });

  it("keeps a free-text question on the plain answer field", () => {
    renderPhone(
      state({ answerInput: undefined, answerChoicesJson: undefined }),
    );
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.getByTestId("combo-answer-input")).toHaveAttribute(
      "aria-label",
      "إجابتك",
    );
  });

  it("shows a teammate the same question, still, with who answers", () => {
    renderPhone(
      state({ assignedParticipantId: "p-3", isAssignedActor: false }),
    );
    expect(screen.getByTestId("combo-phone-answer")).toHaveAttribute(
      "data-watch-only",
      "true",
    );
    expect(screen.getByTestId("combo-phone-turn-line")).toHaveTextContent(
      "الدور على قائد ألفا",
    );
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.queryByTestId("combo-answer-submit")).toBeNull();
  });
});
