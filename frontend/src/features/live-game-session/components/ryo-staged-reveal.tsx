"use client";

import { BidiText } from "@/components/akwaan/bidi-text";
import { Button } from "@/components/ui/button";
import type { TeamIdentity } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { useLiveSessionClock } from "../hooks/live-session-clock-context";
import { useRevealCue } from "../match/components/use-reveal-cue";
import { ryoDecisionRevealLabel } from "../match/ryo-decision.presentation";

/**
 * When each beat of the reveal lands, from the moment the item resolved.
 *
 * The truth first, then the other team's read, then the point. Timed from the
 * server's resolution instant rather than from mount, so every screen in the
 * room is on the same beat and a re-render or reconnect never replays it. The
 * server holds the reveal (`RYO_REVEAL_HOLD_SECONDS`) for longer than the last
 * beat, so the room gets to sit with the result before play moves on.
 */
export const RYO_REVEAL_BEATS_MS = { read: 1_700, point: 3_400 } as const;

export interface RyoRevealTeam {
  id: string;
  name: string;
  identity: TeamIdentity;
}

export interface RyoStagedRevealProps {
  /** The resolved outcome, exactly as the server projected it. */
  outcome: Record<string, unknown>;
  answering: RyoRevealTeam;
  opposing: RyoRevealTeam;
  /**
   * Every score event this item minted, the deciding team's first. Usually
   * one; two when the answering team was doubted and right anyway.
   */
  scoreEvents: Array<{ teamId: string; delta: number; createdAt: string }>;
  /** When the server moves on by itself; drives the «التالي» countdown. */
  revealEndsAt?: string;
  /** Present only for the host: the server says who may cut the reveal short. */
  onAdvance?: () => void;
  advancing?: boolean;
  /** «التالي» on the last item ends the challenge, so it says so. */
  lastItem: boolean;
  size: "stage" | "compact";
}

/**
 * اقرأ خصمك's reveal, in three beats.
 *
 * 1. The right answer, and whether the answering team found it.
 * 2. The other team's read — «متأكد منهم» or «شاكك فيهم» — turned over.
 * 3. The point, flying to the team it went to.
 *
 * Presentation only. The verdict, the read's verdict and the point are all the
 * server's: nothing here grades anything.
 */
export function RyoStagedReveal({
  outcome,
  answering,
  opposing,
  scoreEvents,
  revealEndsAt,
  onAdvance,
  advancing,
  lastItem,
  size,
}: RyoStagedRevealProps) {
  const nowMs = useLiveSessionClock();
  const stage = size === "stage";
  const scoreEvent = scoreEvents[0];
  const resolvedAtMs = scoreEvent ? Date.parse(scoreEvent.createdAt) : NaN;
  // Without a readable instant the beats would never land; show everything.
  const elapsed = Number.isFinite(resolvedAtMs)
    ? nowMs - resolvedAtMs
    : Number.POSITIVE_INFINITY;
  const showRead = elapsed >= RYO_REVEAL_BEATS_MS.read;
  const showPoint = elapsed >= RYO_REVEAL_BEATS_MS.point;

  const correct = outcome.correct === true;
  const selected =
    typeof outcome.selectedAnswer === "string" && outcome.selectedAnswer.trim()
      ? outcome.selectedAnswer
      : null;
  const correctAnswer = String(outcome.correctAnswer ?? "");
  const decision = String(outcome.decision ?? "");
  const readMatched =
    typeof outcome.readMatchedOutcome === "boolean"
      ? outcome.readMatchedOutcome
      : undefined;
  const itemIndex = Number(outcome.itemIndex ?? 0);
  const verdict = correct ? "correct" : selected ? "wrong" : "nobody";

  // One sound, on the first beat, the way every other mechanic's reveal sounds.
  useRevealCue(
    scoreEvent
      ? {
          key: `read-your-opponent:${itemIndex}:${scoreEvent.createdAt}`,
          resolvedAt: scoreEvent.createdAt,
          verdict,
        }
      : undefined,
  );

  const teamOf = (id: string) =>
    id === answering.id ? answering : id === opposing.id ? opposing : undefined;
  const points = scoreEvents
    .map((event) => ({ team: teamOf(event.teamId), delta: event.delta }))
    .filter(
      (point): point is { team: RyoRevealTeam; delta: number } =>
        point.team !== undefined && point.delta !== 0,
    );
  const endsAtMs = revealEndsAt ? Date.parse(revealEndsAt) : NaN;
  const secondsLeft = Number.isFinite(endsAtMs)
    ? Math.max(0, Math.ceil((endsAtMs - nowMs) / 1000))
    : undefined;

  return (
    <section
      dir="rtl"
      role="status"
      aria-live="polite"
      data-testid="ryo-staged-reveal"
      data-beat={showPoint ? "point" : showRead ? "read" : "answer"}
      className={cn(
        "flex w-full min-w-0 flex-col text-[hsl(var(--brand-navy))]",
        stage ? "gap-5" : "gap-3",
      )}
    >
      {/* Beat 1 — the truth. */}
      <div
        data-testid="ryo-reveal-answer"
        data-verdict={verdict}
        className={cn(
          "relative flex min-w-0 flex-col rounded-[20px] border-[3px] border-[hsl(var(--brand-navy))] bg-brand-paper shadow-[5px_6px_0_hsl(var(--brand-navy))]",
          correct ? "animate-reveal-pop" : "animate-reveal-shake",
          stage ? "gap-3 p-6" : "gap-2 p-4",
        )}
      >
        {stage && correct && (
          <span aria-hidden="true" className="pointer-events-none absolute inset-0">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
              <span
                key={angle}
                className="animate-reveal-burst absolute left-1/2 top-1/2 h-2.5 w-2.5 rounded-full bg-brand-gold"
                style={{ "--burst-angle": `${angle}deg` } as React.CSSProperties}
              />
            ))}
          </span>
        )}
        <p className="text-small font-bold text-brand-slate">الإجابة الصحيحة</p>
        <p
          className={cn(
            "flex min-w-0 items-center gap-3 break-words font-display font-extrabold [overflow-wrap:anywhere]",
            stage ? "text-h2" : "text-h3",
          )}
        >
          <span className="min-w-0">
            <BidiText>{correctAnswer}</BidiText>
          </span>
          <span aria-hidden="true" className="shrink-0">
            ✅
          </span>
        </p>
        <p
          data-testid="ryo-reveal-answering"
          className={cn(
            "flex min-w-0 flex-wrap items-center gap-2 self-start rounded-[12px] border-2 border-brand-navy px-3 py-1.5 font-bold",
            correct ? "bg-brand-gold" : "bg-brand-coral",
            stage ? "text-lead" : "text-body",
          )}
        >
          <bdi className="shrink-0">{answering.name}</bdi>
          <span className="min-w-0 break-words [overflow-wrap:anywhere]">
            {selected ? (
              <>
                {"جاوبوا «"}
                <BidiText>{selected}</BidiText>
                {"»"}
              </>
            ) : (
              "ما جاوبوا"
            )}
          </span>
          <span aria-hidden="true" className="shrink-0">
            {correct ? "✓" : "✗"}
          </span>
        </p>
      </div>

      {/* Beat 2 — the other team's read, turned over. */}
      {showRead ? (
        <div
          data-testid="ryo-reveal-read"
          className={cn(
            "ryo-flip-in flex min-w-0 flex-col rounded-[20px] border-[3px] border-[hsl(var(--brand-navy))] bg-card shadow-[5px_6px_0_hsl(var(--brand-navy))]",
            stage ? "gap-2 p-5" : "gap-1.5 p-4",
          )}
        >
          <p className="text-small font-bold text-brand-slate">
            قراءة <bdi>{opposing.name}</bdi>
          </p>
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
            <p
              className={cn(
                "font-display font-extrabold",
                stage ? "text-h2" : "text-h3",
              )}
            >
              «{ryoDecisionRevealLabel(decision)}»
            </p>
            {readMatched !== undefined && (
              <p
                data-testid="ryo-reveal-read-verdict"
                className={cn(
                  "-rotate-3 rounded-[10px] border-[3px] border-brand-navy px-3 py-1 font-display font-extrabold",
                  readMatched
                    ? "bg-sem-success text-sem-reveal-foreground"
                    : "bg-sem-error text-sem-reveal-foreground",
                  stage ? "text-h3" : "text-body",
                )}
              >
                {readMatched ? "قراءة صحيحة" : "قراءة خاطئة"}
              </p>
            )}
          </div>
        </div>
      ) : (
        <ReadPending
          teamName={opposing.name}
          stage={stage}
        />
      )}

      {/* Beat 3 — where the points went: one chip per team that moved. */}
      {showPoint && (
        <div
          data-testid="ryo-reveal-points"
          className="flex min-w-0 flex-wrap items-center justify-center gap-3"
        >
          {points.length ? (
            points.map(({ team, delta }, index) => (
              <div
                key={`${team.id}:${index}`}
                data-testid="ryo-reveal-point"
                data-team={team.id}
                className={cn(
                  "ryo-point-land flex min-w-0 items-center gap-3 rounded-[16px] px-5 py-3 font-display font-extrabold",
                  team.identity.solid,
                  stage ? "text-h3" : "text-body",
                )}
                style={{ animationDelay: `${index * 450}ms` }}
              >
                <span
                  dir="ltr"
                  aria-hidden="true"
                  className={cn(
                    "ryo-point-fly inline-flex items-center justify-center rounded-full border-[3px] border-brand-navy bg-brand-gold text-brand-navy",
                    stage ? "h-14 w-14 text-h3" : "h-10 w-10 text-body",
                  )}
                  style={{ animationDelay: `${index * 450}ms` }}
                >
                  {delta > 0 ? `+${delta}` : `−${Math.abs(delta)}`}
                </span>
                <span>
                  {delta > 0 ? "نقطة لـ" : "تنخصم نقطة من"}{" "}
                  <bdi>{team.name}</bdi>
                </span>
              </div>
            ))
          ) : (
            <div
              data-testid="ryo-reveal-point"
              className="ryo-point-land rounded-[16px] bg-brand-slate px-5 py-3 font-display font-extrabold text-white"
            >
              ما أحد أخذ نقطة
            </div>
          )}
        </div>
      )}

      {onAdvance ? (
        <Button
          type="button"
          size={stage ? "lg" : "default"}
          variant="outline"
          data-testid="ryo-reveal-next"
          disabled={advancing}
          onClick={onAdvance}
          className="self-center border-2"
        >
          {lastItem ? "النتيجة" : "السؤال التالي"}
          {secondsLeft !== undefined && (
            <span className="ms-2 akwaan-numeral text-muted-foreground">
              ({secondsLeft})
            </span>
          )}
        </Button>
      ) : (
        secondsLeft !== undefined && (
          <p className="self-center text-small font-bold text-muted-foreground">
            {lastItem ? "النتيجة" : "السؤال التالي"} بعد{" "}
            <span className="akwaan-numeral">{secondsLeft}</span> ث
          </p>
        )
      )}
    </section>
  );
}

/** The face-down card the read turns over from. */
function ReadPending({ teamName, stage }: { teamName: string; stage: boolean }) {
  return (
    <div
      data-testid="ryo-reveal-read-pending"
      aria-hidden="true"
      className={cn(
        "flex min-w-0 items-center gap-2 rounded-[20px] border-[3px] border-dashed border-[hsl(var(--brand-navy))] bg-muted font-bold text-muted-foreground",
        stage ? "p-5 text-lead" : "p-4 text-body",
      )}
    >
      <span>
        وش قرأ <bdi>{teamName}</bdi>؟
      </span>
      <span className="akwaan-dot">…</span>
    </div>
  );
}
