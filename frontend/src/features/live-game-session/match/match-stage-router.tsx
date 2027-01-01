"use client";

import { STATE_ACTION, StateCard } from "@/components/akwaan/state-card";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { AkwaanLoader } from "@/components/akwaan/akwaan-loader";
import { MATCH_SETUP_ROUTE } from "@/features/match-setup/routes";
import { RyoGameplayPanel } from "../components/ryo-gameplay-panel";
import { Top5Panel } from "../components/top5-panel";
import { ClosestGameplayPanel } from "../components/closest-gameplay-panel";
import { OneClueGameplayPanel } from "../components/one-clue-gameplay-panel";
import { RakkibhaPanel } from "../components/rakkibha-panel";
import { RakkibhaScreen } from "../components/rakkibha-screen";
import { ComboGameplayPanel } from "../components/combo-gameplay-panel";
import { BombGameplayPanel } from "../components/bomb-gameplay-panel";
import {
  BombHolderSetup,
  bombHolderSetupPending,
} from "../components/bomb-holder-setup";
import { MarhalaScreen } from "../components/marhala-screen";
import { MarhalaPhonePanel } from "../components/marhala-phone-panel";
import { RAKKIBHA_MODE_KEY } from "./rakkibha.presentation";
import { COMBO_MODE_KEY } from "./combo.presentation";
import { MARHALA_MODE_KEY } from "./marhala.presentation";
import { ODD_PIECE_MODE_KEY } from "./odd-piece.presentation";
import { OddPieceGameplayPanel } from "../components/odd-piece-gameplay-panel";
import { LAQATHA_MODE_KEY } from "./laqatha.presentation";
import { LaqathaGameplayPanel } from "../components/laqatha-gameplay-panel";
import { EKSHIFNI_MODE_KEY } from "./ekshifni.presentation";
import { EkshifniGameplayPanel } from "../components/ekshifni-gameplay-panel";
import { LA_TAHRIQHA_MODE_KEY } from "./la-tahriqha.presentation";
import { LaTahriqhaGameplayPanel } from "../components/la-tahriqha-gameplay-panel";
import { TRAVEL_CALL_MODE_KEY } from "./travel-call.presentation";
import { ERASER_MODE_KEY } from "./eraser.presentation";
import { EraserGameplayPanel } from "../components/eraser-gameplay-panel";
import { TravelCallGameplayPanel } from "../components/travel-call-gameplay-panel";
import { FIRST_NOTE_MODE_KEY } from "./first-note.presentation";
import { FirstNoteGameplayPanel } from "../components/first-note-gameplay-panel";
import { MOVING_XO_MODE_KEY } from "./moving-xo.presentation";
import { MovingXoScreen } from "../components/moving-xo-screen";
import { MovingXoPhonePanel } from "../components/moving-xo-phone-panel";
import { QASSA_ATHAR_MODE_KEY } from "./qassa-athar.presentation";
import { QassaAtharGameplayPanel } from "../components/qassa-athar-gameplay-panel";
import { WaitingRoom } from "../components/waiting-room";
import { JoinWait } from "./components/lobby-phone";
import { useLiveSession } from "../hooks/live-session-context";
import {
  useRecurringQuestionTransition,
  WaitingForNextQuestionProvider,
} from "../hooks/use-recurring-question-transition";
import { LookStage } from "@/components/look/look-stage";
import { usePhonesOnly } from "../hooks/use-phones-only";
import { MatchConnectionBanner } from "./components/match-connection-banner";
import { UnifiedBoard } from "./components/unified-board";
import { useLaptopBoard } from "./components/use-laptop-board";
import { UnifiedChallengeResultStage } from "./components/unified-challenge-result-stage";
import { UnifiedChallengeStage } from "./components/unified-challenge-stage";
import { UnifiedMatchComplete } from "./components/unified-match-complete";
import { ParticipantWaiting } from "./components/participant-waiting";
import {
  usePhoneNextPick,
  usePhonePickerStart,
} from "./components/next-pick-stage";
import {
  PhonesOnlyEnded,
  PhonesOnlyResult,
  usePhonesOnlyAway,
} from "./components/phones-only-stage";
import { UnifiedPreflightStage } from "./components/unified-preflight-stage";
import type { MatchActor } from "./types";
import { CountdownSurfaceProvider } from "./components/countdown-presentation";
import { useMobileSurface } from "./components/mobile-gameplay-shell";
import { QuestionPreparing } from "./components/stage/question-moments";
import { QuestionRevealLayer } from "./components/question-reveal-layer";
import type { GameplayRuntimeSnapshot } from "../model";
import { isMatchStageKey } from "./types";

/**
 * The only Match router.
 *
 * A Match has five stages and this switch has five branches. Anything else — an
 * unknown key, or a stage whose projection is missing — is reported as a recovery
 * error rather than mapped onto the board, because silently showing the board for
 * a state the server did not mean is how a host ends up acting on a lie.
 *
 * `challenge_result` is a real stage, not a frontend interlude: the server is
 * standing on it too, so a refresh during a reveal comes back to the reveal.
 */
export function MatchStageRouter({
  actor,
  participantId,
}: {
  actor: MatchActor;
  /** A phone, so its waiting screen can name the team it belongs to. */
  participantId?: string;
}) {
  const laptopScreen = useLaptopBoard();
  const { snapshot, error, resync } = useLiveSession();
  // Picking and starting the next challenge from a phone; `null` keeps the
  // phone's own wait (no picker named, or an older server).
  const phoneParticipant = actor === "participant" ? participantId : undefined;
  const phonePick = usePhoneNextPick(phoneParticipant);
  const phoneStart = usePhonePickerStart(phoneParticipant);
  const phonesOnly = usePhonesOnly(phoneParticipant);
  const friendAway = usePhonesOnlyAway(phonesOnly);

  if (!snapshot) {
    return (
      <div data-testid="match-loading" dir="rtl">
        <AkwaanLoader
          label={actor === "participant" ? "نجهّز شاشتك" : "نجهّز مباراتكم"}
          line="ثواني ونبدأ"
        />
      </div>
    );
  }
  // One player ended a game the other had left.
  if (phonesOnly && snapshot.status === "cancelled") return <PhonesOnlyEnded />;
  if (!snapshot.match) return <MatchAbsent actor={actor} />;

  const match = snapshot.match;
  const stage = match.stage.key;
  const isPhone = actor === "participant";
  // A phone shows the team it belongs to while it waits; it has no other use for
  // its own identity, because the server already scopes everything else to it.
  const phoneTeamId = participantId
    ? snapshot.participants.find((person) => person.id === participantId)
        ?.teamId
    : undefined;
  // With one player a side, the side's name is the player's own.
  const phoneTeamName =
    phoneTeamId && !phonesOnly
      ? snapshot.teams.find((team) => team.id === phoneTeamId)?.name
      : undefined;

  const laptopBoard =
    laptopScreen &&
    !isPhone &&
    stage === "board" &&
    snapshot.status !== "waiting" &&
    snapshot.status !== "ready";

  let content: React.ReactNode;
  // Before the session starts, nobody is playing: the screens show the room
  // filling up rather than a board with nothing on it. A phone keeps the waiting
  // screen it already lands on after joining.
  if (snapshot.status === "waiting" || snapshot.status === "ready") {
    content = isPhone ? (
      phonesOnly?.isHost ? (
        // No TV: the first player's phone is the room. The frame never scrolls,
        // so what is taller than a small phone scrolls in here.
        <LookStage
          data-testid="phones-only-room"
          className="flex min-h-0 flex-1 flex-col overflow-y-auto px-[18px] pb-4"
        >
          <WaitingRoom />
        </LookStage>
      ) : (
        <JoinWait {...(participantId ? { participantId } : {})} />
      )
    ) : (
      <RoomScreen>
        <WaitingRoom />
      </RoomScreen>
    );
  } else if (friendAway) {
    content = friendAway;
  } else if (!isMatchStageKey(stage)) {
    content = (
      <UnsupportedStage stage={stage} actor={actor} onResync={resync} />
    );
  } else if (stage === "board") {
    // The board is the host's screen. A phone between challenges waits instead,
    // on the page it joined on, with its socket open.
    content = isPhone ? (
      (phonePick ?? (
        <ParticipantWaiting
          {...(phoneTeamName ? { teamName: phoneTeamName } : {})}
          {...(participantId ? { participantId } : {})}
        />
      ))
    ) : (
      <UnifiedBoard actor={actor} />
    );
  } else if (stage === "preflight") {
    // The preflight is entirely server state; without it there is nothing to show
    // and nothing to launch.
    content = !match.unified.preflight ? (
      <UnsupportedStage stage={stage} actor={actor} onResync={resync} />
    ) : isPhone && !match.unified.preflight.requiresPhones ? (
      // Being gathered for a challenge that does not want phones would be a lie.
      <ParticipantWaiting
        {...(phoneTeamName ? { teamName: phoneTeamName } : {})}
        {...(participantId ? { participantId } : {})}
      />
    ) : isPhone && phoneStart ? (
      phoneStart
    ) : (
      <UnifiedPreflightStage
        actor={actor}
        {...(participantId ? { participantId } : {})}
      />
    );
  } else if (stage === "challenge") {
    content = <UnifiedChallengeStage actor={actor} />;
  } else if (stage === "challenge_result") {
    // A phone gets one screen that is both the result and the wait for whatever
    // comes next — no second page, no redirect, same socket.
    content = phonesOnly ? (
      <PhonesOnlyResult
        player={phonesOnly}
        next={
          phonePick ?? (
            <ParticipantWaiting {...(participantId ? { participantId } : {})} />
          )
        }
      />
    ) : isPhone ? (
      (phonePick ?? (
        <ParticipantWaiting
          {...(match.challengeResult
            ? { challengeResult: match.challengeResult }
            : {})}
          {...(phoneTeamName ? { teamName: phoneTeamName } : {})}
          {...(participantId ? { participantId } : {})}
        />
      ))
    ) : (
      <UnifiedChallengeResultStage actor={actor} />
    );
  } else {
    content = isPhone ? (
      <ParticipantWaiting
        matchComplete
        {...(phoneTeamName ? { teamName: phoneTeamName } : {})}
        {...(phoneTeamId ? { teamId: phoneTeamId } : {})}
        {...(participantId ? { participantId } : {})}
      />
    ) : (
      <RoomScreen>
        <UnifiedMatchComplete actor={actor} />
      </RoomScreen>
    );
  }

  return (
    <main
      dir="rtl"
      className={cn(
        "mx-auto flex w-full flex-col gap-4",
        // The board, a challenge in play and its result are laid out across
        // the whole region; the result stage narrows the canvases drawn for
        // less.
        stage === "board" ||
          stage === "challenge" ||
          (stage === "match_complete" && !isPhone) ||
          (stage === "challenge_result" && !isPhone)
          ? "max-w-[92rem]"
          : "max-w-6xl",
        // The laptop board spreads its three Worlds across the whole screen.
        laptopBoard && "max-w-none",
        // Every stage measures itself against the height the shell hands
        // down (the board sizes its Worlds to it, a challenge centres in it).
        // This element is in the middle of that chain, so it has to pass the
        // height on rather than wrap the stage in a block box: a size
        // container that inherits no height collapses, and the three Worlds
        // disappear.
        "min-h-0 flex-1",
      )}
      data-match-actor={actor}
      data-match-stage={stage}
    >
      <MatchConnectionBanner phone={isPhone} />
      {error && actor !== "controller" && (
        <p className="sr-only" role="alert">
          ما قدرنا نحدّث المباراة. نحاول مرة ثانية من عندنا.
        </p>
      )}
      {content}
    </main>
  );
}

/**
 * A stage this client cannot render.
 *
 * Deliberately explicit about which key arrived: the host cannot fix it, but the
 * person they call can, and resyncing is the one action that might resolve it.
 */
function UnsupportedStage({
  stage,
  actor,
  onResync,
}: {
  stage: string;
  actor: MatchActor;
  onResync?: () => void;
}) {
  const phone = actor === "participant";
  return (
    <StateCard
      role="alert"
      data-testid="match-stage-recovery"
      {...(phone ? {} : { size: "screen" as const })}
      title={phone ? "ما قدرنا نعرض شاشتك" : "ما قدرنا نعرض هالمرحلة"}
      line={
        phone
          ? "مكانك في الفريق محفوظ. جرّب مرة ثانية."
          : "المباراة محفوظة وما تغيّر فيها شي. جرّبوا مرة ثانية."
      }
      actions={
        <button
          type="button"
          onClick={() => onResync?.()}
          className={STATE_ACTION.primary}
        >
          حاول مرة ثانية
        </button>
      }
      detail={`stage: ${stage || "—"}`}
    />
  );
}

/**
 * A live session with no Match.
 *
 * A Match is created by the setup wizard, before the session exists, so there is
 * nothing to start from here — only somewhere to go.
 */
function MatchAbsent({ actor }: { actor: MatchActor }) {
  if (actor !== "controller") {
    return (
      <StateCard
        data-testid="match-absent"
        title="المباراة ما بدأت للحين"
        line="ننتظر صاحب المباراة يبدأها. خلّوا الصفحة مفتوحة."
      />
    );
  }
  return (
    <StateCard
      data-testid="match-absent"
      title="ما لقينا هالمباراة"
      line="الرابط ما يودّي لمباراة عندنا. ممكن انتهت، أو الرابط ناقص."
      actions={
        <>
          <Link href="/matches" className={STATE_ACTION.primary}>
            مبارياتي
          </Link>
          <Link href={MATCH_SETUP_ROUTE} className={STATE_ACTION.secondary}>
            مباراة جديدة
          </Link>
        </>
      }
    />
  );
}

/**
 * How long a spectating surface waits for the activation update before asking.
 *
 * Comfortably longer than a healthy activation round-trip, so the normal path
 * is always the one that wins, and short enough that a lost update costs a
 * pause rather than the rest of the match.
 */
const PRESENTATION_RESYNC_GRACE_MS = 2_500;
/** The challenges whose phone already stands on the question frame. */
const QUESTION_FRAME_MODES: ReadonlySet<string> = new Set([
  "bomb",
  "closest",
  "read-your-opponent",
  "top-5",
  COMBO_MODE_KEY,
  ERASER_MODE_KEY,
  FIRST_NOTE_MODE_KEY,
  LA_TAHRIQHA_MODE_KEY,
  LAQATHA_MODE_KEY,
  MARHALA_MODE_KEY,
  MOVING_XO_MODE_KEY,
  QASSA_ATHAR_MODE_KEY,
]);
/** A non-acknowledging «اقرأ خصمك» surface: every 400 ms, at most 12 times. */
const SPECTATOR_RESYNC_MS = 400;
const SPECTATOR_RESYNC_ATTEMPTS = 12;

/**
 * The runtime in progress, routed by its own mode key.
 *
 * The key is the authoritative runtime identity the server published; nothing here
 * compares a challenge name or a slug. A phone gets the mechanic's private
 * projection, a screen and the host get the public one.
 */
export function MatchGameplayRenderer({ actor }: { actor: MatchActor }) {
  const phone = useMobileSurface();
  const {
    snapshot,
    presentationReady,
    presentationReadySocket,
    connectionEpoch,
    resync,
  } = useLiveSession();
  const gameplay = snapshot?.gameplay;
  // Fair-start: while a mechanic that opted into presentation activation is
  // preparing, the server sends no playable content — only this marker. This
  // surface acknowledges once (per runtime revision) that it can present, which
  // is what lets the server start the clock, and shows a preparing loader until
  // the real gameplay arrives.
  const awaiting =
    (gameplay?.modeState as { awaitingPresentation?: boolean } | undefined)
      ?.awaitingPresentation === true;
  // A mechanic that declares multiple surfaces (RYO) must be acknowledged over
  // the socket so the server can bind the ack to this exact connection and
  // withdraw it on disconnect. Single-surface mechanics keep the HTTP ack.
  const multiSurface = gameplay?.presentationSurface?.running === true;
  const deferOddPieceHotspotAck = gameplay?.mode.key === ODD_PIECE_MODE_KEY;
  // The acknowledgement is keyed to the exact runtime revision, and is pinned
  // ONLY once the request has actually been issued and accepted. An attempt that
  // could not be delivered (or that the server rejected) leaves the key open, so
  // the next authoritative snapshot retries — this is what lets a cold-open or a
  // refresh into an already-awaiting runtime acknowledge, instead of depending on
  // provider effect ordering. `inFlightRef` keeps a still-pending attempt from
  // being duplicated; once activated, `awaiting` is false and nothing is sent.
  const ackedRef = useRef<string | null>(null);
  const inFlightRef = useRef<string | null>(null);
  // A newer snapshot that arrived while an attempt was in flight is a wake-up we
  // must not lose: the in-flight guard drops it, but the attempt it deferred to
  // is carrying revisions that are now stale, so the server may refuse it.
  const retryOwedRef = useRef(false);
  const [retryTick, setRetryTick] = useState(0);
  useEffect(() => {
    if (!awaiting || !gameplay || !snapshot || deferOddPieceHotspotAck) return;
    const ack = multiSurface ? presentationReadySocket : presentationReady;
    if (!ack) return;
    // Recurring fair-start: the server projects a `generation` on the surface only
    // while a recurring presentation is prepared. Its acknowledgement identity is
    // SEMANTIC — the runtime, that generation, this surface's capability, and the
    // socket connection epoch — never the runtime revision. So a success for
    // generation N never suppresses N+1, an ordinary revision bump on the same live
    // connection does not re-acknowledge (no storm), and a reconnect (new epoch,
    // after which the server withdrew the old readiness) does re-acknowledge. The
    // client only echoes what the server projected and never invents a generation.
    // Initial fair-start over the socket is just as semantic: with two phones
    // holding it, one phone's word raises the revision, and a revision identity
    // made the other answer that with a word of its own, without end. The HTTP
    // acknowledgement is bound to no connection and keeps its revision identity.
    // A surface the server is not waiting on must stay silent. المرحلة (and
    // every other `shared`-only mechanic) can never resolve a capability for a
    // phone, so an acknowledgement from one is refused
    // `PRESENTATION_SURFACE_INVALID` every single time — which is exactly the
    // "تعذّر تنفيذ آخر إجراء" banner a real device showed on every question.
    // The phone is a spectator of this readiness; the shared screen activates.
    // `required` is absent for mechanics that declare no required set, and those
    // keep acknowledging as before.
    if (gameplay.presentationSurface?.required === false) return;
    const generation = gameplay.presentationSurface?.generation;
    const capability = gameplay.presentationSurface?.capability;
    const key =
      generation !== undefined
        ? `${gameplay.mode.key}:gen${generation}:${capability ?? "single"}:conn${
            connectionEpoch ?? 0
          }`
        : multiSurface
          ? `${gameplay.runtimeId}:initial:${capability ?? "single"}:conn${
              connectionEpoch ?? 0
            }`
          : `${gameplay.mode.key}:${gameplay.revision}:initial`;
    if (ackedRef.current === key) return;
    if (inFlightRef.current === key) {
      // Same identity, newer revisions. Owe a retry instead of dropping this.
      retryOwedRef.current = true;
      return;
    }
    inFlightRef.current = key;
    retryOwedRef.current = false;
    let accepted = false;
    ack({
      expectedSessionRevision: snapshot.revision,
      expectedRuntimeRevision: gameplay.revision,
      ...(generation !== undefined
        ? { presentationGeneration: generation }
        : {}),
    })
      .then(() => {
        accepted = true;
        ackedRef.current = key;
      })
      .catch(() => {
        // Not accepted: leave the key unpinned so a later snapshot retries.
      })
      .finally(() => {
        if (inFlightRef.current === key) inFlightRef.current = null;
        // A refused ack mutates nothing, so the server publishes nothing and no
        // further snapshot is owed to us. If one arrived mid-flight we already
        // consumed it above, so waiting for "a later snapshot" would wait for a
        // wake-up that is never coming. Re-run now with the revisions we hold.
        if (!accepted && retryOwedRef.current) {
          retryOwedRef.current = false;
          setRetryTick((tick) => tick + 1);
        }
      });
  }, [
    awaiting,
    gameplay,
    snapshot,
    presentationReady,
    presentationReadySocket,
    multiSurface,
    connectionEpoch,
    retryTick,
    deferOddPieceHotspotAck,
  ]);

  // Which mechanics can hold their stage up through a recurring wait.
  //
  // The server sends no playable content while a generation is prepared, so a
  // view only belongs here once it can draw its persistent chrome from the
  // retained runtime and put *only* its question region into a waiting state.
  // المرحلة does: the board and the pawns are the stage, and the question is a
  // panel beside them. Everything else keeps the preparing screen until its own
  // view can make the same split — showing a stale question would be worse than
  // showing a loader.
  const transition = useRecurringQuestionTransition(gameplay, {
    stageSurvivesTransition:
      gameplay?.mode.key === MARHALA_MODE_KEY ||
      gameplay?.mode.key === MOVING_XO_MODE_KEY,
  });

  // Safety net for a wait this surface cannot end by itself.
  //
  // The only way a waiting surface learns that a presentation activated is the
  // update that follows. When that update is lost nothing here retries, because
  // nothing here is owed anything — so after a short grace, ask once through
  // the same canonical snapshot path everything else uses.
  //
  // The precondition is simply "this surface is waiting". It was once narrowed
  // to a surface the server had named a spectator (`required === false`), which
  // covered recurring questions and missed the first challenge start entirely:
  // المرحلة declares no required surface until its phase is `question`, so the
  // launch window projects `{ running: true }` with neither `required` nor a
  // generation, and a lost activation there left a real phone on the branded
  // loader until it was manually refreshed. A required surface deserves the
  // same net anyway — it can lose an update too — and asking is only a read:
  // it cannot acknowledge anything, and the acknowledgement path above keeps
  // its own in-flight and pinned guards.
  //
  // Also covers reaching the challenge stage with no runtime adopted at all,
  // which is the same inconsistency one step earlier.
  //
  // One bounded attempt per wait, not a poll: the effect is keyed on the
  // revisions it is waiting past, so adopting anything cancels it and nothing
  // re-arms until the next wait begins. It never reloads the page, never
  // navigates and never touches gameplay.
  const awaitingAuthoritativeState = awaiting || !gameplay;
  // A «اقرأ خصمك» surface the server is not waiting on (a teammate's phone)
  // sends no acknowledgement, so no reply carries the activation to it; at the
  // ordinary grace it joined the 2.65 s count late or only at «يلا!». It asks
  // sooner, a few times, while the wait lasts — still only reads.
  const quickSpectator =
    awaiting &&
    gameplay?.mode.key === "read-your-opponent" &&
    gameplay.presentationSurface?.required === false;
  useEffect(() => {
    if (!awaitingAuthoritativeState || !resync) return;
    if (quickSpectator) {
      let attempts = 0;
      const timer = setInterval(() => {
        attempts += 1;
        resync();
        if (attempts >= SPECTATOR_RESYNC_ATTEMPTS) clearInterval(timer);
      }, SPECTATOR_RESYNC_MS);
      return () => clearInterval(timer);
    }
    const timer = setTimeout(resync, PRESENTATION_RESYNC_GRACE_MS);
    return () => clearTimeout(timer);
  }, [
    quickSpectator,
    awaitingAuthoritativeState,
    resync,
    gameplay?.revision,
    gameplay?.presentationSurface?.generation,
    snapshot?.revision,
    connectionEpoch,
  ]);

  if (!gameplay) return null;
  // القنبلة holds its start until each team's captain has chosen a holder.
  // The server projects only that setup while it waits — never a picture.
  if (
    awaiting &&
    gameplay.mode.key === "bomb" &&
    bombHolderSetupPending(gameplay.modeState)
  ) {
    return <BombHolderSetup runtime={gameplay} actor={actor} />;
  }
  if (awaiting && !transition.keepStageMounted && !deferOddPieceHotspotAck) {
    // Two different waits, and only one of them is a page opening.
    //
    // A cold open has nothing on screen yet, so the full branded loader is
    // honest. A recurring transition mid-match is the gap between two
    // questions: the room just answered one and is about to get the next, and
    // filling the phone with a loading screen every time reads as the app
    // restarting. The server projects a generation only on the recurring wait,
    // which is exactly the distinction. Neither reveals the prepared question.
    const recurring = gameplay.presentationSurface?.generation !== undefined;
    if (recurring) {
      if (phone && QUESTION_FRAME_MODES.has(gameplay.mode.key)) {
        return <QuestionPreparing />;
      }
      return (
        <p
          role="status"
          aria-live="polite"
          data-testid="challenge-preparing"
          data-preparing="recurring"
          className="flex items-center justify-center gap-2 py-6 text-small font-black text-muted-foreground"
        >
          <span
            aria-hidden
            className="size-2 animate-pulse rounded-full bg-brand-gold motion-reduce:animate-none"
          />
          السؤال التالي بعد لحظة…
        </p>
      );
    }
    return (
      <div
        className="grid place-items-center py-16"
        data-testid="challenge-preparing"
        data-preparing="initial"
      >
        <AkwaanLoader label="نجهّز التحدي…" />
      </div>
    );
  }
  // While a recurring generation is prepared the live snapshot carries no
  // playable content, so the stage draws from the last runtime that did. The
  // actions are dropped either way: nothing is answerable between questions.
  const stage = transition.keepStageMounted
    ? { ...(transition.stageRuntime ?? gameplay), availableActions: [] }
    : gameplay;
  const runtime =
    actor === "shared-screen" ? { ...stage, availableActions: [] } : stage;
  return (
    <WaitingForNextQuestionProvider waiting={transition.keepStageMounted}>
      {/* The room's screens get the large, audible countdown; phones keep the
          compact one. Presentation only — every deadline stays the server's. */}
      <CountdownSurfaceProvider
        surface={actor === "participant" ? "compact" : "stage"}
      >
        {/* No box around the mechanic: the stage parent centres it and spaces
            its siblings, and a wrapper would change both. The layer is
            absolutely positioned against that parent, which is `relative`. */}
        {renderMechanic(runtime, actor)}
        <QuestionRevealLayer runtime={runtime} />
      </CountdownSurfaceProvider>
    </WaitingForNextQuestionProvider>
  );
}

/**
 * A screen the whole room shares, outside a challenge: the lobby and the end of
 * the Match. Without it their sounds land on the default, silent surface.
 */
function RoomScreen({ children }: { children: React.ReactNode }) {
  return (
    <CountdownSurfaceProvider surface="stage">
      {children}
    </CountdownSurfaceProvider>
  );
}

/** The mechanic a runtime names, and nothing else. */
function renderMechanic(
  runtime: GameplayRuntimeSnapshot,
  actor: MatchActor,
): React.ReactElement | null {
  switch (runtime.mode.key) {
    case "read-your-opponent":
      return <RyoGameplayPanel runtime={runtime} />;
    case "top-5":
      return <Top5Panel runtime={runtime} />;
    case "closest":
      return <ClosestGameplayPanel runtime={runtime} />;
    case "one-clue":
      return <OneClueGameplayPanel runtime={runtime} />;
    case RAKKIBHA_MODE_KEY:
      return actor === "participant" ? (
        <RakkibhaPanel runtime={runtime} />
      ) : (
        <RakkibhaScreen runtime={runtime} />
      );
    // One panel for all three actors: the server sends each a different
    // projection, so the screen a viewer gets is decided there, not here.
    case COMBO_MODE_KEY:
      return <ComboGameplayPanel runtime={runtime} />;
    // Bomb runs on the session clock and shows the same screen to everyone; the
    // panel reads the active team from the snapshot rather than from the actor.
    case "bomb":
      return <BombGameplayPanel runtime={runtime} />;
    // The board is the shared screen's whole job, and a phone's job is one tap or
    // one typed answer — two different information roles, so two views rather than
    // one responsive component pretending to serve both.
    case MARHALA_MODE_KEY:
      return actor === "participant" ? (
        <MarhalaPhonePanel runtime={runtime} />
      ) : (
        <MarhalaScreen runtime={runtime} />
      );
    case ODD_PIECE_MODE_KEY:
      return <OddPieceGameplayPanel runtime={runtime} actor={actor} />;
    // One panel for shared screen and phones: the server projects a different
    // safe view to each, so the claim/answer controls appear only where allowed.
    case LAQATHA_MODE_KEY:
      return <LaqathaGameplayPanel runtime={runtime} actor={actor} />;
    // Same split: the picture and its masks are the shared screen's whole job,
    // and the phone gets numbers and a text field. One panel, because the server
    // decides which of the two it is projecting to.
    case EKSHIFNI_MODE_KEY:
      return <EkshifniGameplayPanel runtime={runtime} actor={actor} />;
    // One panel for every surface: the server already decided what each of them
    // may know about the dish and the picks, so this only chooses a screen,
    // never a secret.
    case LA_TAHRIQHA_MODE_KEY:
      return <LaTahriqhaGameplayPanel runtime={runtime} actor={actor} />;
    // One panel again: no surface is sent the place, or the other team's pin,
    // before the reveal.
    case TRAVEL_CALL_MODE_KEY:
      return <TravelCallGameplayPanel runtime={runtime} actor={actor} />;
    // One panel again: the word is sent only to the phones that may have it.
    case ERASER_MODE_KEY:
      return <EraserGameplayPanel runtime={runtime} actor={actor} />;
    case FIRST_NOTE_MODE_KEY:
      return <FirstNoteGameplayPanel runtime={runtime} actor={actor} />;
    // Moving XO keeps its public board on the room screen and gives phones only
    // the action the actor-safe projection permits: answer, place, or wait.
    case MOVING_XO_MODE_KEY:
      return actor === "participant" ? (
        <MovingXoPhonePanel runtime={runtime} />
      ) : (
        <MovingXoScreen runtime={runtime} />
      );
    // One panel for every surface: the server never projects the hidden
    // animal, and tells each phone whether the guess is its own to send.
    case QASSA_ATHAR_MODE_KEY:
      return <QassaAtharGameplayPanel runtime={runtime} actor={actor} />;
    default:
      // The server started a mechanic this client has no screen for. Saying so is
      // the only honest option: the runtime is real and running.
      return (
        <section
          role="alert"
          data-testid="runtime-renderer-missing"
          className="space-y-2 rounded-[var(--radius)] border border-warning/35 bg-warning-subtle p-6 text-center"
        >
          <AlertTriangle className="mx-auto size-7 text-warning" aria-hidden />
          <p className="text-body font-black text-foreground">
            لا توجد شاشة لهذا التحدي في هذا التطبيق
          </p>
          <p className="text-small text-muted-foreground">
            هذا التحدي يحتاج إصدارًا أحدث من اللعبة. حدِّث الصفحة، أو ألغِ
            التحدي وواصلوا اللعب.
          </p>
          <p className="text-small font-bold text-muted-foreground">
            آلية اللعب: <span dir="ltr">{runtime.mode.key}</span>
          </p>
        </section>
      );
  }
}
