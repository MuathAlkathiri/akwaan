"use client";

import { useState } from "react";
import { TurnSlotContext } from "./turn-slot";
import { BoardLateJoin, CopyLateJoin } from "./board-late-join";
import { onAPhone } from "../../far/copy-bridge";
import { PageSoundButton } from "../../far/page-sound-button";
import { DeciderSlotContext } from "./stage/decider-highlight";
import { ArrowLeftRight } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import shellStyles from "./match-shell.module.css";
import { EndScoreHud } from "./match-end-pieces";
import { teamIdentityOf } from "@/lib/team-identity";
import { Header } from "@/components/layout/header";
import { CaptainControl, CaptainControlContext } from "./captain-control";
import {
  adjustUnifiedMatchScore,
  armUnifiedMatchDouble,
  switchUnifiedMatchTurn,
} from "@/features/match-setup";
import { useLiveSession } from "../../hooks/live-session-context";
import type { MatchActor } from "../types";
import { MatchScoreHud, type HudTeam } from "./match-score-hud";
import { FitStage } from "./fit-stage";
import { useLaptopBoard } from "./use-laptop-board";
import { SELF_FRAMED_MODES } from "./unified-challenge-stage";
import { useChallengeLobby } from "../lobby-challenges";
import { ChallengeLobbyBackdrop, LookPageBackdrop } from "./challenge-lobby-backdrop";
import { BoardBackdropSlotContext } from "./unified-board";
import { OpenOnSecondScreen } from "../../components/room-header";

/**
 * Challenges in the new look from their count to their result: their page stays
 * charcoal through every wait in between. Add a challenge once it is converted;
 * until then `match-shell.module.css` goes by the screen inside.
 */
const LOOK_CHALLENGE_KEYS: ReadonlySet<string> = new Set([
  "read-your-opponent",
  "first-note",
  "marhala",
  "laqatha",
  "bomb",
  "closest",
  "moving-xo",
  "combo",
  "top-5",
  "qassa-athar",
  "travel-call",
  "eraser",
  "la-tahriqha",
]);

/** The Match frame: a compact header HUD (brand + live score) and the turn row. */
export function MatchShell({
  actor,
  children,
}: {
  actor?: MatchActor;
  children: React.ReactNode;
}) {
  const { snapshot, resync, watchOnly } = useLiveSession();
  const [pendingControl, setPendingControl] = useState<string>();
  // A place in the turn row the board fills with its own sticker.
  const [turnSlot, setTurnSlot] = useState<HTMLElement | null>(null);
  // The strip under the header that names whoever the Match is waiting on.
  const [deciderSlot, setDeciderSlot] = useState<HTMLElement | null>(null);
  // A layer behind the board, where it lights the page in a World's colour.
  const [boardBackdrop, setBoardBackdrop] = useState<HTMLElement | null>(null);
  const match = snapshot?.match;
  const teams: HudTeam[] = (
    match?.standings ??
    match?.scoring.matchTotals.map((score) => ({
      ...score,
      name:
        snapshot?.teams.find((team) => team.id === score.teamId)?.name ??
        "الفريق",
    })) ??
    []
  ).map((team) => ({
    id: team.teamId,
    name: team.name,
    score: team.displayTotal,
  }));
  const activeTeamId =
    match?.stage.key === "board"
      ? match.unified.selectingTeamId
      : (snapshot?.gameplay?.activeTeamId ??
        match?.unified.preflight?.selectingTeamId);
  const activeTeam = teams.find((team) => team.id === activeTeamId);
  const activeIdentity = activeTeamId
    ? teamIdentityOf(activeTeamId, teams)
    : undefined;
  const availableActions = match?.availableActions ?? [];
  // The preflight card carries its own compact "أول دور على {team}" chip, so the Match-wide
  // active-team band would only repeat it there. The band (and the manual-turn
  // control it hosts) stays for every other stage — its logic is untouched.
  // Nothing has a turn before the session starts, so the band would be
  // announcing one that does not exist yet over the waiting room.
  const started =
    snapshot?.status !== "waiting" && snapshot?.status !== "ready";
  // A challenge that draws its own turn chip beside its question says it there.
  const challengeSaysTurn =
    match?.stage.key === "challenge" &&
    SELF_FRAMED_MODES.has(snapshot?.gameplay?.mode.key ?? "");
  const showTurnBand =
    started && match?.stage.key !== "preflight" && !challengeSaysTurn;
  const onBoard = started && match?.stage.key === "board";
  // Where a player may be named at any moment, the strip keeps its height while
  // it is empty: the stage below must not grow and shrink from one question to
  // the next. The board lends its own turn row instead.
  const namesDecider =
    started &&
    actor !== "participant" &&
    (match?.stage.key === "challenge" ||
      match?.stage.key === "challenge_result" ||
      match?.stage.key === "preflight");
  // The room before the first challenge, on the big screen: its header carries
  // «افتحها على شاشة ثانية».
  const inRoom =
    Boolean(snapshot) && !started && actor !== "participant";
  // The end of the Match stands on the same charcoal page, and lights it in the
  // colour of whatever it is showing, as the board does.
  const atEnd =
    started && actor !== "participant" && match?.stage.key === "match_complete";
  const laptopBoard = useLaptopBoard() && onBoard;
  // The stages a charcoal page can stand under; the stylesheet decides.
  // The room and the board are converted from end to end; the rest go by the
  // screen inside.
  const lookBoard = onBoard && actor !== "participant";
  // Nothing has arrived yet, or it could not: the wait and the error.
  const beforeSnapshot = !snapshot && actor !== "participant";
  const mayBeDark =
    namesDecider || inRoom || lookBoard || atEnd || beforeSnapshot;
  const lookChallengeKey =
    match?.stage.key === "challenge"
      ? snapshot?.gameplay?.mode.key
      : match?.stage.key === "challenge_result"
        ? match.challengeResult?.challengeKey
        : undefined;
  const lookPage =
    inRoom ||
    lookBoard ||
    atEnd ||
    beforeSnapshot ||
    (mayBeDark && LOOK_CHALLENGE_KEYS.has(lookChallengeKey ?? ""));
  const boardControlsAvailable =
    actor === "controller" && match?.stage.key === "board";
  const canScore =
    boardControlsAvailable && availableActions.includes("match:adjust-score");
  const canArmDouble =
    boardControlsAvailable && availableActions.includes("match:arm-double");
  const canSwitchTurn =
    boardControlsAvailable && availableActions.includes("match:switch-turn");
  const canChangeCaptain = actor === "controller" && started && Boolean(match);
  // Before a phone challenge the crown sits beside «جاهزية اللاعبين», where the
  // host is already looking at who is on each side; everywhere else it is in
  // the header, as drawn.
  const captainInPreflight =
    match?.stage.key === "preflight" &&
    match.unified.preflight?.requiresPhones === true;
  const showCaptain = canChangeCaptain && !captainInPreflight;
  // How much of the Match is played, said in the bar on the board, where the
  // room looks for the score; under the three Worlds it read as one World's.
  const board = match?.unified.board;
  const boardProgress =
    started && match?.stage.key === "board" && board?.positions?.length
      ? {
          completed: board.completedPositionCount,
          total: board.totalPositionCount,
        }
      : undefined;
  // The board is one fixed screen on a display wide enough to lay the three
  // Worlds side by side: it fits the viewport and never scrolls. The lobby is
  // the same kind of screen — the room is looking at it from the sofa, and the
  // button that starts the match must never be below the fold.
  // Every stage of the Match owns the viewport. A shared screen that scrolls is
  // a screen half the room cannot see, so a stage that does not fit is zoomed
  // to fit (`FitStage`) rather than pushed below the fold.
  const fixedScreen = true;
  // The challenge lobby paints the whole page navy, header included: the same
  // hook the preflight stage uses to pick it, so the two always agree.
  const showsLobby = useChallengeLobby(actor);

  // The visible score/turn change is the confirmation of a control; only a
  // failure needs a message. So this reports errors and stays silent on success.
  const runControl = async (key: string, action: () => Promise<unknown>) => {
    if (pendingControl) return;
    setPendingControl(key);
    try {
      await action();
      resync?.();
    } catch {
      toast.error("تعذر تنفيذ الإجراء. حدّث الصفحة وحاول مرة ثانية.");
    } finally {
      setPendingControl(undefined);
    }
  };

  const ScoreHud = atEnd ? EndScoreHud : MatchScoreHud;
  // No score in the room yet, and its Worlds stand under the two sides.
  const hud = !inRoom && teams.length === 2 ? (
      <ScoreHud
        teams={teams}
        activeTeamId={activeTeamId}
        doubles={match?.doubles}
        canScore={canScore}
        canArmDouble={canArmDouble}
        pending={pendingControl}
        onScore={(teamId, delta) =>
          void runControl(`score-${delta}-${teamId}`, () =>
            adjustUnifiedMatchScore({
              sessionId: snapshot!.sessionId,
              expectedMatchRevision: match!.revision,
              teamId,
              delta,
            }),
          )
        }
        onArmDouble={(teamId) =>
          void runControl("double", () =>
            armUnifiedMatchDouble({
              sessionId: snapshot!.sessionId,
              expectedMatchRevision: match!.revision,
              teamId,
            }),
          )
        }
      />
    ) : undefined;

  return (
    <div
      dir="rtl"
      className={cn(
        "relative flex min-h-dvh flex-col",
        mayBeDark && shellStyles.page,
        fixedScreen && "md:h-dvh md:overflow-hidden",
        lookBoard && "isolate",
        showsLobby && "isolate",
        inRoom && "isolate",
        atEnd && "isolate",
      )}
      data-testid="match-shell"
      data-challenge-lobby={showsLobby || undefined}
      data-look-page={showsLobby || lookPage || undefined}
    >
      {showsLobby ? (
        <ChallengeLobbyBackdrop />
      ) : (
        mayBeDark &&
        !lookBoard &&
        !atEnd && (
          <LookPageBackdrop
            className={shellStyles.backdrop}
            {...(inRoom ? { testId: "room-backdrop" } : {})}
          />
        )
      )}
      {(lookBoard || atEnd) && (
        <div
          ref={setBoardBackdrop}
          aria-hidden
          data-testid="board-backdrop"
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        />
      )}
      {/* Here and not in the board: the fitted stage would cut it, and it
          belongs beside the turn's title. */}
      {lookBoard && actor === "controller" && snapshot && (
        <BoardLateJoin sessionId={snapshot.sessionId} />
      )}
      {lookBoard && watchOnly && <CopyLateJoin />}
      <CaptainControlContext.Provider value={canChangeCaptain}>
        <Header
          variant="match"
          merged
          onNavy={
            showsLobby || inRoom || lookBoard || atEnd || beforeSnapshot
          }
          hud={hud}
          {...(inRoom && !watchOnly
            ? { end: <OpenOnSecondScreen /> }
            : showCaptain || boardProgress || watchOnly
            ? {
                end: (
                  <div className="flex items-center gap-2 sm:gap-3">
                    {boardProgress && (
                      <p
                        aria-hidden
                        data-testid="board-progress-pill"
                        className={
                          laptopBoard
                            ? "shrink-0 whitespace-nowrap text-body text-[color:var(--look-on-soft)]"
                            : "inline-flex min-h-9 shrink-0 items-center whitespace-nowrap rounded-full bg-[var(--look-surface-3)] px-3 text-small font-bold text-white sm:min-h-10 sm:px-4 sm:text-body"
                        }
                      >
                        {/* A phone's bar has no room for the sentence: there it is a
                            fraction, read left to right like any number. */}
                        <span
                          dir="ltr"
                          className="text-lead font-extrabold sm:hidden"
                        >
                          {boardProgress.completed}/{boardProgress.total}
                        </span>
                        <span className="max-sm:hidden">
                          <span
                            className={cn(
                              "me-1",
                              !laptopBoard && "text-h3 font-extrabold",
                            )}
                          >
                            {boardProgress.completed}
                          </span>
                          من {boardProgress.total} مكتملة
                        </span>
                      </p>
                    )}
                    {showCaptain && <CaptainControl />}
                    {watchOnly && !onAPhone() && <PageSoundButton />}
                  </div>
                ),
              }
            : {})}
        />

        {activeTeam && activeIdentity && showTurnBand && (
          <div className="mx-auto flex w-full max-w-[92rem] flex-wrap items-center justify-center gap-4 px-3 pt-3 sm:px-5">
            {/* On the board the sticker is the board's own sentence, lent this
              place; the band below is then only spoken, not shown twice. */}
            <div ref={setTurnSlot} className="contents" />
            <div
              data-testid="active-team-band"
              data-team-id={activeTeam.id}
              className={cn(
                "inline-flex min-h-12 items-center gap-3 rounded-full bg-[var(--look-gold)] px-6 text-lead font-normal text-[color:var(--look-ink)] [font-family:var(--look-title-font)] sm:text-h3",
                match?.stage.key === "board" && "sr-only",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "size-4 shrink-0 rounded-full border-2 border-white/80",
                  activeIdentity.dot,
                )}
              />
              دور {activeTeam.name}
            </div>
            {canSwitchTurn && (
              <button
                type="button"
                aria-label="تبديل دور اختيار التحدي"
                disabled={Boolean(pendingControl)}
                className="grid size-14 shrink-0 place-items-center rounded-full bg-[var(--look-surface-3)] text-white transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--look-gold)] disabled:opacity-40 motion-reduce:transition-none"
                onClick={() =>
                  void runControl("turn", () =>
                    switchUnifiedMatchTurn({
                      sessionId: snapshot!.sessionId,
                      expectedMatchRevision: match!.revision,
                    }),
                  )
                }
              >
                <ArrowLeftRight className="size-6" aria-hidden />
              </button>
            )}
          </div>
        )}

        {namesDecider && (
          <div
            ref={setDeciderSlot}
            data-testid="decider-slot"
            className="relative z-10 mx-auto flex w-full max-w-[92rem] flex-none items-center justify-center gap-5 px-3 pt-3 empty:pt-0 sm:px-5 md:h-[72px] md:empty:pt-3 md:has-[[data-testid=reveal-audio-locked]]:px-[210px]"
          />
        )}

        {/* The Match owns the viewport, so this region takes whatever height the
          HUD and turn band leave behind. A full board simply grows past it; a
          transient state (hydrating, or failed) can centre itself inside it
          instead of being stranded at the top of an empty canvas. */}
        <div
          className={cn(
            "mx-auto flex w-full max-w-[92rem] flex-1 flex-col px-3 pb-10 pt-3 sm:px-5",
            mayBeDark && shellStyles.region,
            fixedScreen && "md:min-h-0 md:pb-4",
            // The end's podiums stand on the foot of the screen.
            atEnd && "md:pb-0",
            // The three Worlds use the laptop's whole width.
            laptopBoard && "max-w-none",
          )}
        >
          <DeciderSlotContext.Provider value={deciderSlot}>
          <TurnSlotContext.Provider value={turnSlot}>
            <BoardBackdropSlotContext.Provider value={boardBackdrop}>
              {/* A little room inside the fitted region, so the stickers'
              offset shadows on its edges are not clipped by it. */}
              <FitStage
                className={cn(
                  "flex min-h-0 flex-1 flex-col md:-mx-2.5 md:px-2.5 md:pb-2.5",
                  atEnd && "md:pb-0",
                )}
              >
                {children}
              </FitStage>
            </BoardBackdropSlotContext.Provider>
          </TurnSlotContext.Provider>
          </DeciderSlotContext.Provider>
        </div>
      </CaptainControlContext.Provider>
    </div>
  );
}
