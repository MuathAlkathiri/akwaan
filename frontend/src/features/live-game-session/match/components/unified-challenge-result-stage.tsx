"use client";

import { useCallback, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { usePlayableWorlds } from "@/features/worlds/hooks/use-player-catalog";
import { ChallengeRayColorContext } from "../../components/ryo-tv-screen";
import { worldRayColor } from "../lobby-world-rays";
import { cn } from "@/lib/utils";
import { continueFromChallengeResult } from "@/features/match-setup";
import { useLiveSession } from "../../hooks/live-session-context";
import { localizeMatchError } from "../errors/match-errors";
import { readPicker } from "../next-pick";
import { ChallengeResultCanvas } from "./challenge-result-canvas";
import { NextPickerHighlight } from "./next-picker-highlight";
import {
  ChallengeResultActionContext,
  type ChallengeResultContinueAction,
} from "./challenge-result-action";
import { ChallengeWorldNameContext } from "./stage/stage-context";
import { RyoResultRecap } from "./ryo-result-recap";
import { ClosestResultRecap } from "./closest-result-recap";
import { Top5TrapsResult, parseTop5TrapsDetails } from "./top5-traps-result";
import { Top5ResultReveal } from "./top5-result-reveal";
import { OneClueResultRecap } from "./one-clue-result-recap";
import { ComboResultRecap } from "./combo-result-recap";
import { MarhalaResultRecap } from "./marhala-result-recap";
import { OddPieceResultRecap } from "./odd-piece-result-recap";
import { LaqathaResultRecap } from "./laqatha-result-recap";
import { EkshifniResultRecap } from "./ekshifni-result-recap";
import { LaTahriqhaResultRecap } from "./la-tahriqha-result-recap";
import { EraserResultRecap } from "./eraser-result-recap";
import { TravelCallResultRecap } from "./travel-call-result-recap";
import { FirstNoteResultRecap } from "./first-note-result-recap";
import { BombResultRecap } from "./bomb-result-recap";
import { RakkibhaResultRecap } from "./rakkibha-result-recap";
import { MovingXoResultRecap } from "./moving-xo-result-recap";
import { QassaAtharResultRecap } from "./qassa-athar-result-recap";
import type { MatchActor, MatchChallengeResult } from "../types";

/**
 * The challenge result, as an authoritative Match stage.
 *
 * It is not a frontend interlude on top of a Match that has already gone back to
 * its board: the server is standing here too, the record is persisted, and a
 * refresh mid-reveal restores exactly this screen. Nothing on it is computed —
 * the winner, the points, and the reveal order were all decided server side.
 *
 * The host's continue button is the only thing that moves the Match on, and it
 * awards nothing, so pressing it twice is safe.
 */
/** Results with a canvas of their own, drawn at this width. */
const DRAWN_AT_READING_WIDTH: ReadonlySet<string> = new Set([
  "odd-piece",
]);

export function UnifiedChallengeResultStage({
  actor,
  previewOnly = false,
}: {
  actor: MatchActor;
  /** Decorative explainer preview: shows the approved continue pill as an inert element. */
  previewOnly?: boolean;
}) {
  const { snapshot, resync } = useLiveSession();
  // Host surfaces only; see UnifiedBoard.
  const worlds = usePlayableWorlds(actor !== "participant");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  // Fixed per press, so a retry is a replay to the server rather than a second
  // command.
  const commandId = useRef<string>();

  const match = snapshot?.match;
  const result = match?.challengeResult;

  const advance = useCallback(async () => {
    if (!snapshot || !match || pending) return;
    setPending(true);
    setError(undefined);
    commandId.current ??= crypto.randomUUID();
    try {
      await continueFromChallengeResult({
        sessionId: snapshot.sessionId,
        expectedMatchRevision: match.revision,
        commandId: commandId.current,
      });
      commandId.current = undefined;
      resync?.();
    } catch (cause) {
      setError(localizeMatchError(cause).message);
    } finally {
      setPending(false);
    }
  }, [match, pending, resync, snapshot]);

  if (!snapshot || !match) return null;
  if (!result) {
    // The stage says there is a result and the projection does not carry one.
    // Showing the board instead would be showing something the server did not mean.
    return (
      <Alert
        role="alert"
        dir="rtl"
        data-testid="challenge-result-missing"
        className="mx-auto max-w-xl text-center"
      >
        <AlertTitle className="text-body font-black">
          تعذّر عرض نتيجة التحدي
        </AlertTitle>
        <AlertDescription className="space-y-3">
          <p className="text-small">انتهى التحدي، لكن تفاصيل نتيجته لم تصل بعد.</p>
          <Button
            type="button"
            onClick={() => resync?.()}
            className="font-black"
          >
            <RefreshCw className="size-4" aria-hidden />
            تحديث النتيجة
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  // The last position of the Match: continuing ends it rather than returning.
  // The server finishes the Match with its last result, including when the
  // open positions left have no questions, so its status is the first word.
  const isFinalPosition =
    match.status === "completed" ||
    match.unified.board.completedPositionCount >=
      match.unified.board.totalPositionCount;
  const continueLabel = isFinalPosition ? "إنهاء المباراة" : "التحدي الجاي";
  const resultWorld = worlds.data?.find((world) => world.id === result.worldId);
  const continueAction: ChallengeResultContinueAction | null = previewOnly
    ? { label: continueLabel, inert: true }
    : actor === "controller"
      ? {
          label: continueLabel,
          disabled: pending,
          onClick: () => void advance(),
        }
      : null;

  // Who picks next from their phone, in the room's highlight strip. «أفضل 5» by
  // its earlier rules says it itself, once its cards are all turned.
  const namesPicker =
    actor !== "participant" &&
    (result.challengeKey !== "top-5" ||
      parseTop5TrapsDetails(result.details) !== undefined);
  const waitingOnHost =
    !continueAction && (isFinalPosition || !readPicker(match));

  return (
    <div
      className={cn(
        "stage-center mx-auto flex w-full flex-col gap-4",
        // The recap beside the podiums, or ten cards in two columns, takes the
        // whole width of the room's screen. The drawn results keep theirs.
        DRAWN_AT_READING_WIDTH.has(result.challengeKey)
          ? "max-w-6xl"
          : "max-w-none",
      )}
      data-testid="unified-challenge-result"
    >
      {namesPicker && <NextPickerHighlight snapshot={snapshot} />}
      <ChallengeResultActionContext.Provider value={continueAction}>
        <div className="flex min-h-0 flex-1 flex-col">
          <ChallengeRayColorContext.Provider
            value={worldRayColor(resultWorld?.slug)}
          >
            <ChallengeWorldNameContext.Provider value={resultWorld?.name}>
              <ChallengeResultBody result={result} previewOnly={previewOnly} />
            </ChallengeWorldNameContext.Provider>
          </ChallengeRayColorContext.Provider>
        </div>
      </ChallengeResultActionContext.Provider>

      {error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription className="font-bold">{error}</AlertDescription>
        </Alert>
      )}

      {waitingOnHost && (
        <p className="text-center text-small font-bold text-[color:var(--look-on-soft)]">
          بانتظار المضيف للمتابعة…
        </p>
      )}
    </div>
  );
}

/**
 * The mechanic's own result view, chosen by the key the server recorded.
 *
 * Same rule as the gameplay renderer: the runtime identity picks the screen, and
 * a mechanic this build has no result view for says so rather than rendering an
 * empty box.
 */
export function ChallengeResultBody({
  result,
  previewOnly,
}: {
  result: MatchChallengeResult;
  previewOnly?: boolean;
}) {
  const { snapshot } = useLiveSession();
  if (!snapshot) return null;
  switch (result.challengeKey) {
    case "bomb":
      return (
        <BombResultRecap
          result={result}
          snapshot={snapshot}
          sound={!previewOnly}
        />
      );
    case "rakkibha":
      return (
        <RakkibhaResultRecap
          result={result}
          snapshot={snapshot}
          sound={!previewOnly}
        />
      );
    case "moving-xo":
      return (
        <MovingXoResultRecap
          result={result}
          snapshot={snapshot}
          sound={!previewOnly}
        />
      );
    case "qassa-athar":
      return (
        <QassaAtharResultRecap
          result={result}
          snapshot={snapshot}
          sound={!previewOnly}
        />
      );
    case "top-5": {
      const traps = parseTop5TrapsDetails(result.details);
      return traps ? (
        <Top5TrapsResult
          result={result}
          details={traps}
          snapshot={snapshot}
          sound={!previewOnly}
        />
      ) : (
        <Top5ResultReveal
          result={result}
          snapshot={snapshot}
          {...(previewOnly ? { stepMs: 0, sound: false } : {})}
        />
      );
    }
    case "read-your-opponent":
      return (
        <RyoResultRecap
          result={result}
          snapshot={snapshot}
          sound={!previewOnly}
        />
      );
    case "closest":
      return (
        <ClosestResultRecap
          result={result}
          snapshot={snapshot}
          sound={!previewOnly}
        />
      );
    case "one-clue":
      return (
        <OneClueResultRecap
          result={result}
          snapshot={snapshot}
          sound={!previewOnly}
        />
      );
    case "combo":
      return (
        <ComboResultRecap
          result={result}
          snapshot={snapshot}
          sound={!previewOnly}
        />
      );
    case "marhala":
      return (
        <MarhalaResultRecap
          result={result}
          snapshot={snapshot}
          sound={!previewOnly}
        />
      );
    case "odd-piece":
      return (
        <OddPieceResultRecap
          result={result}
          snapshot={snapshot}
          sound={!previewOnly}
        />
      );
    case "laqatha":
      return (
        <LaqathaResultRecap
          result={result}
          snapshot={snapshot}
          sound={!previewOnly}
        />
      );
    case "ekshifni":
      return (
        <EkshifniResultRecap
          result={result}
          snapshot={snapshot}
          sound={!previewOnly}
        />
      );
    case "eraser":
      return (
        <EraserResultRecap
          result={result}
          snapshot={snapshot}
          sound={!previewOnly}
        />
      );
    case "travel-call":
      return (
        <TravelCallResultRecap
          result={result}
          snapshot={snapshot}
          sound={!previewOnly}
        />
      );
    case "la-tahriqha":
      return (
        <LaTahriqhaResultRecap
          result={result}
          snapshot={snapshot}
          sound={!previewOnly}
        />
      );
    case "first-note":
      return (
        <FirstNoteResultRecap
          result={result}
          snapshot={snapshot}
          sound={!previewOnly}
        />
      );
    default:
      return (
        <ChallengeResultCanvas
          result={result}
          snapshot={snapshot}
          testId="generic-challenge-result"
          listTitle=""
          rows={[]}
          sound={!previewOnly}
        />
      );
  }
}
