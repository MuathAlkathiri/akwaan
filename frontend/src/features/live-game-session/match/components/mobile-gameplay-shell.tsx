"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { Bell, BellOff, Volume2, VolumeX } from "lucide-react";

import look from "@/components/look/look.module.css";
import shellStyles from "./mobile-gameplay-shell.module.css";
import { cn } from "@/lib/utils";
import { teamIdentityOf } from "@/lib/team-identity";
import { useCrowned } from "./match-end-pieces";
import { unlockHostSound, usePhoneSoundUnlock } from "./host-sound";
import { PhoneFrameHeader } from "./stage/phone-frame";
import {
  QuestionHeaderProvider,
  type QuestionHeader,
} from "./stage/question-frame";
import {
  PhoneSoundProvider,
  useGameSoundPreference,
} from "./stage/phone-sound";
import { PlaySound } from "./stage/play-sound";
import {
  ChallengeTeamSlotContext,
  ChallengeWorldNameContext,
} from "./stage/stage-context";
import { QuestionVerdict } from "../../components/question-verdict";
import { useLiveSession } from "../../hooks/live-session-context";
import { isOnePlayerASide, seated } from "../../hooks/one-player-a-side";
import { FarCallStrip } from "../../voice/far-call-strip";
import { useFarCall } from "../../voice/use-far-call";
import { RoomVoiceProvider, useVoiceCall } from "../../voice/use-voice-call";
import { useLiveSessionClock } from "../../hooks/live-session-clock-context";
import type { LiveSessionSnapshot } from "../../model";
import type { MatchStageKey } from "../types";
import { phoneCanAct } from "../phone-turn";
import { canStartHere, readPicker } from "../next-pick";
import { OnePlayerProvider } from "../../components/button-lines";
import { ChatSheet, RoomStrip } from "../../chat/chat-strip";
import { useRoomChat } from "../../chat/use-room-chat";
import { FarPhoneButton } from "../../far/far-phone";
import { useFarView } from "../../far/far-view";
import {
  usePrimeTurnSound,
  useTurnAlertPreference,
  useTurnCue,
} from "./turn-alert";

/**
 * The frame a player's phone plays the whole Match inside.
 *
 * A phone is a controller, not a small television. The shared screen owns the
 * spectacle — the board, the media, the scoreboard — so this frame carries only
 * what a player needs while holding it: which challenge is running, which team
 * they are on, and what the room is waiting for right now.
 *
 * Two structural rules make it safe to wrap live gameplay:
 *
 *  - **`children` render at one fixed position in the tree, always.** No status,
 *    no stage and no connection state may branch around them. The Match router
 *    underneath must keep its component identity across the whole lifecycle, or a
 *    remount would re-run fair-start readiness and re-acknowledge a presentation
 *    the server already activated. The header above them is what changes.
 *  - **It reads state, it never derives gameplay.** The status below is a label
 *    computed from the stage the server already published; nothing here can move
 *    a Match, and no mechanic's projection is touched.
 *
 * The viewport is owned with `100dvh` and the safe-area insets rather than a
 * pixel height, so a notch, a home indicator and a mobile browser's disappearing
 * chrome are all handled by the same layout instead of three special cases.
 */

/**
 * Whether this subtree is being rendered on a player's phone.
 *
 * The Match router hands every mechanic the same `runtime` and, for most of them,
 * no actor at all — so a panel cannot ask which surface it is on. It can ask
 * *which shell mounted it*, and only the participant view mounts this one. That
 * makes the answer application state (who rendered me), never a media query: a
 * narrow desktop window is still the host, and a tablet held by a player is still
 * a phone.
 *
 * Defaults to `false`, so anything rendered outside the phone shell — the host,
 * the shared screen, the legacy session panel — keeps its existing presentation
 * untouched.
 */
const MobileSurfaceContext = createContext(false);

export function useMobileSurface(): boolean {
  return useContext(MobileSurfaceContext);
}

/**
 * Which participant this phone is, for a view that must tell "my choice" from
 * "someone else's" before the server's own projection can (Bomb's holder setup).
 * Presentation only: the server still authorises every command.
 */
const MobileParticipantContext = createContext<string | undefined>(undefined);

export function useMobileParticipantId(): string | undefined {
  return useContext(MobileParticipantContext);
}

export type MobilePhase = "ready" | "action" | "waiting" | "complete";

/**
 * What the room is waiting for, in one word, from state the server already sent.
 *
 * Deliberately coarse. `SUBMITTED` and every mechanic-specific phrase stay with
 * the mechanic that owns them — a shell that tried to name them would need to
 * know each mechanic's idea of "done", which is exactly the knowledge it must not
 * hold. Mechanics keep their own wording inside the interaction region.
 */
export function mobilePhaseOf(
  snapshot?: LiveSessionSnapshot,
  /** The server's time now; with it, a question still behind its count is not yet a turn. */
  serverNowMs?: number,
): MobilePhase {
  const stage = snapshot?.match?.stage.key as MatchStageKey | undefined;
  if (!stage) return "waiting";
  if (stage === "preflight") return "ready";
  // A challenge with no runtime yet is still a wait: the server has not handed
  // this phone anything to do.
  if (stage === "challenge") {
    const gameplay = snapshot?.gameplay;
    if (!gameplay) return "waiting";
    // Whether there is something to press is read in `phone-turn`, from the
    // fields each mechanic's own controls already go by.
    // «اقرأ خصمك»'s first question opens behind a count: the phone may answer
    // only once it is visible, so the turn (and its flash) starts then, not
    // over the «3».
    // «القنبلة» and «مين أقرب» open the same way; their `visibleFrom` is on
    // the runtime's own state.
    const visibleFrom = Date.parse(
      String(
        gameplay.activeRound?.interaction?.prompt?.visibleFrom ??
          (gameplay.modeState as { visibleFrom?: unknown } | undefined)
            ?.visibleFrom ??
          "",
      ),
    );
    if (
      COUNTED_MODES.has(gameplay.mode?.key ?? "") &&
      serverNowMs !== undefined &&
      Number.isFinite(visibleFrom) &&
      serverNowMs < visibleFrom
    ) {
      return "waiting";
    }
    return phoneCanAct(gameplay) ? "action" : "waiting";
  }
  if (stage === "challenge_result" || stage === "match_complete") {
    return "complete";
  }
  return "waiting";
}

/** The challenges whose first question opens behind a count. */
const COUNTED_MODES: ReadonlySet<string> = new Set([
  "odd-piece",
  "read-your-opponent",
  "combo",
  "bomb",
  "closest",
  "laqatha",
  "top-5",
  "first-note",
  "qassa-athar",
  "moving-xo",
  "marhala",
  "la-tahriqha",
  "travel-call",
  "eraser",
]);

/**
 * The challenges played on the phone stage: a cream controller under a thin
 * bar in the team's colour, with «أنت مع …» and the score.
 */
export const PHONE_STAGE_MODES: ReadonlySet<string> = new Set([
  "odd-piece",
  "read-your-opponent",
  "combo",
  "laqatha",
  "bomb",
  "closest",
  "top-5",
  "first-note",
  "qassa-athar",
  "moving-xo",
  "marhala",
  "la-tahriqha",
  "travel-call",
  "eraser",
]);

const PHASE_LABEL: Record<MobilePhase, string> = {
  ready: "جاهزين",
  action: "دوركم",
  waiting: "بانتظار",
  complete: "انتهى",
};

export function MobileGameplayShell({
  participantId,
  turnAlert = true,
  children,
}: {
  participantId?: string;
  /** Off for a phone that is only drawn, such as the challenge explainer's. */
  turnAlert?: boolean;
  children: React.ReactNode;
}) {
  const { snapshot, snapshotReceivedAtMs } = useLiveSession();
  const nowMs = useLiveSessionClock();
  const serverAnchorMs = snapshot ? Date.parse(snapshot.serverTimestamp) : NaN;
  const phase = mobilePhaseOf(
    snapshot,
    Number.isFinite(serverAnchorMs)
      ? serverAnchorMs + Math.max(0, nowMs - (snapshotReceivedAtMs ?? nowMs))
      : undefined,
  );
  /** Played on phones only: this is the player's screen, and the only one. */
  const noTv = snapshot?.screens === "phones";
  /** And a side is one player. */
  const alone = isOnePlayerASide(snapshot);
  const sounds = noTv && turnAlert;
  const turns = useTurnCue(turnAlert && snapshot ? phase : undefined, sounds);
  usePrimeTurnSound(turnAlert);
  usePhoneSoundUnlock(sounds);
  const contentItemId = snapshot?.gameplay?.currentContentItemId;
  const participant = participantId
    ? snapshot?.participants.find((person) => person.id === participantId)
    : undefined;
  const team = snapshot?.teams.find((item) => item.id === participant?.teamId);
  const identity =
    team && snapshot ? teamIdentityOf(team.id, snapshot.teams) : undefined;
  const challengeName = snapshot?.match?.currentChallenge
    ? snapshot.match.unified.board.positions.find(
        (position) =>
          position.occurrenceIndex ===
            snapshot.match!.currentChallenge!.occurrenceIndex &&
          position.slotKey === snapshot.match!.currentChallenge!.slotKey,
      )
    : undefined;
  // «اقرأ خصمك» plays on a cream controller under a thin bar in the team's
  // colour: the frame shared by every challenge built on the phone stage.
  // The frame stays through the challenge's own result, so the phone does not
  // fall back to the old header the moment the last question resolves.
  const ryoOnStage =
    (snapshot?.match?.stage.key === "challenge" &&
      PHONE_STAGE_MODES.has(snapshot.gameplay?.mode.key ?? "")) ||
    (snapshot?.match?.stage.key === "challenge_result" &&
      PHONE_STAGE_MODES.has(snapshot.match.challengeResult?.challengeKey ?? ""));
  // Picking the next challenge, waiting on whoever picks, and the picker's
  // «ابدأ التحدي» are drawn on the same frame.
  const stageKey = snapshot?.match?.stage.key;
  const picker = readPicker(snapshot?.match);
  const pickOnStage =
    picker !== undefined &&
    picker !== null &&
    ((stageKey === "board" || stageKey === "challenge_result") ||
      (stageKey === "preflight" &&
        (picker.participantId === participantId ||
          canStartHere(snapshot?.match))));
  // The room before the match (JoinWait) is drawn on the same frame.
  const lobbyOnStage =
    snapshot?.status === "waiting" || snapshot?.status === "ready";
  // The end of the Match (batch 7) is drawn on the same frame.
  const endOnStage = stageKey === "match_complete" && Boolean(snapshot?.match?.result);
  // A far player's phone with the TV's copy in the stage's place: one short row
  // over the copy, and the frame under it draws no names of its own.
  const copyUp = useFarView()?.copyUp === true;
  const ownFrame =
    noTv || ryoOnStage || pickOnStage || lobbyOnStage || endOnStage;
  const framed =
    (ownFrame || copyUp) && team !== undefined && identity !== undefined;
  // The bar must not say who won before the room's screen does.
  const crowned = useCrowned();
  const scoreHidden = endOnStage && !crowned;
  const totals = snapshot?.match?.scoring?.matchTotals ?? [];
  const otherTeam = snapshot?.teams.find((item) => item.id !== team?.id);
  const score =
    framed && !scoreHidden && team && otherTeam && snapshot
      ? {
          own:
            totals.find((entry) => entry.teamId === team.id)?.displayTotal ?? 0,
          other:
            totals.find((entry) => entry.teamId === otherTeam.id)
              ?.displayTotal ?? 0,
          otherSlot: teamIdentityOf(otherTeam.id, snapshot.teams).slot,
        }
      : undefined;

  // A question's frame draws the names and the score on its own stage, so the
  // shell's row steps aside while one is up. Counted: the next frame can mount
  // before the last one has gone.
  const [questionFrames, setQuestionFrames] = useState(0);
  const claimHeader = useCallback(() => {
    setQuestionFrames((count) => count + 1);
    return () => setQuestionFrames((count) => count - 1);
  }, []);
  const screenButton = turnAlert && <FarPhoneButton />;
  const bell = turnAlert && !endOnStage && <TurnAlertSwitch compact />;
  const chat = useRoomChat(sounds ? participant : undefined);
  // With a TV there is a call only for a friend who is far away, and only for
  // whoever pressed to be in it.
  const farCall = useFarCall(turnAlert && !noTv ? participant : undefined);
  const voice = useVoiceCall(
    sounds || farCall?.chosen ? participant : undefined,
    farCall?.chosen,
  );
  const inRoom = snapshot && (chat || voice) ? seated(snapshot) : [];
  // Alone in the room there is nobody to write or speak to.
  const strip =
    snapshot && farCall ? (
      <FarCallStrip call={farCall} players={snapshot.participants} />
    ) : (
      snapshot &&
      inRoom.length > 1 && (
        <RoomStrip
          room={{ players: inRoom, teams: snapshot.teams }}
          {...(chat ? { chat } : {})}
        />
      )
    );
  const questionHeader: QuestionHeader | undefined =
    framed && !copyUp && team && identity && snapshot
      ? {
          own: { name: team.name, slot: identity.slot },
          ...(otherTeam
            ? {
                other: {
                  name: otherTeam.name,
                  slot: teamIdentityOf(otherTeam.id, snapshot.teams).slot,
                },
              }
            : {}),
          ...(score ? { score } : {}),
          start: sounds ? <GameSoundSwitch /> : screenButton,
          end: bell,
          ...(strip ? { strip } : {}),
          claim: claimHeader,
        }
      : undefined;

  return (
    <MobileSurfaceContext.Provider value={true}>
      <PhoneSoundProvider value={sounds}>
      <RoomVoiceProvider value={voice}>
      <MobileParticipantContext.Provider value={participantId}>
        <ChallengeTeamSlotContext.Provider value={identity?.slot}>
        <ChallengeWorldNameContext.Provider value={challengeName?.worldName}>
        <div
          dir="rtl"
          data-testid="mobile-gameplay-shell"
          data-mobile-phase={phase}
          data-far-copy={copyUp ? "up" : undefined}
          className={cn(
            "flex flex-col text-foreground",
            shellStyles.shell,
            // A play frame is the whole phone and never scrolls: its screens
            // give way (the picture first) instead of growing the page.
            framed
              ? cn("h-[100dvh] overflow-hidden", look.phoneShell)
              : "min-h-[100dvh] bg-background",
            // A notch, a home indicator and a browser's disappearing chrome are all
            // the same problem, solved once here rather than in every mechanic.
            "pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]",
            "ps-[env(safe-area-inset-left)] pe-[env(safe-area-inset-right)]",
          )}
        >
          {/* Compact by design: one line of context, never a scoreboard. The room
          already has a screen showing the score to everyone. */}
          {/* Header and team strip stay pinned while a tall mechanic scrolls:
          a player must never have to scroll up to find out which side they
          are on. */}
          {framed && questionFrames > 0 ? null : framed && team && identity ? (
            <div
              data-testid="mobile-shell-team"
              data-team-id={team.id}
              className="sticky top-[env(safe-area-inset-top)] z-20 shrink-0"
            >
              <PhoneFrameHeader
                teamName={team.name}
                slot={identity.slot}
                alone={alone}
                {...(score ? { score } : {})}
                {...(sounds || (turnAlert && !endOnStage)
                  ? {
                      end: (
                        <>
                          {sounds ? <GameSoundSwitch /> : screenButton}
                          {bell}
                        </>
                      ),
                    }
                  : {})}
              />
              {strip}
            </div>
          ) : (
          <div className="sticky top-[env(safe-area-inset-top)] z-20 shrink-0">
            <header
              data-testid="mobile-shell-header"
              // The team's own colour while this phone has something to press,
              // plain the rest of the time.
              className={cn(
                "flex shrink-0 items-center justify-between gap-2 px-3 py-2.5",
                phase === "action" && identity
                  ? cn(identity.solid, "border-0 shadow-none")
                  : "border-b border-[color:var(--shell-line)] bg-[var(--shell-strip)] text-[color:var(--look-on)]",
              )}
            >
              <div className="min-w-0">
                <p
                  className={cn(
                    "truncate text-small font-bold",
                    !(phase === "action" && identity) &&
                      "text-[color:var(--look-on-soft)]",
                  )}
                >
                  {challengeName?.worldName ?? "أكوان"}
                </p>
                <p className="truncate text-lead font-normal [font-family:var(--look-title-font)]">
                  {challengeName?.challengeName ?? "المباراة"}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {/* Reserved, stable slot for a future shared timer presentation. It
              stays empty in this phase: mechanics keep their own authoritative
              countdowns, and a second one here would be a duplicate. */}
                <span data-testid="mobile-shell-timer-slot" aria-hidden />
                {screenButton}
                <MobileStatus phase={phase} />
              </div>
            </header>

            {/* Who you are playing for, on every screen of the Match. Playtests
          found players forgetting their side mid-game; a chip in the corner
          was not enough. The team is a dot and a name — the strip itself is
          neutral, so it never reads as a turn or a score. */}
            {team && identity && (
              <div
                data-testid="mobile-shell-team"
                data-team-id={team.id}
                className="flex items-center justify-center gap-2.5 border-b border-[color:var(--shell-line)] bg-[var(--shell-team)] px-3 py-2 text-lead font-normal text-[color:var(--look-on)] [font-family:var(--look-title-font)]"
              >
                <span
                  aria-hidden
                  className={cn(
                    "size-4 shrink-0 rounded-full border-2 border-white/70",
                    identity.dot,
                  )}
                />
                <span className="min-w-0 truncate">
                  {alone ? team.name : `أنت مع ${team.name}`}
                </span>
                {turnAlert && <TurnAlertSwitch />}
              </div>
            )}
            {strip && <div className={shellStyles.call}>{strip}</div>}
          </div>
          )}

          {chat?.open && <ChatSheet chat={chat} />}

          {/* Keyed by the turn, so each one is drawn and fades exactly once. */}
          {turns > 0 && (
            <span
              key={turns}
              aria-hidden
              data-testid="mobile-turn-flash"
              className={cn(
                "akwaan-turn-flash pointer-events-none fixed inset-0 z-30",
                identity?.dot ?? "bg-[hsl(var(--brand-gold))]",
              )}
            />
          )}

          {/* One fixed position for the Match router. `min-h-0` lets a tall mechanic
          scroll inside this region instead of growing the page, and the region
          itself fills whatever the header leaves — which is what keeps a neutral
          state centred rather than stranded at the top. */}
          <div
            data-testid="mobile-shell-main"
            className={cn(
              "flex min-h-0 flex-1 flex-col",
              shellStyles.main,
              framed ? "p-0" : "px-3 py-3",
              framed && !ownFrame && shellStyles.padded,
              // The Match router renders its own `<main>` in here, and it is a block.
              // Stretching it from this side keeps the flex chain intact all the way
              // down to a neutral state — without editing the router, and without a
              // second landmark competing with the one it already owns.
              "[&>main]:flex [&>main]:min-h-0 [&>main]:flex-1 [&>main]:flex-col",
            )}
          >
            <OnePlayerProvider value={alone}>
            <QuestionHeaderProvider value={questionHeader}>
              {children}
            </QuestionHeaderProvider>
            </OnePlayerProvider>
          </div>

          {/* One control for every mechanic.
          It lived in the ريو panel alone, so nine challenges out of ten never
          offered it and the owner never saw it in a real game. It belongs here,
          beside the router rather than inside any one panel, so a mechanic
          added later gets it without anyone remembering to.
          Quiet on purpose: no prompt, no modal, no interruption. A player who
          wants to say something finds it; a player who does not never notices
          it. It appears only while an authored question is actually on screen. */}
          {/* «اقرأ خصمك» offers it on its own after-question screen. */}
          {contentItemId && !framed && (
            <div className="shrink-0 px-3 pb-2">
              <QuestionVerdict contentItemId={contentItemId} />
            </div>
          )}
        </div>
      </ChallengeWorldNameContext.Provider>
        </ChallengeTeamSlotContext.Provider>
      </MobileParticipantContext.Provider>
      </RoomVoiceProvider>
      </PhoneSoundProvider>
    </MobileSurfaceContext.Provider>
  );
}

/** «أصوات اللعبة»: a phones-only game's own sounds, on this phone. */
function GameSoundSwitch() {
  const [enabled, setEnabled] = useGameSoundPreference();
  const Icon = enabled ? Volume2 : VolumeX;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      aria-label="أصوات اللعبة"
      data-testid="game-sound-switch"
      onClick={() => {
        setEnabled(!enabled);
        if (enabled) PlaySound.hush();
        else unlockHostSound();
      }}
      className={cn(COMPACT_SWITCH, !enabled && "opacity-60")}
    >
      <Icon className="size-4" aria-hidden />
    </button>
  );
}

const COMPACT_SWITCH =
  "relative inline-flex size-9 shrink-0 after:absolute after:-inset-1 after:content-[''] items-center justify-center rounded-full border border-[color:color-mix(in_srgb,var(--look-on)_22%,transparent)]";

/** «تنبيه دوري»: whether this phone sounds and vibrates when its turn comes. */
function TurnAlertSwitch({ compact = false }: { compact?: boolean }) {
  const [enabled, setEnabled] = useTurnAlertPreference();
  const Icon = enabled ? Bell : BellOff;
  if (compact) {
    return (
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label="تنبيه دوري"
        data-testid="turn-alert-switch"
        onClick={() => setEnabled(!enabled)}
        className={cn(COMPACT_SWITCH, !enabled && "opacity-60")}
      >
        <Icon className="size-4" aria-hidden />
      </button>
    );
  }
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      data-testid="turn-alert-switch"
      onClick={() => setEnabled(!enabled)}
      className={cn(
        "ms-auto inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border-2 border-[color:var(--shell-line)] px-3 font-sans text-small font-bold",
        enabled
          ? "bg-[var(--shell-chip)]"
          : "bg-transparent text-[color:var(--look-on-soft)]",
      )}
    >
      <Icon className="size-4" aria-hidden />
      تنبيه دوري
    </button>
  );
}

/** The lifecycle word, as a small chip. Never colour alone — it reads as text. */
export function MobileStatus({ phase }: { phase: MobilePhase }) {
  return (
    <span
      data-testid="mobile-shell-status"
      data-phase={phase}
      role="status"
      aria-live="polite"
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border-2 border-[color:var(--shell-line,var(--look-line))] px-2.5 py-1 text-small font-bold",
        phase === "action"
          ? "bg-[var(--look-gold)] text-[color:var(--look-ink)]"
          : "bg-[var(--shell-chip,#fff)] text-[color:var(--look-on)]",
      )}
    >
      {PHASE_LABEL[phase]}
    </span>
  );
}
