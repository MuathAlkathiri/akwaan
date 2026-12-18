"use client";

import {
  ChallengeWinnerBanner,
  ResultRoundCard,
} from "./challenge-result-banner";
import { hueColour } from "../../closest-colour";
import {
  CLOSEST_VOICE_MIMIC_MODE,
  formatClosestValue,
  type ClosestSlider,
} from "../../closest-value";
import type { LiveSessionSnapshot } from "../../model";
import type { MatchChallengeResult } from "../types";

interface ClosestRecapItem {
  itemIndex: number;
  correctValue: number;
  /** Present for «تذكّر اللون» (hues) and «تقليد الصوت» (0–100% scores). */
  sliderMode?: "colour-hue" | "voice-mimic";
  /**
   * The item's public slider (unit, range, anchors), when the server sends it:
   * values are then written exactly as they were during play.
   */
  slider?: ClosestSlider;
  /** `between-anchors` only, when authored: the answer in words. */
  answerLabel?: string;
  answers: Record<string, number | null>;
  distances: Record<string, number | null>;
  winnerTeamId: string | null;
  tie: boolean;
  decidedBy?: "first-answer";
  voiceComments?: Record<string, string | null>;
  voiceClips?: Record<string, string | null>;
  voiceJudgeSources?: Record<string, "ai" | "dsp-fallback" | null>;
}

function isColour(item: ClosestRecapItem) {
  return item.sliderMode === "colour-hue";
}

function isVoiceMimic(item: ClosestRecapItem) {
  return item.sliderMode === CLOSEST_VOICE_MIMIC_MODE;
}

function isAnchors(item: ClosestRecapItem) {
  return item.slider?.mode === "between-anchors";
}

/** A place between two anchors: a small track with the dot where it sat. */
function AnchorPlace({
  slider,
  value,
  testId,
}: {
  slider: ClosestSlider;
  value: number;
  testId?: string;
}) {
  const span = slider.max - slider.min;
  const at =
    span > 0 ? Math.max(0, Math.min(1, (value - slider.min) / span)) : 0.5;
  const percent = Math.round(at * 100);
  return (
    <span
      role="img"
      data-testid={testId}
      aria-label={
        slider.leftAnchor && slider.rightAnchor
          ? `${percent}% من ${slider.leftAnchor} إلى ${slider.rightAnchor}`
          : `${percent}%`
      }
      dir="ltr"
      className="relative inline-block h-3.5 w-24 rounded-full border-2 border-brand-navy bg-white align-middle"
    >
      <i
        className="absolute -top-[5px] block size-5 -translate-x-1/2 rounded-full border-2 border-brand-navy bg-[hsl(var(--brand-gold))]"
        style={{ left: `${percent}%` }}
      />
    </span>
  );
}

/**
 * «تذكّر اللون» answers are hues (drawn as colours, never numbers);
 * «تقليد الصوت» answers are 0–100% similarity scores.
 */
function renderValue(
  item: ClosestRecapItem,
  value: number | null | undefined,
  label: string,
  testId?: string,
) {
  if (value === null || value === undefined) return "—";
  if (isColour(item)) {
    return (
      <span
        role="img"
        aria-label={label}
        data-testid={testId}
        className="inline-block size-7 rounded-full border-2 border-brand-navy align-middle"
        style={{ background: hueColour(value) }}
      />
    );
  }
  if (isVoiceMimic(item)) {
    return (
      <span className="akwaan-numeral" data-testid={testId}>
        {formatClosestValue(value, {
          mode: CLOSEST_VOICE_MIMIC_MODE,
          min: 0,
          max: 100,
        })}
      </span>
    );
  }
  if (isAnchors(item) && item.slider) {
    return <AnchorPlace slider={item.slider} value={value} testId={testId} />;
  }
  // As during play: grouped, with the item's unit when the server sent it.
  return (
    <span className="akwaan-numeral" data-testid={testId}>
      {formatClosestValue(value, item.slider)}
    </span>
  );
}

export function ClosestResultRecap({
  result,
  snapshot,
}: {
  result: MatchChallengeResult;
  snapshot: LiveSessionSnapshot;
}) {
  const items = Array.isArray(result.details.items)
    ? (result.details.items as unknown as ClosestRecapItem[])
    : [];
  const totals =
    result.details.mechanicTotals &&
    typeof result.details.mechanicTotals === "object"
      ? (result.details.mechanicTotals as Record<string, number>)
      : {};
  const teams = snapshot.teams.filter((team) => team.active);
  return (
    <div className="space-y-5" data-testid="closest-challenge-result">
      <ol className="grid list-none gap-5 sm:grid-cols-3">
        {items.map((item) => {
          const voiceComments = isVoiceMimic(item)
            ? teams
                .map((team) => ({
                  teamId: team.id,
                  teamName: team.name,
                  comment: item.voiceComments?.[team.id],
                }))
                .filter(
                  (entry): entry is {
                    teamId: string;
                    teamName: string;
                    comment: string;
                  } =>
                    typeof entry.comment === "string" &&
                    entry.comment.trim().length > 0,
                )
            : [];
          return (
            <ResultRoundCard
              key={item.itemIndex}
              round={item.itemIndex + 1}
              snapshot={snapshot}
              facts={[
                ...teams.map((team) => ({
                  label: isVoiceMimic(item)
                    ? `تقليد ${team.name}`
                    : `تقدير ${team.name}`,
                  value: renderValue(
                    item,
                    item.answers[team.id],
                    `لون ${team.name}`,
                  ),
                })),
                {
                  label: isColour(item)
                    ? "اللون الصحيح"
                    : isVoiceMimic(item)
                      ? "التطابق الكامل"
                      : isAnchors(item)
                        ? "المكان الصحيح"
                        : "الرقم الصحيح",
                  value: isAnchors(item) && item.answerLabel?.trim() ? (
                    <bdi data-testid={`closest-recap-label-${item.itemIndex}`}>
                      {item.answerLabel.trim()}
                    </bdi>
                  ) : renderValue(
                    item,
                    item.correctValue,
                    "اللون الصحيح",
                    isColour(item)
                      ? `closest-recap-colour-${item.itemIndex}`
                      : isVoiceMimic(item)
                        ? `closest-recap-voice-target-${item.itemIndex}`
                        : undefined,
                  ),
                },
              ]}
              // Closest to the number takes the round; an equal distance goes to the
              // team that answered first, so only an unanswered round is a tie.
              points={
                item.winnerTeamId
                  ? [{ teamId: item.winnerTeamId, points: 1 }]
                  : []
              }
            >
              {voiceComments.length > 0 && (
                <div
                  data-testid={`closest-recap-voice-comments-${item.itemIndex}`}
                  className="space-y-1.5"
                >
                  {voiceComments.map((entry) => (
                    <p
                      key={entry.teamId}
                      className="rounded-[12px] border-2 border-dashed border-brand-dash bg-white px-3 py-1.5 text-center text-small font-bold text-brand-plum"
                    >
                      <span className="font-extrabold text-[hsl(var(--brand-navy))]">
                        {entry.teamName}:
                      </span>{" "}
                      {entry.comment}
                    </p>
                  ))}
                </div>
              )}
              {item.decidedBy === "first-answer" && (
                <p
                  data-testid={`closest-recap-first-answer-${item.itemIndex}`}
                  className="rounded-full border-2 border-dashed border-brand-dash bg-white px-3 py-1.5 text-center text-body font-bold text-brand-plum"
                >
                  نفس المسافة، والنقطة للأسرع
                </p>
              )}
              {item.tie && (
                <p className="rounded-full border-2 border-dashed border-brand-dash bg-white px-3 py-1.5 text-center text-body font-bold text-brand-plum">
                  تعادل في هالجولة
                </p>
              )}
            </ResultRoundCard>
          );
        })}
      </ol>
      <ChallengeWinnerBanner
        result={result}
        snapshot={snapshot}
        totals={Object.fromEntries(
          teams.map((team) => [team.id, totals[team.id] ?? 0]),
        )}
      />
    </div>
  );
}
