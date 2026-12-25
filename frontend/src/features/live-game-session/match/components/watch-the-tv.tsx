"use client";

import { Tv } from "lucide-react";
import { FacePlanet } from "@/components/akwaan/state-card";
import { teamIdentityOf } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { useLiveSession } from "../../hooks/live-session-context";
import { useMobileParticipantId } from "./mobile-gameplay-shell";

/**
 * The phone when it has nothing to do: one calm screen that sends the player's
 * eyes to the television.
 *
 * It repeats nothing the television shows — no question, no clue, no clock. The
 * one line it may add (`note`) is something only this phone's team needs to
 * know, such as an answer that will come back to them.
 */
export function WatchTheTv({
  note,
  testId = "watch-the-tv",
}: {
  note?: React.ReactNode;
  testId?: string;
}) {
  const { snapshot } = useLiveSession();
  const participantId = useMobileParticipantId();
  const teamId = snapshot?.participants?.find(
    (person) => person.id === participantId,
  )?.teamId;
  return (
    <section
      dir="rtl"
      role="status"
      data-testid={testId}
      data-watch-the-tv
      className={cn(
        "flex min-h-0 flex-1 flex-col items-center justify-center gap-4 rounded-[22px] p-6 text-center text-[color:var(--look-ink)]",
        teamId && snapshot
          ? teamIdentityOf(teamId, snapshot.teams).surface
          : "bg-brand-wash",
      )}
    >
      <FacePlanet mood="happy" className="size-24" />
      <p className="inline-flex items-center gap-2 text-h3 font-normal [font-family:var(--look-title-font)]">
        عيونكم على التلفزيون
        <Tv className="size-7 shrink-0" aria-hidden />
      </p>
      {note && <p className="text-body font-bold text-brand-slate">{note}</p>}
    </section>
  );
}
