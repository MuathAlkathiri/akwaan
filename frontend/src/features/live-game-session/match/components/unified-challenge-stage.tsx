"use client";

import { Fragment, useCallback, useRef, useState } from "react";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pauseActiveChallenge } from "@/features/match-setup";
import { occurrenceLabel } from "@/features/match-setup";
import { useLiveSession } from "../../hooks/live-session-context";
import { MatchGameplayRenderer } from "../match-stage-router";
import { ChallengeContextStrip } from "./challenge-context-strip";
import { ChallengeStripSlotContext } from "./challenge-frame";
import { QuestionBackdrop } from "./question-backdrop";
import { localizeMatchError } from "../errors/match-errors";
import type { MatchActor } from "../types";
import {
  ChallengeAbortSlotContext,
  CurrentChallengeRayColor,
} from "../../components/ryo-tv-screen";
import { ChallengeWorldNameContext } from "./stage/stage-context";

/**
 * Challenges that draw the approved context strip themselves, each with its own
 * turn chip in its own panel. The Match-wide «دور …» band would only say it
 * twice, a whole row higher up, on a screen that needs that row back.
 */
export const SELF_FRAMED_MODES: ReadonlySet<string> = new Set([
  "marhala",
  "moving-xo",
  "qassa-athar",
  "top-5",
  "bomb",
  "combo",
  "odd-piece",
  "ekshifni",
  "la-tahriqha",
  "travel-call",
  "eraser",
  "first-note",
  "read-your-opponent",
  "closest",
  "laqatha",
]);

/**
 * Challenges whose own top row holds the host's way back to the board, so it
 * does not take a row of its own under a full-height stage.
 */
const ABORT_IN_TOP_ROW_MODES: ReadonlySet<string> = new Set([
  "marhala",
  "odd-piece",
  "read-your-opponent",
  "combo",
  "laqatha",
  "bomb",
  "closest",
  "top-5",
  "qassa-athar",
  "moving-xo",
  "la-tahriqha",
  "travel-call",
  "eraser",
  "first-note",
]);

/**
 * A challenge in progress.
 *
 * The header names the position from the board projection the Match already
 * carries, so it says the same thing the tile said. The gameplay itself belongs to
 * the mechanic's own renderer, which is chosen by the runtime's mode key — this
 * component never reaches into runtime state or moves the Match along.
 */
export function UnifiedChallengeStage({ actor }: { actor: MatchActor }) {
  const { snapshot, resync, adoptSnapshot } = useLiveSession();
  const [aborting, setAborting] = useState(false);
  const [abortError, setAbortError] = useState<string>();
  const abortCommandId = useRef<string>();
  const abort = useCallback(async () => {
    if (!snapshot?.gameplay || !snapshot.match || aborting) return;
    setAborting(true);
    setAbortError(undefined);
    abortCommandId.current ??= crypto.randomUUID();
    try {
      // A pause, not a cancel (owner, 2026-12-21): the challenge waits on the
      // board with its questions, round and scores, and reopening its circle
      // picks it up exactly there.
      const next = await pauseActiveChallenge({
        sessionId: snapshot.sessionId,
        expectedMatchRevision: snapshot.match.revision,
        commandId: abortCommandId.current,
      });
      abortCommandId.current = undefined;
      adoptSnapshot?.(next);
    } catch (cause) {
      setAbortError(localizeMatchError(cause).message);
      resync?.();
    } finally {
      setAborting(false);
    }
  }, [aborting, adoptSnapshot, resync, snapshot]);
  // A state, not a ref: the frame below must re-render once the slot exists.
  const [stripSlot, setStripSlot] = useState<HTMLElement | null>(null);
  const match = snapshot?.match;
  if (!snapshot || !match) return null;

  const current = match.currentChallenge;
  const position = current
    ? match.unified.board.positions.find(
        (candidate) =>
          candidate.occurrenceIndex === current.occurrenceIndex &&
          candidate.slotKey === current.slotKey,
      )
    : undefined;
  // A phone already carries its challenge and team identity in the mobile shell's
  // own header, and the two-team scoreboard belongs to the screen the whole room
  // is looking at. Repeating it here is what made a controller feel like a small
  // television, so the phone simply skips this header. Nothing else differs: the
  // same stage component, the same gameplay renderer, no second code path.
  const phone = actor === "participant";
  // The artwork is composed for a living-room screen, and a phone already holds
  // its own private controls in a shell of its own; wallpapering a handset would
  // spend bandwidth and attention on something nobody is looking at.
  const modeKey = snapshot.gameplay?.mode.key ?? "";
  const abortInTopRow = ABORT_IN_TOP_ROW_MODES.has(modeKey);
  // A challenge that draws the World's rays across its own stage carries no
  // wallpaper behind it as well.
  const backdropUrl =
    phone || abortInTopRow ? undefined : current?.questionBackdropUrl;
  // These challenges draw the approved context strip themselves, with their
  // own turn chip in it; the score already sits in the Match header above.
  const selfFramed = SELF_FRAMED_MODES.has(modeKey);
  // Rays are drawn on the host's screens only.
  const RayColor =
    actor !== "participant" && abortInTopRow
      ? CurrentChallengeRayColor
      : Fragment;
  const abortButton = (compact: boolean) => (
    <Button
      type="button"
      variant="outline"
      disabled={aborting || !snapshot.gameplay}
      onClick={abort}
      data-testid="challenge-abort"
      className={
        compact
          ? "h-10 rounded-full border-0 bg-[var(--look-surface-3)] px-4 text-small font-bold text-white shadow-none hover:bg-[var(--look-edge)] hover:text-white"
          : "min-h-[46px] rounded-full border-0 bg-[var(--look-surface-3)] px-5 text-body font-bold text-white shadow-none hover:bg-[var(--look-edge)] hover:text-white"
      }
    >
      {aborting ? (
        <RefreshCw className="size-4 animate-spin" aria-hidden />
      ) : (
        <ArrowLeft className="size-4" aria-hidden />
      )}
      {aborting ? "نوقّف التحدي…" : "العودة إلى اللوحة"}
    </Button>
  );

  return (
    <div
      className={
        phone
          ? "relative flex min-h-0 flex-1 flex-col"
          : `stage-center relative flex flex-col gap-[18px]${backdropUrl ? " isolate" : ""}`
      }
      data-testid="unified-challenge"
      data-challenge-surface={phone ? "phone" : "screen"}
    >
      {backdropUrl && <QuestionBackdrop url={backdropUrl} />}
      {!phone && !selfFramed && (
        <ChallengeContextStrip
          {...(current
            ? {
                eyebrow: [
                  occurrenceLabel(current.occurrenceIndex),
                  position?.worldName,
                ]
                  .filter(Boolean)
                  .join(" · "),
              }
            : {})}
          title={position?.challengeName ?? "نرجّع التحدي…"}
          // The mechanic's own progress («السؤال 1 من 3» and its dashes) is
          // portalled in here by the frame it renders below.
          aside={<div ref={setStripSlot} data-testid="challenge-strip-slot" />}
        />
      )}

      {snapshot.gameplay ? (
        <ChallengeStripSlotContext.Provider value={phone ? null : stripSlot}>
          <RayColor>
            <ChallengeAbortSlotContext.Provider
              value={
                actor === "controller" && abortInTopRow ? (
                  <>
                    {abortButton(true)}
                    {abortError && (
                      <p
                        role="alert"
                        className="max-w-[220px] text-small font-bold text-[color:var(--look-on)]"
                      >
                        {abortError}
                      </p>
                    )}
                  </>
                ) : null
              }
            >
              <ChallengeWorldNameContext.Provider value={position?.worldName}>
                <MatchGameplayRenderer actor={actor} />
              </ChallengeWorldNameContext.Provider>
            </ChallengeAbortSlotContext.Provider>
          </RayColor>
        </ChallengeStripSlotContext.Provider>
      ) : (
        <section
          data-testid="challenge-restoring"
          className="flex flex-col items-center gap-3 rounded-[var(--radius)] border border-border bg-card p-10 text-center"
        >
          <RefreshCw
            className="size-6 animate-spin text-disabled-foreground"
            aria-hidden
          />
          <p className="text-small text-muted-foreground">جارٍ استعادة التحدي…</p>
          <button
            type="button"
            onClick={() => resync?.()}
            className="text-small font-black text-primary underline underline-offset-4"
          >
            حاول الآن
          </button>
        </section>
      )}

      {actor === "controller" && !abortInTopRow && (
        <div className="flex flex-col items-end gap-2">
          {abortButton(false)}
          {abortError && (
            <p role="alert" className="text-small font-bold text-[color:var(--look-on)]">
              {abortError}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
