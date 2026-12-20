"use client";

import { createContext, useContext, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { PERSON_PHRASES, type PersonPhraseKind } from "../../person-phrases";
import { PlayerAvatar } from "./player-badge";
import { TeamMascot } from "./team-mascot";
import styles from "./stage.module.css";

/**
 * Where the room's screen says who it is waiting on: a strip of its own under
 * the header, lent by `MatchShell`, the same place at every moment of the
 * Match. `null` where there is no shell (a phone, an explainer, a test): the
 * highlight then draws nothing, and the screen's own small line stands.
 */
export const DeciderSlotContext = createContext<HTMLElement | null>(null);

export const useHasDeciderSlot = () => useContext(DeciderSlotContext) !== null;

export interface Decider {
  kind: PersonPhraseKind;
  name: string;
  slot: TeamSlot;
  avatarKey?: string | undefined;
  /** The whole team decides: its character instead of a player's. */
  team?: boolean;
}

const HALO: Record<TeamSlot, string> = {
  "1": "rgba(47,91,234,.30)",
  "2": "rgba(212,42,107,.28)",
};

/**
 * Who the Match is waiting on, big enough to find from the sofa: the player's
 * character in a ring of their team's colour, «الدور على» and their name.
 *
 * Stands in its own strip, so it never covers a question, and lives exactly as
 * long as the screen that renders it says the decision is open. Two players
 * deciding at once (one a team) stand side by side in the teams' own order.
 */
export function DeciderHighlight({ kind, name, slot, avatarKey, team }: Decider) {
  const place = useContext(DeciderSlotContext);
  if (!place || !name) return null;
  return createPortal(
    <DeciderPill
      kind={kind}
      name={name}
      slot={slot}
      avatarKey={avatarKey}
      {...(team ? { team } : {})}
    />,
    place,
  );
}

function DeciderPill({ kind, name, slot, avatarKey, team }: Decider): ReactNode {
  return (
    <p
      role="status"
      data-testid="decider-highlight"
      data-kind={kind}
      data-team-slot={slot}
      className={cn(
        "m-0 box-border inline-flex h-[60px] min-w-0 max-w-full items-center gap-3 rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-white pe-7 ps-[5px]",
        slot === "1" ? "order-1" : "order-2",
        styles.decider,
      )}
      style={{ "--lit-ring": HALO[slot] } as CSSProperties}
    >
      {team ? (
        <span className="block size-[46px] flex-none">
          <TeamMascot slot={slot} className="size-full" />
        </span>
      ) : (
        <PlayerAvatar avatarKey={avatarKey} slot={slot} size={50} ring={5} />
      )}
      {/* The whole line is drawn like the logo. A long name ends in «…»; the
          side padding keeps that cut clear of the outline, and the margins take
          it back. The size and the room under the line leave a «ي» and a «أ»
          inside the plate, outline and all. */}
      <span className="akwaan-logo-title -mx-1.5 block min-w-0 truncate px-1.5 pb-2 text-[31px] leading-[46px]">
        {PERSON_PHRASES[kind]} <bdi>{name}</bdi>
      </span>
    </p>
  );
}
