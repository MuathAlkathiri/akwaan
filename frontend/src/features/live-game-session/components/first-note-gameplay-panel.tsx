"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import { getMediaUrl } from "@/lib/api/media-url";
import { runtimeScopeName } from "../match/components/scope-tab";
import { useLiveSession } from "../hooks/live-session-context";
import { useLiveSessionClock } from "../hooks/live-session-clock-context";
import { useBoundedAudio } from "../hooks/use-bounded-audio";
import { useTeamActionHold } from "../hooks/use-team-action-hold";
import type { GameplayRuntimeSnapshot } from "../model";
import type { MatchActor } from "../match/types";
import {
  FIRST_NOTE_COPY,
  FIRST_NOTE_MAX_PLAYBACK_SECONDS,
  FIRST_NOTE_NAME,
  FIRST_NOTE_OPENING_MIN_BID,
  firstNoteSecondsLabel,
  firstNoteStealSecondsFor,
  readFirstNoteView,
} from "../match/first-note.presentation";
import {
  personNameOf,
  personPhrase,
  type PersonPhraseKind,
} from "../match/person-phrases";
import { DrawnPhone } from "../match/components/stage/drawn-phone";
import type { CountStep } from "../match/components/stage/challenge-count";
import {
  challengeCountWindow,
  countStartOnDevice,
} from "../match/components/stage/challenge-count";
import {
  ChallengePhoneCount,
  ChallengeTvCount,
} from "../match/components/stage/challenge-count-screens";
import type { FieldTeam } from "../match/components/stage/play-field";
import { FieldMascot, TeamDot } from "../match/components/stage/play-field";
import { PlayerLine } from "../match/components/stage/player-badge";
import { useInteractionDeadline } from "../hooks/use-interaction-deadline";
import { usePlaySound } from "../match/components/stage/play-sound";
import { useStageRayColor } from "../match/components/stage/stage-context";
import type { LookPose } from "@/components/look/look-character";
import { FirstNoteClue } from "./first-note-clue";
import { FirstNotePlayer } from "./first-note-player";
import {
  FirstNoteBidCenter,
  FirstNotePlayCenter,
  FirstNoteRevealCenter,
  FirstNoteStamp,
  FirstNoteTvStage,
  FirstNoteWho,
  NavigatorCta,
} from "./first-note-tv-screen";
import {
  FirstNotePhoneAnswer,
  FirstNotePhoneBid,
  FirstNotePhoneWait,
} from "./first-note-phone-screen";
import { BidiText } from "@/components/akwaan/bidi-text";
import { usePhonesOnly } from "../hooks/use-phones-only";
import {
  QuestionTile,
  QuestionTiles,
} from "../match/components/stage/question-frame";
import {
  QuestionAfter,
  QuestionPlain,
} from "../match/components/stage/question-moments";
import { useFirstNoteCopy, useFirstNoteNoTv } from "./first-note-copy";
import { readNavigator } from "./closest-view-model";

const PLAY_CLIP = "play-first-note-clip";
const ADVANCE = "advance-first-note";
/** The last seconds of the minute, ticked aloud on the room's screen. */
const TICK_FROM_SECONDS = 5;
/** A press that gave no sound by now is told so, and may be pressed again. */
const SOUND_WAIT_MS = 8000;

/**
 * «من أول نغمة», on every surface.
 *
 * The room's screen only shows: the auction with both teams' bids, who
 * answers, the steal, and the reveal. It plays the clip when the answering
 * phone presses «شغّلوا المقطع» — never by itself — for exactly the seconds
 * that team bought. Every decision is on a phone: the bid and the withdrawal,
 * the clip and the answer by the team's captain (or the rotation's holder),
 * and the way on after a reveal by the navigator. The answer and the steal
 * each have a minute from the end of the clip (owner decision 2026-12-26);
 * the server owns that instant, and no clock shows until the clip is played.
 *
 * In a game with no TV (`usePhonesOnly`) the clip sounds on the phone that
 * answers, and only there; the other hears its own, longer, seconds if it
 * steals. So two phones never have to start together.
 */
export function FirstNoteGameplayPanel({
  runtime,
  actor,
}: {
  runtime: GameplayRuntimeSnapshot;
  actor: MatchActor;
}) {
  const { snapshot, gameplayCommand, connection, snapshotReceivedAtMs } =
    useLiveSession();
  const nowMs = useLiveSessionClock();
  const rayColor = useStageRayColor();
  const view = useMemo(
    () => readFirstNoteView(runtime.modeState),
    [runtime.modeState],
  );
  const phone = actor === "participant";
  // No TV: this phone also has what the room would have shown and sounded.
  const alone = Boolean(usePhonesOnly()) && phone;
  const copy = useFirstNoteCopy();
  const noTv = useFirstNoteNoTv();
  const live = connection === "connected";
  const allTeams = useMemo(() => snapshot?.teams ?? [], [snapshot?.teams]);
  const people = snapshot?.participants ?? [];
  const teamName = (id?: string | null) =>
    allTeams.find((team) => team.id === id)?.name ?? "الفريق";
  const slotOf = (id?: string | null): TeamSlot =>
    teamIdentityOf(id ?? undefined, allTeams).slot;
  const person = (id?: string) =>
    id ? people.find((candidate) => candidate.id === id) : undefined;
  const can = (action: string) =>
    runtime.availableActions.includes(`mode:${action}`);
  const send = useCallback(
    (commandType: string, payload: Record<string, string | number> = {}) =>
      gameplayCommand("gameplay-command", {
        roundId: runtime.activeRound?.id,
        commandType,
        payload,
      }),
    [gameplayCommand, runtime.activeRound?.id],
  );

  // ── The clip, on the room's screen ───────────────────────────────────────
  // A ContentItem stores its media as a relative key; resolve it once so the
  // element and the playback boundary agree on one URL.
  const masterUrl = getMediaUrl(view.audio?.assets[0]?.url);
  // During a steal the clip is the stealing team's own bid: each side hears
  // the duration it asked for.
  const clipSeconds =
    view.phase === "steal"
      ? (view.stealSeconds ?? view.finalBidSeconds)
      : view.finalBidSeconds;
  const playableSeconds = Math.min(
    clipSeconds || FIRST_NOTE_MAX_PLAYBACK_SECONDS,
    FIRST_NOTE_MAX_PLAYBACK_SECONDS,
  );
  const answeringPhase = view.phase === "answering" || view.phase === "steal";
  // It never starts by itself: the answering phone's «شغّلوا المقطع» does.
  const audioRef = useBoundedAudio({
    src: masterUrl || undefined,
    seconds: playableSeconds,
    enabled: (!phone || alone) && answeringPhase,
    autoStart: false,
  });
  const [clipPlaying, setClipPlaying] = useState(false);
  // Every new press plays once. The number seen when this screen arrived is
  // already spent: a reload must not replay a press from before it.
  const seenPress = useRef<number | null>(null);
  // With no TV the answering side's phones are what sounds: the one that
  // pressed started its own inside the tap, and its teammates' follow it.
  const followsPress = !phone || (alone && !view.canPlayClip);
  useEffect(() => {
    if (!followsPress) {
      seenPress.current = view.clipPlaySequence;
      return;
    }
    if (seenPress.current === null) {
      seenPress.current = view.clipPlaySequence;
      return;
    }
    if (view.clipPlaySequence <= seenPress.current) return;
    seenPress.current = view.clipPlaySequence;
    const element = audioRef.current;
    if (!element || !answeringPhase) return;
    element.currentTime = 0;
    try {
      void element.play()?.catch(() => {});
    } catch {
      /* playback unavailable in this environment */
    }
  }, [answeringPhase, audioRef, followsPress, view.clipPlaySequence]);
  useEffect(() => {
    const element = audioRef.current;
    if (!element) {
      setClipPlaying(false);
      return;
    }
    const on = () => setClipPlaying(true);
    const off = () => setClipPlaying(false);
    element.addEventListener("play", on);
    element.addEventListener("pause", off);
    element.addEventListener("ended", off);
    return () => {
      element.removeEventListener("play", on);
      element.removeEventListener("pause", off);
      element.removeEventListener("ended", off);
    };
  }, [audioRef, answeringPhase, masterUrl]);

  // ── The minute ───────────────────────────────────────────────────────────
  // The instant is a minute past the END of the clip, so while the clip plays
  // the ring waits full; then it counts.
  const answerMsLeft = useInteractionDeadline(
    view.answerDeadlineAt,
    !answeringPhase,
  );
  const clock =
    answerMsLeft === undefined
      ? undefined
      : {
          seconds: Math.min(
            view.answerSeconds,
            Math.ceil(answerMsLeft / 1000),
          ),
          fraction: Math.min(1, answerMsLeft / (view.answerSeconds * 1000)),
        };

  // ── The room's cues ──────────────────────────────────────────────────────
  const play = usePlaySound();
  const cueRef = useRef<{
    phase: string;
    song: number;
    bids: number;
    owner?: string;
  } | null>(null);
  useEffect(() => {
    if (phone && !alone) return;
    const now = {
      phase: view.phase,
      song: view.songIndex,
      bids: view.bids.length,
      owner: view.answerOwnerTeamId,
    };
    const before = cueRef.current;
    cueRef.current = now;
    // Nothing on arrival: a reload is not a moment.
    if (!before || before.song !== now.song) return;
    // The clip is the room's to hear; no cue talks over it.
    const quiet = () => {
      const element = audioRef.current;
      return !element || element.paused;
    };
    if (now.phase === "auction" && now.bids > before.bids && quiet()) {
      // Each bid a step higher than the last.
      play("bid", Math.min(2, now.bids - 1));
    }
    if (before.phase === "answering" && now.phase === "steal" && quiet()) {
      // No answer to call wrong: the minute ran out.
      play(view.wrongAnswer ? "wrong" : "timeup");
      const timer = setTimeout(() => {
        if (quiet()) play("steal");
      }, 650);
      return () => clearTimeout(timer);
    }
    if (now.phase === "resolved" && before.phase !== "resolved") {
      const ranOut =
        before.phase === "steal" &&
        before.owner !== undefined &&
        !view.reveal?.answers?.[before.owner];
      play(
        view.reveal?.winnerTeamId ? "right" : ranOut ? "timeup" : "wrong",
      );
    }
    return undefined;
  }, [
    alone,
    audioRef,
    phone,
    play,
    view.bids.length,
    view.answerOwnerTeamId,
    view.phase,
    view.reveal?.answers,
    view.reveal?.winnerTeamId,
    view.songIndex,
    view.wrongAnswer,
  ]);
  const secondRef = useRef<number | undefined>(undefined);
  const secondsLeft = clock?.seconds;
  useEffect(() => {
    const before = secondRef.current;
    secondRef.current = secondsLeft;
    if (phone && !alone) return;
    if (before === undefined || secondsLeft === undefined) return;
    if (secondsLeft >= before || secondsLeft > TICK_FROM_SECONDS) return;
    // A replay is still the room's to hear.
    if (secondsLeft > 0 && (audioRef.current?.paused ?? true)) {
      play("tick", secondsLeft % 2);
    }
  }, [alone, audioRef, phone, play, secondsLeft]);

  // ── Commands ─────────────────────────────────────────────────────────────
  const [bid, setBid] = useState<number | undefined>();
  const [answer, setAnswer] = useState("");
  const [sending, setSending] = useState<string | undefined>();
  // Any authoritative move releases the guard and drops a stale pick.
  useEffect(() => {
    setSending(undefined);
    setBid(undefined);
  }, [view.phase, view.songIndex, view.currentBidSeconds, view.canBid]);
  useEffect(() => {
    setAnswer("");
  }, [view.phase, view.songIndex]);
  const dispatch = (
    key: string,
    commandType: string,
    payload: Record<string, string | number> = {},
  ) => {
    if (sending) return;
    setSending(key);
    send(commandType, payload);
  };
  // «شغّلوا المقطع» may be pressed again and again; this only stops a double
  // tap from sending twice.
  const [playBusy, setPlayBusy] = useState(false);
  useEffect(() => {
    if (!playBusy) return;
    const timer = setTimeout(() => setPlayBusy(false), 900);
    return () => clearTimeout(timer);
  }, [playBusy]);
  const [soundWait, setSoundWait] = useState(false);
  const [soundFailed, setSoundFailed] = useState(false);
  const attempt = useRef(0);
  useEffect(
    () => () => {
      attempt.current += 1;
      setSoundWait(false);
      setSoundFailed(false);
    },
    [view.phase, view.songIndex],
  );
  const playClip = () => {
    if (playBusy || soundWait) return;
    if (!alone) {
      setPlayBusy(true);
      send(PLAY_CLIP);
      return;
    }
    // This phone is what sounds. It starts inside the tap itself, or the
    // browser refuses it, and the server hears of the press (which starts the
    // minute) only once there is sound.
    const element = audioRef.current;
    if (!element) return;
    const mine = ++attempt.current;
    const settle = (sounded: boolean) => {
      if (attempt.current !== mine) return;
      attempt.current += 1;
      clearTimeout(late);
      setSoundWait(false);
      setSoundFailed(!sounded);
      if (sounded) {
        setPlayBusy(true);
        send(PLAY_CLIP);
      } else element.pause();
    };
    setSoundWait(true);
    setSoundFailed(false);
    const late = setTimeout(() => settle(false), SOUND_WAIT_MS);
    try {
      // A file that failed to load is asked for again.
      if (element.error) element.load();
      element.currentTime = 0;
      element.play().then(
        () => settle(true),
        () => settle(false),
      );
    } catch {
      settle(false);
    }
  };
  const [advancing, setAdvancing] = useState(false);
  useEffect(() => {
    setAdvancing(false);
  }, [runtime.revision]);
  const canAdvance = view.phase === "resolved" && can(ADVANCE);
  const advance = () => {
    if (advancing) return;
    setAdvancing(true);
    send(ADVANCE);
  };

  // Whether this phone holds its team's decision (or may stand in for it).
  const holds = useTeamActionHold(view.isAssignedActor, view.standInAt);

  // ── Who is who ───────────────────────────────────────────────────────────
  const teams = useMemo(() => {
    const fromState = (() => {
      try {
        const parsed = JSON.parse(
          String(runtime.modeState.teamIdsJson ?? "[]"),
        ) as unknown;
        return Array.isArray(parsed)
          ? parsed.filter((id): id is string => typeof id === "string")
          : [];
      } catch {
        return [];
      }
    })();
    const ids = fromState.length
      ? fromState
      : allTeams.filter((team) => team.active !== false).map((team) => team.id);
    return ids.slice(0, 2);
  }, [allTeams, runtime.modeState.teamIdsJson]);
  const other = (id?: string | null) => teams.find((team) => team !== id);
  const turnPerson = person(view.turnParticipantId);
  const turnName = turnPerson?.displayName ?? "";
  // «3، 2، 1، يلا!» before the first song's auction only: a gate the server
  // keeps too (no bid lands before `visibleFrom`), never a timer.
  const serverAnchorMs = snapshot ? Date.parse(snapshot.serverTimestamp) : NaN;
  const serverNowMs = Number.isFinite(serverAnchorMs)
    ? serverAnchorMs + Math.max(0, nowMs - (snapshotReceivedAtMs ?? nowMs))
    : undefined;
  const countWindow =
    view.songIndex === 0 &&
    view.phase === "auction" &&
    serverNowMs !== undefined
      ? challengeCountWindow({
          visibleFrom:
            typeof runtime.modeState.visibleFrom === "string"
              ? runtime.modeState.visibleFrom
              : undefined,
          serverNowMs,
        })
      : undefined;
  const navigator = readNavigator(
    (runtime as { navigator?: unknown }).navigator,
  );
  const navPerson = navigator ? person(navigator.participantId) : undefined;
  const navName = navigator
    ? personNameOf({
        displayName: navPerson?.displayName,
        teamName: teamName(navigator.teamId),
      })
    : undefined;
  const lastSong = view.songIndex + 1 >= view.songCount;
  const nextLabel = lastSong
    ? FIRST_NOTE_COPY.toResult
    : FIRST_NOTE_COPY.nextSong(view.songIndex + 2);
  const songLine = FIRST_NOTE_COPY.songOf(view.songIndex + 1, view.songCount);
  // A song that begins in front of this screen shows its clue first. Only a
  // picture: the auction is already open, and a reload does not see it again.
  const opened = view.phase === "auction" && !countWindow;
  const [seenSong, setSeenSong] = useState({ song: view.songIndex, opened });
  const [freshSong, setFreshSong] = useState<number | undefined>();
  if (seenSong.song !== view.songIndex || seenSong.opened !== opened) {
    setSeenSong({ song: view.songIndex, opened });
    if (opened) setFreshSong(view.songIndex);
  }
  const clueMoment =
    opened &&
    freshSong === view.songIndex &&
    view.bids.length === 0 &&
    Boolean(view.clue.ar);
  const clueChip = view.clue.ar ? (
    <FirstNoteClue
      {...(view.clueLabel?.ar ? { label: view.clueLabel.ar } : {})}
      clue={view.clue.ar}
      size={phone ? "phone" : "tv"}
      spinning={clipPlaying}
      {...(view.phase === "auction" ? { nod: view.bids.length } : {})}
      fresh={phone && clueMoment}
    />
  ) : null;
  // The answering side, whoever holds the answer now.
  const owner = view.answerOwnerTeamId;
  const stealer = view.phase === "steal" ? owner : undefined;
  const missedTeam =
    view.phase === "steal" ? (view.wrongAnswer?.teamId ?? other(owner)) : undefined;

  if (countWindow) {
    const startAt = countStartOnDevice(
      countWindow,
      serverAnchorMs,
      snapshotReceivedAtMs,
    );
    return phone ? (
      <ChallengePhoneCount
        title={FIRST_NOTE_NAME}
        startAt={startAt}
        testId="first-note-phone-count"
        {...(alone
          ? { onStep: (step: CountStep) => play("count", step) }
          : {})}
      />
    ) : teams.length === 2 ? (
      <ChallengeTvCount
        title={FIRST_NOTE_NAME}
        testId="first-note-tv-count"
        teams={teams.map((id) => ({ id, slot: slotOf(id) }))}
        startAt={startAt}
        rayColor={rayColor}
        onStep={(step) => play("count", step)}
      />
    ) : null;
  }

  if (!phone) {
    if (teams.length !== 2) return null;
    const [first, second] = teams as [string, string];
    const scope = runtimeScopeName(runtime);
    const who = (teamId: string, kind: PersonPhraseKind) => (
      <FirstNoteWho
        kind={kind}
        name={turnName}
        avatarKey={turnPerson?.avatarKey}
        slot={slotOf(teamId)}
      />
    );
    const lastBidOf = (teamId: string) =>
      [...view.bids].reverse().find((entry) => entry.teamId === teamId);
    const tilt = (teamId: string) => (teamId === first ? 4 : -4);
    const field = (
      teamId: string,
      status: FieldTeam["status"],
      phoneState: Parameters<typeof DrawnPhone>[0]["state"],
      raised = false,
      pose?: LookPose,
    ): FieldTeam => ({
      id: teamId,
      name: teamName(teamId),
      slot: slotOf(teamId),
      status,
      phone: (
        <DrawnPhone
          slot={slotOf(teamId)}
          state={phoneState}
          tilt={tilt(teamId)}
        />
      ),
      raised,
      ...(pose
        ? {
            mascot: <FieldMascot slot={slotOf(teamId)} pose={pose} />,
          }
        : {}),
    });

    let title: string = FIRST_NOTE_COPY.bidTitle;
    let subtitle: string | undefined = songLine;
    let center: React.ReactNode = null;
    let end: React.ReactNode = undefined;
    let stage: [FieldTeam, FieldTeam];

    if (view.phase === "auction" || view.phase === "preparing") {
      const bidder = view.biddingTeamId ?? first;
      const statusOf = (teamId: string) => {
        if (teamId === bidder && view.phase === "auction")
          return turnName
            ? who(teamId, "decision")
            : personPhrase("decision", teamName(teamId));
        const said = lastBidOf(teamId);
        return said
          ? FIRST_NOTE_COPY.saidSeconds(said.seconds)
          : FIRST_NOTE_COPY.waiting;
      };
      stage = [first, second].map((teamId) =>
        field(
          teamId,
          statusOf(teamId),
          teamId === bidder && view.phase === "auction" ? "pointer" : "watching",
          teamId === bidder,
        ),
      ) as [FieldTeam, FieldTeam];
      center = (
        <FirstNoteBidCenter
          clue={clueChip}
          fresh={clueMoment}
          {...(view.currentBidSeconds && view.currentBidTeamId
            ? {
                standing: {
                  seconds: view.currentBidSeconds,
                  teamName: teamName(view.currentBidTeamId),
                  slot: slotOf(view.currentBidTeamId),
                },
              }
            : {})}
          bids={view.bids.map((entry, index) => ({
            slot: slotOf(entry.teamId),
            seconds: entry.seconds,
            standing: index === view.bids.length - 1,
          }))}
        />
      );
      if (view.phase === "auction" && masterUrl) {
        center = (
          <>
            {/* Loaded early so the first press plays at once. */}
            <audio
              className="hidden"
              preload="auto"
              src={masterUrl}
              data-testid="first-note-audio-preload"
            />
            {center}
          </>
        );
      }
    } else if (view.phase === "answering" && owner) {
      const passed = other(owner)!;
      title = FIRST_NOTE_COPY.knowsIn(
        teamName(owner),
        view.finalBidSeconds ?? 0,
      );
      subtitle = FIRST_NOTE_COPY.passed(teamName(passed));
      stage = [first, second].map((teamId) =>
        teamId === owner
          ? field(
              teamId,
              turnName
                ? who(teamId, "turn")
                : personPhrase("turn", teamName(teamId)),
              "typing",
              true,
            )
          : field(teamId, FIRST_NOTE_COPY.waitingMiss, "watching"),
      ) as [FieldTeam, FieldTeam];
      center = (
        <FirstNotePlayCenter
          clue={clueChip}
          {...(clock ? { clock } : {})}
          filled={view.finalBidSeconds ?? 0}
          live={clipPlaying}
          line={FIRST_NOTE_COPY.ifRight(view.finalBidSeconds ?? 0)}
        />
      );
    } else if (view.phase === "steal" && stealer && missedTeam) {
      title = view.wrongAnswer
        ? FIRST_NOTE_COPY.stealTitle
        : FIRST_NOTE_COPY.stealTimeUpTitle;
      subtitle = view.wrongAnswer
        ? FIRST_NOTE_COPY.saidQuoted(
            teamName(missedTeam),
            view.wrongAnswer.answer,
          )
        : undefined;
      const seconds = clipSeconds ?? FIRST_NOTE_MAX_PLAYBACK_SECONDS;
      stage = [first, second].map((teamId) =>
        teamId === stealer
          ? field(
              teamId,
              turnName
                ? who(teamId, "turn")
                : personPhrase("turn", teamName(teamId)),
              "typing",
              true,
            )
          : field(teamId, FIRST_NOTE_COPY.missed, "wrong", false, "sad"),
      ) as [FieldTeam, FieldTeam];
      center = (
        <FirstNotePlayCenter
          clue={clueChip}
          {...(clock ? { clock } : {})}
          call={
            <FirstNoteStamp>
              {FIRST_NOTE_COPY.stealStamp(teamName(stealer))}
            </FirstNoteStamp>
          }
          filled={seconds}
          live={clipPlaying}
          line={FIRST_NOTE_COPY.stealLine(seconds)}
        />
      );
    } else if (
      (view.phase === "resolved" || view.phase === "completed") &&
      view.reveal
    ) {
      const reveal = view.reveal;
      const winner = reveal.winnerTeamId;
      const answers = reveal.answers ?? {};
      title = winner
        ? reveal.stolen
          ? FIRST_NOTE_COPY.stolen
          : FIRST_NOTE_COPY.known
        : FIRST_NOTE_COPY.nobody;
      subtitle = songLine;
      const statusOf = (teamId: string) => {
        if (teamId === winner)
          return reveal.stolen
            ? FIRST_NOTE_COPY.stoleFrom(teamName(other(teamId)))
            : FIRST_NOTE_COPY.knewIn(reveal.finalBidSeconds);
        const said = answers[teamId];
        return said ? (
          <span className="line-clamp-2 [overflow-wrap:anywhere]">
            {FIRST_NOTE_COPY.said(said)}
          </span>
        ) : // Once the steal was reached both teams had their turn, so silence
        // is a minute that ran out, not a withdrawal.
        reveal.stolen ? (
          FIRST_NOTE_COPY.ranOut
        ) : (
          FIRST_NOTE_COPY.withdrew
        );
      };
      stage = [first, second].map((teamId) =>
        field(
          teamId,
          statusOf(teamId),
          teamId === winner ? "right" : answers[teamId] ? "wrong" : "watching",
          false,
          teamId === winner ? "cheer" : "sad",
        ),
      ) as [FieldTeam, FieldTeam];
      center = (
        <FirstNoteRevealCenter
          title={reveal.title}
          clue={clueChip}
          {...(winner
            ? {
                winner: {
                  name: teamName(winner),
                  slot: slotOf(winner),
                  points: reveal.points[winner] ?? 0,
                },
              }
            : {})}
        />
      );
      if (view.phase === "resolved") {
        end = (
          <NavigatorCta
            label={nextLabel}
            {...(navName
              ? {
                  person: {
                    kind: "moving" as const,
                    name: navName,
                    avatarKey: navPerson?.avatarKey,
                    slot: slotOf(navigator?.teamId),
                  },
                }
              : {})}
            {...(canAdvance ? { onAdvance: advance, advancing } : {})}
          />
        );
      }
    } else {
      stage = [first, second].map((teamId) =>
        field(teamId, FIRST_NOTE_COPY.waiting, "watching"),
      ) as [FieldTeam, FieldTeam];
    }

    if (answeringPhase && masterUrl) {
      // The clip normally plays from the answering phone; the host can still
      // start it here, as a fallback, and the room sees how long it runs.
      end = (
        <div className="w-full" data-testid="first-note-host-player">
          <FirstNotePlayer
            audioRef={audioRef}
            src={masterUrl}
            seconds={playableSeconds}
          />
        </div>
      );
    }

    return (
      <>
        <FirstNoteTvStage
          {...(scope ? { scope } : {})}
          title={title}
          {...(subtitle ? { subtitle } : {})}
          titleSize={title.length > 26 ? "lg" : "xl"}
          {...(end ? { end } : {})}
          teams={stage}
          center={center}
          rayColor={rayColor}
          phase={view.phase}
          clueMoment={clueMoment}
        />
      </>
    );
  }

  // ── The phones ───────────────────────────────────────────────────────────
  const ownTeam =
    typeof runtime.modeState.actorTeamId === "string"
      ? runtime.modeState.actorTeamId
      : undefined;
  const ownSlot = slotOf(ownTeam);
  const holderPerson = person(view.assignedParticipantId);
  const holderLine = (kind: PersonPhraseKind) =>
    holds ? undefined : (
      <div
        data-testid="first-note-phone-holder"
        className="flex min-h-12 items-center justify-center text-[18px] font-bold"
      >
        <PlayerLine
          avatarKey={holderPerson?.avatarKey}
          slot={ownSlot}
          size={34}
          className="gap-2"
        >
          <bdi>
            {personPhrase(kind, holderPerson?.displayName ?? "زميلكم")}
          </bdi>
        </PlayerLine>
      </div>
    );

  if (view.phase === "auction") {
    if (view.canBid && can("submit-first-note-bid")) {
      const opening = view.currentBidSeconds == null;
      const max = opening
        ? FIRST_NOTE_MAX_PLAYBACK_SECONDS
        : (view.currentBidSeconds ?? 16) - 1;
      const min = opening ? FIRST_NOTE_OPENING_MIN_BID : 1;
      // The pointer rests on the safest legal bid until the holder moves it.
      const chosen = Math.min(max, Math.max(min, bid ?? max));
      return (
        <FirstNotePhoneBid
          clue={clueChip}
          strip={
            opening
              ? {
                  start: `${copy.youOpen}،`,
                  end: FIRST_NOTE_COPY.openRange(min, max),
                }
              : {
                  start: (
                    <span className="inline-flex items-center gap-1.5">
                      <TeamDot slot={slotOf(view.currentBidTeamId)} size={14} />
                      <bdi>{copy.theySaid(teamName(view.currentBidTeamId))}</bdi>
                    </span>
                  ),
                  end: firstNoteSecondsLabel(view.currentBidSeconds ?? 0),
                }
          }
          seconds={chosen}
          slider={{ min, max, onChange: (value) => setBid(value) }}
          onBid={() =>
            dispatch("bid", "submit-first-note-bid", { seconds: chosen })
          }
          bidDisabled={!live || Boolean(sending) || chosen < min || chosen > max}
          sending={sending === "bid"}
          {...(view.canPass && can("pass-first-note-bid")
            ? {
                pass: {
                  onClick: () => dispatch("pass", "pass-first-note-bid"),
                  disabled: !live || Boolean(sending),
                },
              }
            : {})}
          holder={holderLine("decision")}
        />
      );
    }
    const mine = ownTeam
      ? [...view.bids].reverse().find((entry) => entry.teamId === ownTeam)
      : undefined;
    return (
      <FirstNotePhoneWait
        clue={clueChip}
        slot={slotOf(view.biddingTeamId)}
        testId="first-note-auction-waiting"
        {...(view.currentBidSeconds ? { seconds: view.currentBidSeconds } : {})}
        title={copy.deciding(teamName(view.biddingTeamId))}
        {...(mine ? { line: copy.youSaid(mine.seconds) } : {})}
      />
    );
  }

  if (answeringPhase) {
    if (view.canAnswer && can("submit-first-note-answer")) {
      const seconds = clipSeconds ?? FIRST_NOTE_MAX_PLAYBACK_SECONDS;
      return (
        <FirstNotePhoneAnswer
          clue={clueChip}
          clock={clock}
          seconds={seconds}
          live={clipPlaying}
          steal={view.phase === "steal"}
          why={
            alone && view.phase === "steal"
              ? noTv.rivalMissed(view.wrongAnswer?.answer)
              : undefined
          }
          onPlay={playClip}
          playBusy={
            !live ||
            playBusy ||
            soundWait ||
            !can(PLAY_CLIP) ||
            (alone && !masterUrl)
          }
          audio={
            alone && masterUrl ? { ref: audioRef, src: masterUrl } : undefined
          }
          soundFailed={soundFailed}
          answer={answer}
          onAnswer={setAnswer}
          onSend={() =>
            dispatch("answer", "submit-first-note-answer", {
              answer: answer.trim(),
            })
          }
          sendDisabled={!live || Boolean(sending) || !answer.trim()}
          sending={sending === "answer"}
          holder={holderLine("turn")}
        />
      );
    }
    // The other side waits for a slip; its steal would be its own last bid.
    const stealing = view.phase === "steal";
    return (
      <FirstNotePhoneWait
        clue={clueChip}
        clock={clock}
        slot={slotOf(owner)}
        testId="first-note-answer-waiting"
        {...(clipSeconds ? { seconds: clipSeconds } : {})}
        title={
          stealing
            ? copy.stealing(teamName(owner))
            : copy.listening(teamName(owner))
        }
        line={
          stealing
            ? copy.stealNoPoints
            : copy.stealChance(
                firstNoteStealSecondsFor(view.bids, ownTeam),
                view.bids.some((entry) => entry.teamId === ownTeam),
              )
        }
      />
    );
  }

  if (view.phase === "resolved" && view.reveal) {
    const reveal = view.reveal;
    const winner = reveal.winnerTeamId;
    const said = (id?: string) => (id && reveal.answers?.[id]) || undefined;
    const mine = said(ownTeam);
    const theirs = said(other(ownTeam));
    return (
      <QuestionAfter
        slot={ownSlot}
        delta={ownTeam ? (reveal.points[ownTeam] ?? 0) : 0}
        title={
          winner
            ? copy.known(winner === ownTeam, reveal.stolen)
            : FIRST_NOTE_COPY.nobody
        }
        {...(alone ? {} : { line: reveal.title })}
        nav={
          canAdvance
            ? {
                kind: "button",
                label: nextLabel,
                onClick: advance,
                busy: advancing,
              }
            : navName
              ? {
                  kind: "line",
                  text: personPhrase("moving", navName),
                  slot: slotOf(navigator?.teamId),
                  ...(navPerson?.avatarKey
                    ? { avatarKey: navPerson.avatarKey }
                    : {}),
                }
              : { kind: "none" }
        }
      >
        {alone ? (
          <>
            <QuestionTiles single>
              <QuestionTile
                label={noTv.song}
                gold
                testId="first-note-phone-song"
              >
                <BidiText>{reveal.title}</BidiText>
              </QuestionTile>
            </QuestionTiles>
            {(mine || theirs) && (
              <QuestionTiles single={!mine || !theirs}>
                {mine && (
                  <QuestionTile label={noTv.mine}>
                    <BidiText>{mine}</BidiText>
                  </QuestionTile>
                )}
                {theirs && (
                  <QuestionTile label={noTv.theirs}>
                    <BidiText>{theirs}</BidiText>
                  </QuestionTile>
                )}
              </QuestionTiles>
            )}
          </>
        ) : undefined}
      </QuestionAfter>
    );
  }

  return (
    <QuestionPlain testId="first-note-phone-status">
      {alone ? "لحظة…" : "عيونكم على الشاشة"}
    </QuestionPlain>
  );
}
