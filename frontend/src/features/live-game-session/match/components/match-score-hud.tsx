"use client";

import { useEffect, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { teamIdentityOf } from "@/lib/team-identity";
import { MATCH_DOUBLE_VISIBLE } from "../double-visibility";
import { useLaptopBoard } from "./use-laptop-board";

export interface HudTeam {
  id: string;
  name: string;
  score: number;
}

export type DoubleStatus = "available" | "armed" | "consumed";

/**
 * The compact Match HUD: both teams grouped around `VS` in the middle of the header.
 *
 * It is the *only* scoreboard on the Match screen: two team blocks with the live
 * score between subtle ±1 controls, a `VS` divider, and the current team's Double
 * folded into its own name area. Identity colour marks whose block is whose; the
 * selecting team is distinguished by a gold ring rather than a second
 * banner. Everything here is presentational — the authoritative commands are the
 * caller's `onScore`/`onArmDouble`, gated by `canScore`/`canArmDouble`.
 */
export function MatchScoreHud({
  teams,
  activeTeamId,
  doubles,
  canScore,
  canArmDouble,
  pending,
  onScore,
  onArmDouble,
  onNavy = false,
}: {
  teams: HudTeam[];
  /** The bar lies over the challenge lobby's light page: VS reads on it. */
  onNavy?: boolean;
  activeTeamId?: string;
  doubles?: ReadonlyArray<{ teamId: string; status: DoubleStatus }>;
  canScore: boolean;
  canArmDouble: boolean;
  pending?: string;
  onScore: (teamId: string, delta: 1 | -1) => void;
  onArmDouble: (teamId: string) => void;
}) {
  const isPending = Boolean(pending);
  // On the laptop board the ±1 buttons wait behind the score itself, one team
  // at a time, and are put away again whenever scoring closes.
  const tucked = useLaptopBoard() && canScore;
  const [openTeamId, setOpenTeamId] = useState<string>();
  useEffect(() => {
    if (!tucked) setOpenTeamId(undefined);
  }, [tucked]);
  return (
    <div
      data-testid="match-score-hud"
      className="flex min-w-0 items-center justify-center gap-1.5 sm:gap-3 xl:gap-5"
    >
      {teams.map((team, index) => {
        const identity = teamIdentityOf(
          team.id,
          teams.map((t) => ({ id: t.id })),
        );
        const isActive = team.id === activeTeamId;
        const token = doubles?.find((d) => d.teamId === team.id);
        const scoreOpen = !tucked || openTeamId === team.id;
        const nameTag = (
          <span className="flex min-w-0 max-w-full items-center gap-1 sm:contents">
            <span
              aria-hidden
              className={cn(
                "size-3 shrink-0 rounded-full sm:size-[18px]",
                identity.dot,
              )}
            />
            <span
              // The usual names («الفريق الأول») show whole at every width: the
              // type steps down with it. Only a name longer than that ends in
              // «…», and never over the score, which keeps its own box.
              className="min-w-0 truncate text-body font-normal leading-[1.5] text-white [font-family:var(--look-title-font)] sm:max-w-[13ch] sm:text-lead xl:max-w-[16ch] xl:text-h3"
              title={team.name}
            >
              {team.name}
            </span>
          </span>
        );
        const numeral = (
          <strong className="akwaan-numeral min-w-6 shrink-0 text-center text-h3 font-extrabold text-[color:var(--look-gold)] [font-family:var(--look-number-font)] leading-none tabular-nums sm:min-w-8 sm:text-h2 xl:min-w-9">
            {team.score}
          </strong>
        );
        const minusButton = (
          <button
            type="button"
            aria-label={`إنقاص نقطة من ${team.name}`}
            disabled={isPending}
            className="relative grid size-10 place-items-center after:absolute after:-inset-0.5 rounded-full bg-[var(--look-edge)] text-white transition hover:brightness-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--look-gold-deep)] disabled:opacity-40 sm:size-9"
            onClick={() => onScore(team.id, -1)}
          >
            <Minus className="size-3.5" aria-hidden />
          </button>
        );
        const plusButton = (
          <button
            type="button"
            aria-label={`إضافة نقطة إلى ${team.name}`}
            disabled={isPending}
            className="relative grid size-10 place-items-center after:absolute after:-inset-0.5 rounded-full bg-[var(--look-edge)] text-white transition hover:brightness-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--look-gold-deep)] disabled:opacity-40 sm:size-9"
            onClick={() => onScore(team.id, 1)}
          >
            <Plus className="size-3.5" aria-hidden />
          </button>
        );
        return (
          <div
            key={team.id}
            data-testid={`hud-team-slot-${index === 0 ? "right" : "left"}`}
            className={cn(
              // Team 1, VS, Team 2: one group in the middle of the bar.
              "flex min-w-0 items-center max-sm:flex-1",
              index === 0 ? "order-1" : "order-3",
            )}
          >
            <div
              data-testid={`hud-team-${index === 0 ? "1" : "2"}`}
              data-team-id={team.id}
              data-active={isActive || undefined}
              className={cn(
                "flex min-h-11 min-w-0 items-center gap-1 rounded-full max-sm:flex-1 max-sm:flex-col max-sm:gap-0 max-sm:rounded-2xl max-sm:py-1 border-[3px] bg-[var(--look-surface-2)] px-2 sm:min-h-[3.25rem] sm:gap-2 sm:px-3 xl:gap-3 xl:px-4",
                identity.border,
                // The side on turn glows; the other lies flat.
                isActive && "shadow-[0_0_0_4px_rgb(217_164_65/0.45)]",
              )}
            >
              {tucked ? (
                <>
                  {scoreOpen && plusButton}
                  <button
                    type="button"
                    title="اضغط لتعديل النقاط"
                    aria-expanded={scoreOpen}
                    onClick={() =>
                      setOpenTeamId(scoreOpen ? undefined : team.id)
                    }
                    className="flex min-h-11 min-w-0 items-center gap-2 rounded-full px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--look-gold-deep)] xl:gap-3"
                  >
                    {nameTag}
                    {numeral}
                  </button>
                </>
              ) : (
                nameTag
              )}

              <DoubleAffordance
                teamName={team.name}
                status={token?.status}
                show={isActive}
                canArm={canArmDouble && isActive}
                pending={isPending}
                onArm={() => onArmDouble(team.id)}
              />

              {tucked ? (
                scoreOpen && minusButton
              ) : (
                <span className="flex shrink-0 items-center gap-0.5">
                  {canScore && minusButton}
                  {numeral}
                  {canScore && plusButton}
                </span>
              )}
            </div>
          </div>
        );
      })}
      <span
        data-testid="hud-vs"
        aria-hidden
        dir="ltr"
        // On a phone the two pills fill the row; VS would push them over each other.
        className={cn(
          "order-2 shrink-0 px-0.5 text-small font-extrabold max-sm:hidden sm:text-lead",
          onNavy ? "text-[#7A5E1E]" : "text-[color:var(--look-on-soft)]",
        )}
      >
        VS
      </span>
    </div>
  );
}

/**
 * The `2×` folded into a team's name area.
 *
 * Only the selecting team's token is ever shown, and only its `available` token
 * is actionable — the opposing team's is hidden to keep the bar quiet. An armed
 * token is a restrained, non-actionable status marker; a consumed/absent one
 * shows nothing.
 */
function DoubleAffordance({
  teamName,
  status,
  show,
  canArm,
  pending,
  onArm,
}: {
  teamName: string;
  status?: DoubleStatus;
  show: boolean;
  canArm: boolean;
  pending: boolean;
  onArm: () => void;
}) {
  if (!MATCH_DOUBLE_VISIBLE) return null;
  if (!show || !status || status === "consumed") return null;

  if (status === "armed") {
    return (
      <span
        data-testid="hud-double-armed"
        aria-label={`الدبل مفعّل لفريق ${teamName}`}
        className="shrink-0 rounded-full bg-[var(--look-gold)] px-2 py-0.5 text-small font-extrabold leading-none text-[hsl(var(--brand-navy))]"
        dir="ltr"
      >
        2×
      </span>
    );
  }

  // status === "available"
  if (!canArm) {
    return (
      <span
        data-testid="hud-double-idle"
        aria-hidden
        className="shrink-0 rounded-full border border-white/30 px-1.5 py-0.5 text-small font-black leading-none text-white/60"
        dir="ltr"
      >
        2×
      </span>
    );
  }

  return (
    <span className="group relative shrink-0">
      <button
        type="button"
        aria-label="استخدام الدبل"
        title="استخدام الدبل"
        disabled={pending}
        onClick={onArm}
        className="rounded-full bg-[var(--look-cream)] px-2 py-0.5 text-small font-extrabold leading-none text-[hsl(var(--brand-navy))] transition hover:bg-[hsl(var(--brand-gold))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--look-gold-deep)] disabled:opacity-40"
        dir="ltr"
      >
        2×
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute left-1/2 top-full z-30 mt-1 -translate-x-1/2 whitespace-nowrap rounded-md bg-[hsl(var(--brand-navy))] px-2 py-1 text-small font-bold text-white opacity-0 shadow transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
      >
        استخدام الدبل
      </span>
    </span>
  );
}
