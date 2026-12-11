"use client";

import { useEffect } from "react";
import { Volume1 } from "lucide-react";
import { useLiveSession } from "../../hooks/live-session-context";
import { useLiveSessionClock } from "../../hooks/live-session-clock-context";
import type { GameplayRuntimeSnapshot } from "../../model";
import { readRevealMoment } from "../reveal/read-reveal-moment";
import { revealFlashMs } from "../resolution-pacing";
import { useResolutionReveal } from "../use-resolution-reveal";
import { useCountdownSurface } from "./countdown-presentation";
import {
  primeCountdownSoundOnFirstGesture,
  useAudioLocked,
} from "./countdown-sound";
import { useMobileParticipantId } from "./mobile-gameplay-shell";
import { QuestionReveal } from "./question-reveal";
import { useRevealCue } from "./use-reveal-cue";

/**
 * The per-question verdict, mounted once over whichever mechanic is running.
 *
 * It lives beside the mechanic rather than inside it so a teammate's locked
 * `WatchOnly` view, a completed snapshot and a mechanic that has already moved
 * on all still see the same card: none of them can hide it. It is derived from
 * the server's `resolvedAt` against the session clock, so a reconnect shows the
 * rest of a beat and never replays one that is over.
 */
export function QuestionRevealLayer({
  runtime,
}: {
  runtime: GameplayRuntimeSnapshot;
}) {
  const { snapshot } = useLiveSession();
  const surface = useCountdownSurface();
  const nowMs = useLiveSessionClock();
  const audioLocked = useAudioLocked();
  const participantId = useMobileParticipantId();
  const stage = surface === "stage";
  const modeKey = runtime.mode.key;

  // Browsers only allow sound after a gesture, so the room's screen unlocks it
  // on the first tap anywhere. Phones never sound the reveal, so they skip it.
  useEffect(() => {
    if (!stage) return;
    return primeCountdownSoundOnFirstGesture();
  }, [stage]);

  // A phone knows its own team; the room's screen has no "own" side at all.
  const ownTeamId = stage
    ? undefined
    : snapshot?.participants.find((person) => person.id === participantId)
        ?.teamId;

  // The moment may be published on the live state or on the round that just
  // completed, so the round's copy is tried when the runtime's has nothing.
  const moment =
    readRevealMoment(modeKey, runtime.modeState, { ownTeamId }) ??
    readRevealMoment(modeKey, runtime.activeRound?.modeState, { ownTeamId });

  const beatOpen = useResolutionReveal({
    resolvedAt: moment?.resolvedAt,
    modeKey,
  });
  const flashMs = revealFlashMs(modeKey);
  const flash = flashMs > 0;
  const resolvedMs = moment ? Date.parse(moment.resolvedAt) : Number.NaN;
  const flashOpen =
    flash && Number.isFinite(resolvedMs) && nowMs - resolvedMs < flashMs;
  // A cue-only moment is heard on the stage and never shown on any surface.
  const open =
    moment !== undefined &&
    moment.cueOnly !== true &&
    (flash ? flashOpen : beatOpen);

  useRevealCue(moment);

  const teams = snapshot?.teams ?? [];

  return (
    <>
      {open && moment ? (
        flash ? (
          <div
            data-testid="question-reveal-flash"
            className="pointer-events-none absolute inset-x-2 top-2 z-30 mx-auto max-w-md"
          >
            <QuestionReveal moment={moment} teams={teams} size="compact" />
          </div>
        ) : stage ? (
          <div className="pointer-events-none absolute inset-0 z-30 grid place-items-center p-6">
            <div className="w-full max-w-2xl">
              <QuestionReveal moment={moment} teams={teams} size="stage" />
            </div>
          </div>
        ) : (
          <div className="pointer-events-none absolute inset-x-2 top-2 z-30">
            <QuestionReveal moment={moment} teams={teams} size="compact" />
          </div>
        )
      ) : null}
      {stage && audioLocked ? (
        <p
          data-testid="reveal-audio-locked"
          className="pointer-events-none absolute bottom-2 start-2 z-30 inline-flex max-sm:static max-sm:mx-auto max-sm:w-fit items-center gap-1.5 rounded-full bg-brand-navy/80 px-3 py-1 text-small font-bold text-white"
        >
          <Volume1 className="size-4" aria-hidden />
          اضغط لتشغيل الأصوات
        </p>
      ) : null}
    </>
  );
}
