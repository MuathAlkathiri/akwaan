"use client";

import { useCallback, useRef, useState } from "react";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { usePlayableWorlds } from "@/features/worlds/hooks/use-player-catalog";
import { ChallengeRayColorContext } from "../../components/ryo-tv-screen";
import { worldRayColor } from "../lobby-world-rays";
import { getMediaUrl } from "@/lib/api/media-url";
import { teamIdentityOf } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import {
  continueFromChallengeResult,
  occurrenceLabel,
} from "@/features/match-setup";
import { useLiveSession } from "../../hooks/live-session-context";
import { localizeMatchError } from "../errors/match-errors";
import { teamName } from "../presentation";
import { pickerTvLine, readPicker } from "../next-pick";
import { PlayerAvatar } from "./stage/player-badge";
import {
  ChallengeResultActionContext,
  type ChallengeResultContinueAction,
} from "./challenge-result-banner";
import { RyoResultRecap } from "./ryo-result-recap";
import { ClosestResultRecap } from "./closest-result-recap";
import { Top5ResultReveal } from "./top5-result-reveal";
import { OneClueResultRecap } from "./one-clue-result-recap";
import { ComboResultRecap } from "./combo-result-recap";
import { MarhalaResultRecap } from "./marhala-result-recap";
import { OddPieceResultRecap } from "./odd-piece-result-recap";
import { LaqathaResultRecap } from "./laqatha-result-recap";
import { EkshifniResultRecap } from "./ekshifni-result-recap";
import { LaTahriqhaResultRecap } from "./la-tahriqha-result-recap";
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
/**
 * Mechanics whose recap renders `ChallengeWinnerBanner` directly on the canvas,
 * and the host's continue button with it.
 */
const BANNER_RECAP_KEYS = new Set([
  "marhala",
  "read-your-opponent",
  "combo",
  "laqatha",
  "closest",
  "bomb",
  "odd-piece",
  "ekshifni",
  "la-tahriqha",
  "first-note",
  "moving-xo",
  "qassa-athar",
  "top-5",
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
  const [failedBannerUrl, setFailedBannerUrl] = useState<string>();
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

  const rawWorldImageUrl = worlds.data?.find(
    (world) => world.id === result.worldId,
  )?.banner?.url;
  const worldImageUrl = rawWorldImageUrl
    ? getMediaUrl(rawWorldImageUrl)
    : undefined;
  // The last position of the Match: continuing ends it rather than returning.
  const isFinalPosition =
    match.unified.board.completedPositionCount >=
    match.unified.board.totalPositionCount;
  // «اقرأ خصمك» draws its own full result canvas: no navy header above it,
  // and its way on is named for where the room goes next.
  const ownCanvas =
    result.challengeKey === "read-your-opponent" ||
    result.challengeKey === "marhala" ||
    result.challengeKey === "combo" ||
    result.challengeKey === "laqatha" ||
    result.challengeKey === "qassa-athar" ||
    result.challengeKey === "odd-piece" ||
    result.challengeKey === "first-note" ||
    result.challengeKey === "moving-xo" ||
    result.challengeKey === "la-tahriqha" ||
    result.challengeKey === "top-5";
  const continueLabel = isFinalPosition
    ? "إنهاء المباراة"
    : ownCanvas
      ? "التحدي الجاي"
      : "العودة للوحة";
  const resultWorld = worlds.data?.find((world) => world.id === result.worldId);
  const usesCanvasLayout = BANNER_RECAP_KEYS.has(result.challengeKey);
  const bannerOwnsContinue = usesCanvasLayout;
  const continueAction: ChallengeResultContinueAction | null = previewOnly
    ? { label: continueLabel, inert: true }
    : actor === "controller"
      ? {
          label: continueLabel,
          disabled: pending,
          onClick: () => void advance(),
        }
      : null;

  // Who picks next from their phone, under the result on the room's screen.
  const picker = readPicker(match);
  const pickerPerson = picker
    ? snapshot.participants.find((person) => person.id === picker.participantId)
    : undefined;
  const pickerLine =
    picker && !isFinalPosition && actor !== "participant"
      ? pickerTvLine({
          isCaptain: picker.isCaptain,
          teamName: teamName(snapshot, picker.teamId),
          ...(pickerPerson ? { personName: pickerPerson.displayName } : {}),
        })
      : undefined;
  // «أفضل 5» names the picker under its own way on.
  const pickerBadge =
    pickerLine && picker && result.challengeKey !== "top-5" ? (
    <p
      data-testid="challenge-result-picker"
      className="mx-auto inline-flex min-h-[52px] items-center gap-3 self-center rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-white py-1 pe-6 ps-1.5 font-play text-[24px] font-bold text-[hsl(var(--brand-navy))] shadow-[4px_5px_0_hsl(var(--brand-navy))]"
    >
      <PlayerAvatar
        avatarKey={pickerPerson?.avatarKey}
        slot={teamIdentityOf(picker.teamId, snapshot.teams).slot}
        size={44}
      />
      {pickerLine}
    </p>
  ) : null;

  const eyebrow = [occurrenceLabel(result.occurrenceIndex), result.worldName]
    .filter(Boolean)
    .join(" · ");
  const headerBadge =
    result.challengeKey === "top-5" && previewOnly
      ? "اكتمل الكشف"
      : "اكتمل التحدي";

  return (
    <div
      className={cn(
        "stage-center mx-auto flex w-full flex-col gap-4",
        // Ten cards in two columns: the whole width of the room's screen, so
        // each card is one line and the stage does not have to shrink to fit.
        result.challengeKey === "top-5" ? "max-w-none" : "max-w-6xl",
      )}
      data-testid="unified-challenge-result"
    >
      {!ownCanvas && (
      <header
        data-testid="challenge-result-header"
        className="relative isolate flex flex-wrap items-center justify-between gap-x-6 gap-y-2 overflow-hidden rounded-[20px] border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-navy))] px-6 py-3.5 text-white"
      >
        {worldImageUrl && failedBannerUrl !== worldImageUrl && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={worldImageUrl}
              alt=""
              aria-hidden
              onError={() => setFailedBannerUrl(worldImageUrl)}
              className="pointer-events-none absolute inset-y-0 start-0 h-full w-1/2 object-cover opacity-60"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-gradient-to-l from-[hsl(var(--brand-navy)/0.45)] via-[hsl(var(--brand-navy)/0.92)] to-[hsl(var(--brand-navy))]"
            />
          </>
        )}
        <div className="relative z-10 flex min-w-0 flex-col gap-0.5">
          {eyebrow && (
            <p className="truncate text-body font-semibold text-[hsl(var(--brand-gold))]">
              {eyebrow}
            </p>
          )}
          <h1 className="truncate font-display text-h2 font-extrabold">
            {result.challengeName ?? "نتيجة التحدي"}
          </h1>
        </div>
        <p className="relative z-10 inline-flex min-h-9 shrink-0 items-center rounded-full border-2 border-[hsl(var(--brand-navy))] bg-white px-4 text-small font-extrabold text-[hsl(var(--brand-navy))]">
          {headerBadge}
        </p>
      </header>
      )}

      <ChallengeResultActionContext.Provider
        value={bannerOwnsContinue ? continueAction : null}
      >
        {usesCanvasLayout ? (
          <div className="flex min-h-0 flex-1 flex-col">
            <ChallengeRayColorContext.Provider
              value={worldRayColor(resultWorld?.slug)}
            >
              <ChallengeResultBody result={result} previewOnly={previewOnly} />
            </ChallengeRayColorContext.Provider>
          </div>
        ) : (
          <section className="surface-card p-4 sm:p-5">
            <ChallengeResultBody result={result} previewOnly={previewOnly} />
          </section>
        )}
      </ChallengeResultActionContext.Provider>

      {pickerBadge}

      {error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription className="font-bold">{error}</AlertDescription>
        </Alert>
      )}

      {!bannerOwnsContinue &&
        (continueAction ? (
          <div className="flex justify-center">
            <Button
              type="button"
              size="lg"
              disabled={continueAction.disabled}
              onClick={
                continueAction.inert ? undefined : continueAction.onClick
              }
              data-testid={
                continueAction.inert
                  ? "challenge-result-continue-preview"
                  : "challenge-result-continue"
              }
              className="h-auto min-h-[3.5rem] min-w-60 rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-navy))] px-8 font-display text-h3 font-extrabold text-white shadow-[5px_6px_0_hsl(var(--brand-navy))] hover:-translate-y-0.5 hover:bg-[hsl(var(--brand-navy))]"
            >
              <ArrowLeft className="size-4" aria-hidden />
              {continueAction.label}
            </Button>
          </div>
        ) : pickerBadge ? null : (
          <p className="text-center text-small font-bold text-muted-foreground">
            بانتظار المضيف للمتابعة…
          </p>
        ))}

      {bannerOwnsContinue && !continueAction && !pickerBadge && (
        <p className="text-center text-small font-bold text-muted-foreground">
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
function ChallengeResultBody({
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
      return <BombResultRecap result={result} snapshot={snapshot} />;
    case "rakkibha":
      return <RakkibhaResultRecap result={result} snapshot={snapshot} />;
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
    case "top-5":
      return (
        <Top5ResultReveal
          result={result}
          snapshot={snapshot}
          {...(previewOnly ? { stepMs: 0, sound: false } : {})}
        />
      );
    case "read-your-opponent":
      return (
        <RyoResultRecap
          result={result}
          snapshot={snapshot}
          sound={!previewOnly}
        />
      );
    case "closest":
      return <ClosestResultRecap result={result} snapshot={snapshot} />;
    case "one-clue":
      return <OneClueResultRecap result={result} snapshot={snapshot} />;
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
      return <EkshifniResultRecap result={result} snapshot={snapshot} />;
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
        <div
          className="space-y-2 text-center"
          data-testid="generic-challenge-result"
        >
          <p className="text-h3 font-black text-foreground">
            {result.winnerTeamId
              ? `فوز ${teamName(snapshot, result.winnerTeamId)}`
              : "انتهى التحدي دون فائز"}
          </p>
          {result.matchPoints
            .filter((entry) => entry.points !== 0)
            .map((entry) => {
              const identity = teamIdentityOf(entry.teamId, snapshot.teams);
              return (
                /* A point is gold, whoever won it, and the team is a dot
                   beside it. Painting the whole chip in the team's colour
                   collided with the one meaning red already carries here —
                   wrong — so a red team winning a point read as a mistake.
                   Red and green say right and wrong; gold says a point moved;
                   a team's colour identifies, and never fills a surface. */
                <p
                  key={entry.teamId}
                  data-testid={`challenge-result-points-${entry.teamId}`}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border-2 border-brand-navy px-3 py-1 text-small font-black text-brand-navy",
                    entry.points > 0 ? "bg-brand-gold" : "bg-muted",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "size-2.5 rounded-full border border-brand-navy",
                      identity.dot,
                    )}
                  />
                  {teamName(snapshot, entry.teamId)}
                  <span className="akwaan-numeral">
                    {entry.points > 0 ? `+${entry.points}` : entry.points}
                  </span>{" "}
                  نقطة للمباراة
                </p>
              );
            })}
        </div>
      );
  }
}
