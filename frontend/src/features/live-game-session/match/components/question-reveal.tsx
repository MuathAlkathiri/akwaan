import { getMediaUrl } from "@/lib/api/media-url";
import { BidiText } from "@/components/akwaan/bidi-text";
import { cn } from "@/lib/utils";
import type { RevealMoment } from "../reveal/reveal-moment";
import type { RevealVerdict } from "./use-reveal-cue";

const VERDICT_WORD: Record<RevealVerdict, string> = {
  correct: "صح ✓",
  wrong: "غلط ✗",
  nobody: "ما أحد جاوب",
};

// Gold, red and slate: the stamp is the one place the verdict is colour-coded.
const STAMP_TONE: Record<RevealVerdict, string> = {
  correct: "bg-[var(--look-gold)] text-[color:var(--look-ink)]",
  wrong: "bg-[var(--look-wrong)] text-white",
  nobody: "bg-brand-slate text-white",
};

// Reduced motion is handled in globals.css, where each of these becomes a fade.
const CARD_MOTION: Record<RevealVerdict, string> = {
  correct: "animate-reveal-pop",
  wrong: "animate-reveal-shake",
  nobody: "animate-reveal-fade",
};

const BURST_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

/**
 * The verdict card for one resolved question.
 *
 * It reuses the flat look of the resolution card, with the verdict as a
 * stamp and the correct answer as the largest text after it. It is presentation
 * only: the moment is already authorized server result material.
 */
export function QuestionReveal({
  moment,
  teams,
  size,
}: {
  moment: RevealMoment;
  teams: { id: string; name: string }[];
  size: "stage" | "compact";
}) {
  const stage = size === "stage";
  const team = moment.teamId
    ? teams.find((candidate) => candidate.id === moment.teamId)
    : undefined;
  const showPoints = typeof moment.points === "number" && moment.points > 0;

  return (
    <div
      dir="rtl"
      role="status"
      aria-live="polite"
      data-testid="question-reveal"
      data-verdict={moment.verdict}
      className={cn(
        "relative flex min-w-0 flex-col rounded-[20px] border border-[color:var(--look-line)] bg-[var(--look-cream)] text-[color:var(--look-ink)]",
        CARD_MOTION[moment.verdict],
        stage ? "gap-4 p-6" : "gap-3 p-4",
      )}
    >
      {stage && moment.verdict === "correct" && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
        >
          {BURST_ANGLES.map((angle) => (
            <span
              key={angle}
              className="animate-reveal-burst absolute left-1/2 top-1/2 h-2.5 w-2.5 rounded-full bg-[var(--look-gold)]"
              style={{ "--burst-angle": `${angle}deg` } as React.CSSProperties}
            />
          ))}
        </span>
      )}
      <p
        className={cn(
          "inline-flex items-center self-start rounded-[10px] px-3.5 font-normal [font-family:var(--look-title-font)]",
          STAMP_TONE[moment.verdict],
          stage ? "min-h-12 text-h3" : "min-h-9 text-body",
        )}
      >
        {VERDICT_WORD[moment.verdict]}
      </p>
      {moment.correctAnswer !== "" && (
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="text-small text-brand-slate">الإجابة الصحيحة</p>
          <div className="flex min-w-0 items-center gap-3">
            {moment.correctMedia?.kind === "colour" && (
              <span
                data-testid="question-reveal-swatch"
                aria-hidden="true"
                className="h-8 w-8 shrink-0 rounded-full border border-[color:var(--look-line)]"
                style={{ backgroundColor: moment.correctMedia.value }}
              />
            )}
            {moment.correctMedia?.kind === "image" && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={getMediaUrl(moment.correctMedia.value)}
                alt=""
                className="h-14 w-14 shrink-0 rounded-[10px] border border-[color:var(--look-line)] object-cover"
              />
            )}
            <p
              data-testid="question-reveal-answer"
              className={cn(
                "min-w-0 break-words font-normal [font-family:var(--look-title-font)] [overflow-wrap:anywhere]",
                stage ? "text-h2" : "text-h3",
              )}
            >
              <BidiText>{moment.correctAnswer}</BidiText>
            </p>
          </div>
        </div>
      )}
      {/* A wrong turn also says what was picked or typed, so the room and the
          team see the miss itself, not only the right answer. «إجابتكم» fits
          both a tapped choice and a typed answer. */}
      {moment.verdict === "wrong" && moment.submittedAnswer && (
        <p
          data-testid="question-reveal-submitted"
          className="flex min-w-0 items-center gap-2 self-start rounded-[12px] border border-[color:var(--look-line)] bg-[var(--look-wrong)] px-3 py-1.5 text-body font-bold text-white"
        >
          <span className="shrink-0 text-small">إجابتكم</span>
          <span className="min-w-0 break-words [overflow-wrap:anywhere]">
            <BidiText>{moment.submittedAnswer}</BidiText>
          </span>
          <span aria-hidden="true" className="shrink-0">
            ✗
          </span>
        </p>
      )}
      {team && (
        <p data-testid="question-reveal-team" className="text-lead font-bold">
          <bdi>{team.name}</bdi>
        </p>
      )}
      {showPoints && (
        <p
          data-testid="question-reveal-points"
          dir="ltr"
          className="self-start text-lead font-extrabold"
        >
          +{moment.points}
        </p>
      )}
      {moment.detail && (
        <p className="break-words text-small text-brand-slate">
          {moment.detail}
        </p>
      )}
    </div>
  );
}
