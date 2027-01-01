"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import look from "@/components/look/look.module.css";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import { UnderlinedWord } from "../match/components/key-word-title";
import { UnderlinedTitle } from "../match/components/underlined-title";
import { TeamMascot } from "../match/components/stage/team-mascot";
import { runtimeScopeName } from "../match/components/scope-tab";
import {
  useMobileParticipantId,
  useMobileSurface,
} from "../match/components/mobile-gameplay-shell";
import { DrawnPhone } from "../match/components/stage/drawn-phone";
import {
  FieldTurnStatus,
  NavigatorCta,
  type FieldTeam,
} from "../match/components/stage/play-field";
import { RingTimer } from "../match/components/stage/ring-timer";
import {
  usePlaySound,
  type PlaySoundName,
} from "../match/components/stage/play-sound";
import { useStageRayColor } from "../match/components/stage/stage-context";
import {
  challengeCountWindow,
  countStartOnDevice,
  type CountStep,
} from "../match/components/stage/challenge-count";
import {
  ChallengePhoneCount,
  ChallengeTvCount,
} from "../match/components/stage/challenge-count-screens";
import { useInteractionDeadline } from "../hooks/use-interaction-deadline";
import { useLiveSession } from "../hooks/live-session-context";
import { useLiveSessionClock } from "../hooks/live-session-clock-context";
import type { GameplayRuntimeSnapshot } from "../model";
import type { MatchActor } from "../match/types";
import {
  QASSA_ATHAR_ADVANCE_COMMAND,
  QASSA_ATHAR_CHALLENGE_NAME,
  QASSA_ATHAR_FLIP_STAGGER_MS,
  QASSA_ATHAR_GUESS_COMMAND,
  QASSA_ATHAR_HOLD_MS,
  QASSA_ATHAR_TURN_MS,
  qassaAtharAnswerLine,
  qassaAtharCellSound,
  qassaAtharChips,
  qassaAtharClueText,
  qassaAtharFlipMs,
  qassaAtharNearLine,
  qassaAtharPointsLabel,
  readQassaAtharView,
  searchQassaAtharAnimals,
  type QassaAtharRowView,
  type QassaAtharView,
} from "../match/qassa-athar.presentation";
import { navigatorName, readNavigator } from "./closest-view-model";
import { QassaAtharTable, QassaAtharTvScreen } from "./qassa-athar-tv-screen";
import {
  QuestionAfter,
  QuestionPlain,
} from "../match/components/stage/question-moments";
import { usePhonesOnly } from "../hooks/use-phones-only";
import {
  QassaAtharChips,
  QassaAtharDecider,
  QassaAtharPhoneEnd,
  QassaAtharPhoneGuess,
  QassaAtharPhoneTable,
  QassaAtharPhoneWait,
} from "./qassa-athar-phone-screen";
import { useQassaAtharCopy, useQassaAtharLanded } from "./qassa-athar-copy";
import type { PhoneNav } from "./ryo-phone-screen";
import { personPhrase } from "../match/person-phrases";

/**
 * How long «خمّنوا الزرافة!» stays as the headline after a guess lands: the
 * row turning over, then a beat to read it.
 */
const FRESH_READ_MS = 2_000;

type GuessRow = Extract<QassaAtharRowView, { kind: "guess" }>;

/**
 * «خمّن المخفي»'s sounds on the room's screen: a `cell` for each cell of a
 * new row as it turns over, `right` when the row found the animal, and the
 * count before the first table. Only rows this screen saw land are heard.
 * A phone sounds them only in a game with no TV (`usePlaySound`).
 */
function useQassaAtharTvSounds(input: {
  enabled: boolean;
  view: QassaAtharView;
}): { onCountStep: (step: CountStep) => void } {
  const play = usePlaySound();
  const { enabled, view } = input;
  const sound = useCallback(
    (name: PlaySoundName, i?: number) => {
      if (enabled) play(name, i);
    },
    [enabled, play],
  );
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(
    () => () => {
      for (const timer of timers.current) clearTimeout(timer);
    },
    [],
  );
  const previous = useRef<{ round: number; rows: number } | undefined>(
    undefined,
  );
  const latest = view.rows.at(-1);
  useEffect(() => {
    const before = previous.current;
    previous.current = { round: view.roundIndex, rows: view.rows.length };
    if (!before || before.round !== view.roundIndex) return;
    if (view.rows.length <= before.rows || latest?.kind !== "guess") return;
    latest.cells.forEach((cell, index) => {
      timers.current.push(
        setTimeout(
          () => sound("cell", qassaAtharCellSound(cell, index)),
          index * QASSA_ATHAR_FLIP_STAGGER_MS,
        ),
      );
    });
    if (latest.correct) {
      timers.current.push(
        setTimeout(() => sound("right"), qassaAtharFlipMs(latest.cells.length)),
      );
    }
  }, [view.roundIndex, view.rows.length, latest, sound]);
  const onCountStep = useCallback(
    (step: CountStep) => sound("count", step),
    [sound],
  );
  return { onCountStep };
}

/** A big outlined call, the animal's name in gold with the line under it. */
function CallTitle({
  mark,
  children,
}: {
  mark: string;
  children?: string;
}) {
  return (
    <span className={look.call}>
      {children}
      <UnderlinedWord>
        <bdi>{mark}</bdi>
      </UnderlinedWord>
    </span>
  );
}

export function QassaAtharGameplayPanel({
  runtime,
  actor,
}: {
  runtime: GameplayRuntimeSnapshot;
  actor?: MatchActor;
}) {
  const { snapshot, gameplayCommand, connection, snapshotReceivedAtMs } =
    useLiveSession();
  const nowMs = useLiveSessionClock();
  const mobile = useMobileSurface();
  const participantId = useMobileParticipantId();
  const rayColor = useStageRayColor();
  const phone = actor ? actor === "participant" : mobile;
  const alone = Boolean(usePhonesOnly());
  const copy = useQassaAtharCopy();
  const landedCopy = useQassaAtharLanded();
  const view = useMemo(
    () => readQassaAtharView(runtime.modeState),
    [runtime.modeState],
  );
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>();
  /**
   * Presentational only: `gameplayCommand` is fire-and-forget, so this closes
   * the window in which a second tap could send a second guess. The server's
   * next snapshot is what releases it.
   */
  const [sending, setSending] = useState<"guess" | "advance">();

  const connected = connection === "connected";
  const can = (action: string) =>
    runtime.availableActions.includes(`mode:${action}`);
  const remainingMs = useInteractionDeadline(
    view.deadlineAt,
    view.phase === "completed" || view.phase === "preparing",
  );
  const send = (
    commandType: string,
    payload: Record<string, string | number | boolean | null> = {},
  ) =>
    gameplayCommand("gameplay-command", {
      roundId: runtime.activeRound?.id,
      commandType,
      payload,
    });

  // A new guess slot, a new round or a new phase: whatever this phone had
  // typed or picked belonged to the turn that just ended.
  const turnKey = `${view.phase}:${view.roundIndex}:${view.guessNumber}`;
  const [seenTurn, setSeenTurn] = useState(turnKey);
  if (seenTurn !== turnKey) {
    setSeenTurn(turnKey);
    setSending(undefined);
    setSelectedId(undefined);
    setQuery("");
  }
  useEffect(() => {
    setSending(undefined);
  }, [runtime.revision]);

  const { onCountStep } = useQassaAtharTvSounds({
    enabled: !phone || alone,
    view,
  });

  // ── Shared reads ─────────────────────────────────────────────────────────
  const allTeams = snapshot?.teams ?? [];
  const teamName = (teamId?: string | null) =>
    allTeams.find((team) => team.id === teamId)?.name ?? "الفريق";
  const slotOf = (teamId?: string | null): TeamSlot =>
    teamIdentityOf(teamId ?? undefined, allTeams).slot;
  const person = (id?: string | null) =>
    id ? snapshot?.participants.find((entry) => entry.id === id) : undefined;
  const stageTeamIds = (
    view.teamIds.length === 2
      ? view.teamIds
      : allTeams.slice(0, 2).map((team) => team.id)
  ).slice(0, 2);
  const scope = runtimeScopeName(runtime);
  const chips = qassaAtharChips(view.clues);
  const guessedIds = new Set(
    view.rows.flatMap((row) => (row.kind === "guess" ? [row.animalId] : [])),
  );
  const holder = person(view.assignedParticipantId);
  const holderName = holder?.displayName ?? teamName(view.activeTeamId);
  const ended = view.phase === "won" || view.phase === "exhausted";
  const latest = view.rows.at(-1);
  const latestGuess: GuessRow | undefined =
    latest?.kind === "guess" ? latest : undefined;
  // The newest row is still turning over while its clock is fresh: read from
  // the server's own deadline, so a screen that reloads mid-turn agrees.
  const windowMs = ended ? QASSA_ATHAR_HOLD_MS : QASSA_ATHAR_TURN_MS;
  const sinceMs =
    remainingMs !== undefined ? windowMs - remainingMs : Number.POSITIVE_INFINITY;
  const flipMs = latestGuess ? qassaAtharFlipMs(latestGuess.cells.length) : 0;
  const freshGuess =
    latestGuess && sinceMs >= 0 && sinceMs < flipMs + FRESH_READ_MS
      ? latestGuess
      : undefined;
  const seconds =
    remainingMs !== undefined ? Math.max(0, Math.ceil(remainingMs / 1000)) : 0;
  const navigator = readNavigator(
    (runtime as { navigator?: unknown }).navigator,
  );
  const navigatorPerson = person(navigator?.participantId);
  const navName = navigator
    ? navigatorName(navigator, {
        teamName: teamName(navigator.teamId),
        displayName: navigatorPerson?.displayName,
      })
    : undefined;
  const canAdvance = ended && can(QASSA_ATHAR_ADVANCE_COMMAND);
  const isLast = view.roundNumber >= view.roundCount;
  const nextLabel = isLast ? copy.result : `الجولة ${view.roundNumber + 1}`;
  const advance = () => {
    if (sending) return;
    setSending("advance");
    send(QASSA_ATHAR_ADVANCE_COMMAND);
  };
  const reveal = view.reveal;

  // ── The count before the first table ─────────────────────────────────────
  const serverAnchorMs = snapshot ? Date.parse(snapshot.serverTimestamp) : NaN;
  const serverNowMs = Number.isFinite(serverAnchorMs)
    ? serverAnchorMs + Math.max(0, nowMs - (snapshotReceivedAtMs ?? nowMs))
    : undefined;
  const visibleFrom =
    typeof runtime.modeState.visibleFrom === "string"
      ? runtime.modeState.visibleFrom
      : undefined;
  const countWindow =
    view.roundIndex === 0 &&
    view.phase === "awaiting_guess" &&
    serverNowMs !== undefined
      ? challengeCountWindow({ visibleFrom, serverNowMs })
      : undefined;
  if (countWindow) {
    const startAt = countStartOnDevice(
      countWindow,
      serverAnchorMs,
      snapshotReceivedAtMs,
    );
    return phone ? (
      <ChallengePhoneCount
        title={QASSA_ATHAR_CHALLENGE_NAME}
        startAt={startAt}
        testId="qassa-athar-phone-count"
        onStep={onCountStep}
      />
    ) : stageTeamIds.length === 2 ? (
      <ChallengeTvCount
        title={QASSA_ATHAR_CHALLENGE_NAME}
        testId="qassa-athar-tv-count"
        teams={stageTeamIds.map((id) => ({ id, slot: slotOf(id) }))}
        startAt={startAt}
        rayColor={rayColor}
        onStep={onCountStep}
      />
    ) : null;
  }

  // ── The phone ────────────────────────────────────────────────────────────
  if (phone) {
    const ownTeamId =
      view.actorTeamId ?? person(participantId)?.teamId ?? undefined;
    const ownSlot = slotOf(ownTeamId);
    // With no TV the phone holds the room's table too.
    const table = alone ? (
      <QassaAtharPhoneTable
        columns={view.columns}
        rows={view.rows}
        slotOf={slotOf}
        freshGuess={freshGuess?.guessNumber}
      />
    ) : undefined;
    if (ended && reveal) {
      const won = reveal.winnerTeamId;
      const mine = Boolean(won) && won === ownTeamId;
      const delta = mine ? reveal.points : 0;
      const title = won ? `${reveal.nameAr}!` : `محد عرفه! ${reveal.nameAr}`;
      const line = won
        ? (mine ? copy.foundByUs : copy.foundByThem)(
            reveal.guessesUsed,
            teamName(won),
          )
        : qassaAtharAnswerLine(reveal.answerCells ?? []);
      const nav: PhoneNav = canAdvance
        ? {
            kind: "button",
            label: nextLabel,
            onClick: advance,
            busy: sending === "advance",
          }
        : navName && navigator
          ? {
              kind: "line",
              text: personPhrase("moving", navName),
              slot: slotOf(navigator.teamId),
              ...(navigatorPerson?.avatarKey
                ? { avatarKey: navigatorPerson.avatarKey }
                : {}),
            }
          : { kind: "none" };
      return table ? (
        <QassaAtharPhoneEnd
          delta={delta}
          title={title}
          line={line}
          table={table}
          nav={nav}
        />
      ) : (
        <QuestionAfter
          slot={ownSlot}
          delta={delta}
          title={title}
          line={line}
          nav={nav}
        />
      );
    }
    if (view.phase === "awaiting_guess") {
      const clock =
        remainingMs !== undefined
          ? {
              seconds,
              fraction: Math.min(1, remainingMs / QASSA_ATHAR_TURN_MS),
            }
          : undefined;
      const known = (
        <QassaAtharChips
          chips={chips.map((chip) => {
            // «مو طيور»: what is ruled out says so in words.
            const clue = view.clues.find(
              (entry) =>
                entry.kind === "excluded" &&
                chip.key === `x-${entry.column}-${entry.value}`,
            );
            return clue
              ? { ...chip, text: qassaAtharClueText(clue, view.columns) }
              : chip;
          })}
        />
      );
      const count = `الجولة ${view.roundNumber} من ${view.roundCount}، التخمين ${view.guessNumber} من ${view.maxGuesses}، وقيمته ${qassaAtharPointsLabel(view.pointsNow)}`;
      const landed =
        alone && freshGuess
          ? {
              title: (freshGuess.teamId === ownTeamId
                ? landedCopy.mine
                : landedCopy.theirs)(freshGuess.nameAr),
              line: qassaAtharNearLine(freshGuess.cells, view.columns).replace(
                "قريبين!",
                landedCopy.close,
              ),
            }
          : alone
            ? { line: count }
            : {};
      if (view.isActiveTeam) {
        const canGuess =
          view.isAssignedActor && connected && can(QASSA_ATHAR_GUESS_COMMAND);
        const selected = view.animals.find(
          (animal) => animal.id === selectedId && !guessedIds.has(animal.id),
        );
        const submit = () => {
          if (!canGuess || sending || !selected) return;
          setSending("guess");
          send(QASSA_ATHAR_GUESS_COMMAND, {
            animalId: selected.id,
            ...(view.ownAssignmentSequence !== undefined
              ? { assignmentSequence: view.ownAssignmentSequence }
              : {}),
          });
        };
        return (
          <QassaAtharPhoneGuess
            {...landed}
            // The rival's row for a moment, then what the whole table says.
            clues={
              alone && freshGuess ? (
                <QassaAtharPhoneTable
                  columns={view.columns}
                  rows={[freshGuess]}
                  slotOf={slotOf}
                  freshGuess={freshGuess.guessNumber}
                />
              ) : (
                known
              )
            }
            clock={clock}
            query={query}
            onQuery={setQuery}
            animals={searchQassaAtharAnimals(view.animals, query)}
            guessedIds={guessedIds}
            selected={selected}
            onSelect={setSelectedId}
            {...(canGuess
              ? {}
              : {
                  decider: (
                    <QassaAtharDecider
                      name={personPhrase("decision", holderName)}
                      avatarKey={holder?.avatarKey}
                      slot={ownSlot}
                    />
                  ),
                })}
            onSubmit={submit}
            disabled={!connected || Boolean(sending)}
            sending={sending === "guess"}
          />
        );
      }
      return (
        <QassaAtharPhoneWait
          slot={slotOf(view.activeTeamId)}
          {...landed}
          turn={<bdi>{personPhrase("turn", teamName(view.activeTeamId))}</bdi>}
          clues={table ?? known}
          {...(alone ? { clock, crowded: view.rows.length > 5 } : {})}
        />
      );
    }
    return (
      <QuestionPlain testId="qassa-athar-phone-waiting">
        {!alone
          ? "عيونكم على الشاشة"
          : view.phase === "completed"
            ? "نحسب النتيجة..."
            : "نجهّز الجولة..."}
      </QuestionPlain>
    );
  }

  // ── The room's screen ────────────────────────────────────────────────────
  if (stageTeamIds.length !== 2) return null;
  if (view.phase === "preparing" || view.phase === "completed") return null;
  const tilt = (index: number) => (index === 0 ? 4 : -4);
  const fieldTeam = (
    teamId: string,
    index: number,
    status: FieldTeam["status"],
    state: Parameters<typeof DrawnPhone>[0]["state"],
  ): FieldTeam => ({
    id: teamId,
    name: teamName(teamId),
    slot: slotOf(teamId),
    status,
    phone: (
      <>
        {/* Small beside the board, and standing on its own phone. */}
        <TeamMascot
          slot={slotOf(teamId)}
          pose={
            state === "right" ? "cheer" : state === "wrong" ? "sad" : "stand"
          }
          className="mx-auto -mb-1 size-[84px]"
        />
        <div style={{ zoom: 0.8 }}>
          <DrawnPhone slot={slotOf(teamId)} state={state} tilt={tilt(index)} />
        </div>
      </>
    ),
  });
  const lastOf = (teamId: string) =>
    [...view.rows].reverse().find((row) => row.teamId === teamId);
  const table = (
    <QassaAtharTable
      columns={view.columns}
      rows={view.rows}
      slotOf={slotOf}
      teamName={teamName}
      {...(view.phase === "awaiting_guess" && view.activeTeamId && !freshGuess
        ? { choosingTeamId: view.activeTeamId }
        : {})}
      currentGuess={
        ended ? (reveal?.guessesUsed ?? view.guessNumber) : view.guessNumber
      }
      {...(freshGuess ? { freshGuess: freshGuess.guessNumber } : {})}
    />
  );

  if (ended && reveal) {
    const winnerId = reveal.winnerTeamId;
    const teams = stageTeamIds.map((teamId, index) =>
      winnerId
        ? teamId === winnerId
          ? fieldTeam(teamId, index, "عرفوه!", "right")
          : fieldTeam(teamId, index, "راحت عليهم", "watching")
        : fieldTeam(teamId, index, "ما عرفوه", "wrong"),
    ) as [FieldTeam, FieldTeam];
    return (
      <QassaAtharTvScreen
        testId={winnerId ? "qassa-athar-tv-won" : "qassa-athar-tv-none"}
        {...(scope ? { scope } : {})}
        title={
          winnerId ? (
            <CallTitle mark={`${reveal.nameAr}!`} />
          ) : (
            <CallTitle mark={reveal.nameAr}>محد عرفه! </CallTitle>
          )
        }
        subtitle={
          winnerId ? (
            <>
              <bdi>{teamName(winnerId)}</bdi> عرفوه من التخمين{" "}
              {reveal.guessesUsed}، ولهم{" "}
              <strong className="font-bold text-[color:var(--look-gold)]">
                {qassaAtharPointsLabel(reveal.points)}
              </strong>
            </>
          ) : (
            qassaAtharAnswerLine(reveal.answerCells ?? [])
          )
        }
        end={
          <NavigatorCta
            label={nextLabel}
            {...(navName && navigator
              ? {
                  person: {
                    kind: "moving" as const,
                    name: navName,
                    avatarKey: navigatorPerson?.avatarKey,
                    slot: slotOf(navigator.teamId),
                  },
                }
              : {})}
            {...(canAdvance
              ? { onAdvance: advance, advancing: sending === "advance" }
              : {})}
          />
        }
        teams={teams}
        rayColor={rayColor}
        table={table}
      />
    );
  }
  if (ended) return null;

  // Awaiting a guess.
  const activeId = view.activeTeamId;
  const teams = stageTeamIds.map((teamId, index) => {
    if (teamId === activeId) {
      if (freshGuess) return fieldTeam(teamId, index, "جاهم الدور", "watching");
      return fieldTeam(
        teamId,
        index,
        view.assignedParticipantId ? (
          <FieldTurnStatus
            kind="decision"
            name={holderName}
            avatarKey={holder?.avatarKey}
            slot={slotOf(teamId)}
          />
        ) : (
          "يختارون..."
        ),
        "searching",
      );
    }
    if (freshGuess && freshGuess.teamId === teamId) {
      return fieldTeam(teamId, index, "مو هي", "wrong");
    }
    const last = lastOf(teamId);
    return fieldTeam(
      teamId,
      index,
      last?.kind === "guess" ? (
        <bdi>خمّنوا {last.nameAr}</bdi>
      ) : last?.kind === "timeout" ? (
        "خلص وقتهم"
      ) : (
        "ينتظرون"
      ),
      "watching",
    );
  }) as [FieldTeam, FieldTeam];
  return (
    <QassaAtharTvScreen
      testId={freshGuess ? "qassa-athar-tv-guess" : "qassa-athar-tv-table"}
      {...(scope ? { scope } : {})}
      question={!freshGuess}
      title={
        freshGuess ? (
          <CallTitle mark={`${freshGuess.nameAr}!`}>خمّنوا </CallTitle>
        ) : (
          <UnderlinedTitle text="وش الحيوان المخفي؟" />
        )
      }
      subtitle={
        freshGuess
          ? qassaAtharNearLine(freshGuess.cells, view.columns)
          : `الجولة ${view.roundNumber} من ${view.roundCount}، التخمين ${view.guessNumber} من ${view.maxGuesses}`
      }
      {...(remainingMs !== undefined && !freshGuess
        ? {
            end: (
              <RingTimer
                seconds={seconds}
                fraction={Math.min(1, remainingMs / QASSA_ATHAR_TURN_MS)}
                size="tv-sm"
                urgentFrom={10}
              />
            ),
          }
        : {})}
      teams={teams}
      rayColor={rayColor}
      table={table}
    />
  );
}
