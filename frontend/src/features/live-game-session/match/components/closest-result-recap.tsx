"use client";

import { teamIdentityOf } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { teamName } from "../presentation";
import {
  ChallengeResultCanvas,
  ResultPoints,
  ResultQuiet,
} from "./challenge-result-canvas";
import { usePhoneResult } from "./phone-result";
import { TeamDot } from "./stage/play-field";
import { hueColour } from "../../closest-colour";
import {
  CLOSEST_VOICE_MIMIC_MODE,
  closestUnitFor,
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
  /** The judge could not score a take: nobody's item, and not a tie. */
  noScoreReason?: "voice-unjudged";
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
      className="relative inline-block h-3.5 w-24 rounded-full bg-[var(--look-lavender)] align-middle"
    >
      <i
        className="absolute -top-[4px] box-border block size-[22px] -translate-x-1/2 rounded-full border-[3px] border-white bg-[var(--look-purple)]"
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
        className="inline-block box-border size-9 rounded-full border-[3px] border-white align-middle"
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
  // As during play: grouped, with the item's unit when the server sent it. The
  // unit stays outside the numeral, which is written left to right.
  const year = item.slider?.displayFormat === "calendar-year";
  const unit = year ? undefined : closestUnitFor(value, item.slider);
  return (
    <bdi dir="rtl" data-testid={testId}>
      <span className="akwaan-numeral">
        {formatClosestValue(
          value,
          item.slider && { ...item.slider, unit: undefined },
        )}
      </span>
      {unit && ` ${unit}`}
    </bdi>
  );
}

/**
 * The finished «مين أقرب»: each question's answer first and large, what each
 * team put down under it (the closer one marked), and whose round it was. The
 * judge's words stay with a voice round, because they are its answer.
 */
export function ClosestResultRecap({
  result,
  snapshot,
  sound,
}: {
  result: MatchChallengeResult;
  snapshot: LiveSessionSnapshot;
  sound?: boolean;
}) {
  const phone = Boolean(usePhoneResult());
  const items = Array.isArray(result.details.items)
    ? (result.details.items as unknown as ClosestRecapItem[])
    : [];
  const totals =
    result.details.mechanicTotals &&
    typeof result.details.mechanicTotals === "object"
      ? (result.details.mechanicTotals as Record<string, number>)
      : {};
  const teams = snapshot.teams.filter((team) => team.active !== false);
  return (
    <ChallengeResultCanvas
      result={result}
      snapshot={snapshot}
      testId="closest-challenge-result"
      listTitle="مين كان أقرب؟"
      totals={totals}
      unit="جولات"
      {...(sound === undefined ? {} : { sound })}
      rows={items.map((item) => {
        const n = item.itemIndex;
        const comments = isVoiceMimic(item)
          ? teams.flatMap((team) => {
              const comment = item.voiceComments?.[team.id]?.trim();
              return comment ? [{ team, comment }] : [];
            })
          : [];
        return {
          key: String(n),
          testId: `closest-result-item-${n}`,
          main: item.noScoreReason ? (
            "ما قدرنا نحكم هالمرة"
          ) : isVoiceMimic(item) ? (
            item.winnerTeamId ? (
              <>
                الأقرب <bdi>{teamName(snapshot, item.winnerTeamId)}</bdi>
              </>
            ) : (
              "تعادل"
            )
          ) : isAnchors(item) && item.answerLabel?.trim() ? (
            <bdi data-testid={`closest-recap-label-${n}`}>
              {item.answerLabel.trim()}
            </bdi>
          ) : (
            <span className="flex items-center gap-2.5">
              {renderValue(
                item,
                item.correctValue,
                "اللون الصحيح",
                isColour(item) ? `closest-recap-colour-${n}` : undefined,
              )}
              {isColour(item) && "اللون الصحيح"}
            </span>
          ),
          sub: item.noScoreReason ? undefined : (
            <>
              <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
                {teams.map((team) => (
                  <span
                    key={team.id}
                    className={cn(
                      "flex items-center gap-2",
                      phone ? "text-[17px]" : "text-[20px]",
                      item.winnerTeamId === team.id &&
                        "font-bold text-[color:var(--look-ink)]",
                    )}
                  >
                    <TeamDot slot={teamIdentityOf(team.id, snapshot.teams).slot} />
                    {item.answers[team.id] == null
                      ? phone
                        ? "بدون جواب"
                        : "ما جاوبوا"
                      : renderValue(item, item.answers[team.id], `لون ${team.name}`)}
                  </span>
                ))}
                {item.decidedBy === "first-answer" && (
                  <span
                    data-testid={`closest-recap-first-answer-${n}`}
                    className="text-[17px]"
                  >
                    نفس المسافة، والنقطة للأسرع
                  </span>
                )}
              </span>
              {comments.length > 0 && (
                <span
                  data-testid={`closest-recap-voice-comments-${n}`}
                  className="mt-0.5 flex flex-col"
                >
                  {comments.map(({ team, comment }) => (
                    <span key={team.id} className="flex items-center gap-2">
                      <TeamDot
                        slot={teamIdentityOf(team.id, snapshot.teams).slot}
                        size={11}
                      />
                      <span className="line-clamp-2 min-w-0 text-[17px] leading-6">
                        {comment}
                      </span>
                    </span>
                  ))}
                </span>
              )}
            </>
          ),
          end: item.winnerTeamId ? (
            <ResultPoints
              slot={teamIdentityOf(item.winnerTeamId, snapshot.teams).slot}
              points={1}
            />
          ) : (
            <ResultQuiet>
              {item.noScoreReason ? "ولا نقطة لأحد" : "تعادل"}
            </ResultQuiet>
          ),
        };
      })}
    />
  );
}
