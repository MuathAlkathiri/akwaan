"use client";

/**
 * ركّبها is PAUSED BY THE OWNER (2026-12-17). Do not change, redesign
 * or move it to the challenge lobby until the owner decides. See
 * `PAUSED_CHALLENGE_KEYS` in `frontend/src/features/live-game-session/match/lobby-challenges.ts`.
 */

import { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { ChallengeCountdown } from "../match/components/challenge-countdown";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLiveSessionClock } from "../hooks/live-session-clock-context";
import { useLiveSession } from "../hooks/live-session-context";
import { cn } from "@/lib/utils";
import { ScopeTab, runtimeScopeName } from "../match/components/scope-tab";
import type { GameplayRuntimeSnapshot } from "../model";
import {
  RAKKIBHA_CHALLENGE_NAME,
  RAKKIBHA_PUZZLE_COUNT,
  RAKKIBHA_STATUS_LABEL,
  parseRakkibhaProgress,
  remainingRaceSeconds,
  teamStatus,
} from "../match/rakkibha.presentation";

/**
 * "ركّبها" on the shared screen, and the same view the controller watches.
 *
 * It renders the public projection only: the race, the clock, and the result.
 * The server never puts a segment, an answer, an answerer, or a team's private
 * order in this projection, so there is nothing here to redact.
 */
export function RakkibhaScreen({
  runtime,
}: {
  runtime: GameplayRuntimeSnapshot;
}) {
  const { snapshot } = useLiveSession();
  const nowMs = useLiveSessionClock();
  const state = runtime.modeState;
  const progress = useMemo(
    () => parseRakkibhaProgress(state.progressJson),
    [state.progressJson],
  );
  const teams = useMemo(
    () => new Map(snapshot?.teams.map((team) => [team.id, team.name]) ?? []),
    [snapshot?.teams],
  );
  const result = useMemo(() => {
    if (typeof state.resultJson !== "string") return undefined;
    try {
      return JSON.parse(state.resultJson) as {
        winnerTeamId: string | null;
        tie: boolean;
      };
    } catch {
      return undefined;
    }
  }, [state.resultJson]);
  const puzzleCount = Number(state.puzzleCount ?? RAKKIBHA_PUZZLE_COUNT);
  const completed = state.phase === "completed";
  const scopeName = completed ? undefined : runtimeScopeName(runtime);

  // The card clips its header to the rounded corners, so the tab hangs from a
  // wrapper instead and straddles the card's top edge from outside it.
  return (
    <div dir="rtl" className={cn("relative", scopeName && "mt-[30px]")}>
      <ScopeTab name={scopeName} />
      <Card dir="rtl" className="overflow-hidden border-border">
        <CardHeader className={cn("bg-muted/50", scopeName && "pt-11")}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-h3 font-black">
              {RAKKIBHA_CHALLENGE_NAME}
            </CardTitle>
            {!completed && (
              <ChallengeCountdown
                remainingMs={
                  remainingRaceSeconds(state.deadlineAt, nowMs) * 1000
                }
              />
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          <ul className="space-y-4">
            {progress.map((entry) => {
              const status = teamStatus(entry, nowMs, puzzleCount);
              return (
                <li key={entry.teamId} data-team-status={status}>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-lead font-black">
                      {teams.get(entry.teamId) ?? entry.teamId}
                    </span>
                    <span className="flex items-center gap-2">
                      <Badge
                        variant={
                          status === "locked" ? "destructive" : "secondary"
                        }
                      >
                        {RAKKIBHA_STATUS_LABEL[status]}
                      </Badge>
                      <span className="font-black akwaan-numeral">
                        {entry.solved}/{puzzleCount}
                      </span>
                    </span>
                  </div>
                  {/* A plain track keeps the race readable without pulling in a
                    primitive this design system does not have yet. */}
                  <div className="h-3 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-muted0 transition-all"
                      style={{
                        width: `${(entry.solved / puzzleCount) * 100}%`,
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>

          {completed && (
            <div className="rounded-[var(--radius)] bg-success-subtle p-5 text-center">
              <p className="text-h3 font-black text-foreground">
                {result?.tie
                  ? "تعادل — لا نقطة لأي فريق"
                  : `فوز ${teams.get(String(result?.winnerTeamId)) ?? ""}`}
              </p>
              {!result?.tie && result?.winnerTeamId && (
                <p className="mt-1 font-bold text-foreground">+1 نقطة مباراة</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
