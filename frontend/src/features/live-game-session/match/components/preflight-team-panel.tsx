"use client";

import { Crown, X } from "lucide-react";
import { useContext, useEffect, useState } from "react";
import { toast } from "sonner";
import { teamIdentity, TEAM_SLOT_ORDER } from "@/lib/team-identity";
import look from "@/components/look/look.module.css";
import { cn } from "@/lib/utils";
import type { LiveSessionSnapshot } from "../../model";
import { LiveSessionContext } from "../../hooks/live-session-context";
import { setTeamCaptain } from "../../api/live-session-api";
import type { PreflightTeam } from "../types";
import { CaptainControlContext } from "./captain-control";

export interface TeamPanelPlayer {
  id: string;
  displayName: string;
  connected: boolean;
  ready: boolean;
  isCaptain: boolean;
}

/**
 * A team's players as the preflight shows them: the room's own participants
 * merged with the preflight's list, so a player who dropped reads as such.
 */
export function resolvePreflightTeamPlayers(
  snapshot: LiveSessionSnapshot | null | undefined,
  team: PreflightTeam,
): TeamPanelPlayer[] {
  const captainId = snapshot?.teams.find(
    (entry) => entry.id === team.teamId,
  )?.captainParticipantId;
  const byId = new Map<string, TeamPanelPlayer>();

  for (const participant of snapshot?.participants ?? []) {
    if (
      participant.teamId !== team.teamId ||
      participant.role !== "team-player" ||
      participant.presence === "removed"
    ) {
      continue;
    }
    const connected =
      participant.connected && participant.presence === "connected";
    byId.set(participant.id, {
      id: participant.id,
      displayName: participant.displayName,
      connected,
      ready: connected && participant.ready,
      isCaptain: Boolean(captainId && captainId === participant.id),
    });
  }

  for (const participant of team.participants) {
    const existing = byId.get(participant.participantId);
    if (existing) {
      existing.connected = existing.connected && participant.connected;
      existing.ready = existing.ready && participant.connected;
      continue;
    }
    byId.set(participant.participantId, {
      id: participant.participantId,
      displayName: participant.displayName,
      connected: participant.connected,
      ready: participant.connected,
      isCaptain: Boolean(captainId && captainId === participant.participantId),
    });
  }

  return Array.from(byId.values());
}

/**
 * The side panel a team opens on the host's preflight: who is in, who is
 * ready, and — for a controller allowed to — who captains the team.
 *
 * Shared by the old preflight and the challenge lobby, so both change the
 * captain the same way.
 */
export function PreflightTeamPanel({
  team,
  teamIndex,
  onClose,
}: {
  team: PreflightTeam;
  /** The team's place in `preflight.teams`, which decides its colour. */
  teamIndex: number;
  onClose: () => void;
}) {
  const live = useContext(LiveSessionContext);
  const snapshot = live?.snapshot;
  const canChangeCaptain = useContext(CaptainControlContext);
  const [captainPending, setCaptainPending] = useState(false);
  const players = resolvePreflightTeamPlayers(snapshot, team);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const chooseCaptain = async (
    teamId: string,
    participantId: string | null,
  ) => {
    if (!snapshot || captainPending) return;
    setCaptainPending(true);
    try {
      await setTeamCaptain(
        snapshot.sessionId,
        teamId,
        participantId,
        snapshot.revision,
      );
      live?.resync?.();
    } catch {
      toast.error("تعذر تغيير القائد. حدّث الصفحة وحاول مرة ثانية.");
    } finally {
      setCaptainPending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`لاعبو ${team.teamName}`}
        data-testid="preflight-team-panel"
        dir="rtl"
        className="flex h-full w-full max-w-sm flex-col gap-4 bg-[var(--look-surface)] p-5 font-play text-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[color:var(--look-edge)] pb-3">
          <div className="flex min-w-0 items-center gap-2">
            <i
              aria-hidden
              className={`size-3.5 flex-none rounded-full ${teamIdentity(TEAM_SLOT_ORDER[teamIndex % TEAM_SLOT_ORDER.length]).dot}`}
            />
            <h2 className="m-0 min-w-0 break-words text-h3 font-normal leading-tight [font-family:var(--look-title-font)]">
              {team.teamName}
            </h2>
            <span className="flex-none rounded-full bg-[var(--look-surface-3)] px-2.5 py-0.5 text-small font-bold">
              <bdi dir="ltr" className="akwaan-numeral">
                {team.connectedCount}/{team.maximum ?? team.minimum}
              </bdi>
            </span>
          </div>
          <button
            type="button"
            aria-label="إغلاق"
            onClick={onClose}
            className="grid size-9 flex-none place-items-center rounded-full bg-[var(--look-surface-3)] hover:bg-[var(--look-edge)]"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        {players.length === 0 ? (
          <p className="rounded-2xl bg-[var(--look-surface-3)] p-4 text-center text-small font-bold text-[color:var(--look-lavender)]">
            ما انضم أحد لهالفريق للحين.
          </p>
        ) : (
          <ul className="flex flex-col gap-2.5 overflow-y-auto">
            {players.map((player) => (
              <li
                key={player.id}
                data-testid={`preflight-player-${player.id}`}
                className={cn(
                  look.light,
                  "flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--look-cream)] px-3.5 py-3 text-[color:var(--look-ink)]",
                )}
              >
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="truncate font-bold">
                    <bdi>{player.displayName}</bdi>
                  </span>
                  {player.isCaptain && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--look-gold)] px-2.5 py-0.5 text-small font-extrabold">
                      <Crown className="size-3.5" aria-hidden />
                      قائد الفريق
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {canChangeCaptain && !player.isCaptain && (
                    <button
                      type="button"
                      disabled={captainPending}
                      data-testid={`preflight-make-captain-${player.id}`}
                      onClick={() => void chooseCaptain(team.teamId, player.id)}
                      className="inline-flex items-center gap-1 rounded-full bg-[var(--look-lavender-soft)] px-2.5 py-0.5 text-small font-bold disabled:opacity-50"
                    >
                      <Crown className="size-3.5" aria-hidden />
                      خلّه القائد
                    </button>
                  )}
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-small font-extrabold",
                      player.ready ? "bg-brand-mint" : "bg-brand-coral",
                    )}
                  >
                    {player.ready
                      ? "جاهز"
                      : !player.connected
                        ? "غير متصل"
                        : "مو جاهز"}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}

        {canChangeCaptain && players.some((player) => player.isCaptain) && (
          <button
            type="button"
            disabled={captainPending}
            data-testid="preflight-captain-rotate"
            onClick={() => void chooseCaptain(team.teamId, null)}
            className="self-start text-small font-bold text-[color:var(--look-lavender)] underline underline-offset-4 disabled:opacity-50"
          >
            بدون قائد، خلّها بالتناوب
          </button>
        )}

        <p className="mt-auto rounded-2xl bg-[var(--look-surface-3)] p-3.5 text-small font-bold leading-prose text-[color:var(--look-lavender-soft)]">
          التحدي يبدأ بالضغط على «ابدأ التحدي» من الشاشة الرئيسية، مو من الجوال.
        </p>
      </aside>
    </div>
  );
}
