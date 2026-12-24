"use client";

import { occurrenceLabel } from "@/features/match-setup";
import { cn } from "@/lib/utils";
import { PlayerCharacterIcon } from "../../components/player-characters";
import { useLiveSession } from "../../hooks/live-session-context";
import { PERSON_PHRASES } from "../person-phrases";
import { actingPlayerOf } from "../phone-turn";

/**
 * Where in the Match this challenge sits: «العالم الثاني · عالم الألغاز» and
 * the challenge's own name, read off the board position the server published.
 */
export function useChallengeContext(): { eyebrow?: string; title?: string } {
  const { snapshot } = useLiveSession();
  const match = snapshot?.match;
  const current = match?.currentChallenge;
  if (!match || !current) return {};
  const position = match.unified.board.positions.find(
    (candidate) =>
      candidate.occurrenceIndex === current.occurrenceIndex &&
      candidate.slotKey === current.slotKey,
  );
  return {
    eyebrow: [occurrenceLabel(current.occurrenceIndex), position?.worldName]
      .filter(Boolean)
      .join(" · "),
    ...(position?.challengeName ? { title: position.challengeName } : {}),
  };
}

/**
 * The dark context strip every challenge opens with on the shared screen: the
 * world in gold, the challenge's name under it, and one slot on the other side
 * for whatever this challenge needs the room to know first.
 */
export function ChallengeContextStrip({
  eyebrow,
  title,
  aside,
  className,
}: {
  eyebrow?: string;
  title: string;
  aside?: React.ReactNode;
  className?: string;
}) {
  const acting = useActingPlayer();
  return (
    <header
      data-testid="challenge-context-strip"
      className={cn(
        "flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-[20px] bg-[var(--look-surface-2)] px-6 py-3 text-white",
        className,
      )}
    >
      {/* Beside the player's name the title gives way, not the row: a long one
          breaks inside its own column instead of pushing the strip taller. */}
      <div
        className={cn(
          "flex min-w-0 flex-col gap-0.5",
          acting && "lg:flex-1 lg:basis-0",
        )}
      >
        {eyebrow && (
          <p className="truncate text-body font-semibold text-[color:var(--look-gold)]">
            {eyebrow}
          </p>
        )}
        <h1 className="break-words text-h2 font-normal [font-family:var(--look-title-font)]">
          {title}
        </h1>
      </div>
      {acting && (
        <p
          data-testid="acting-player"
          className="inline-flex min-w-0 items-center gap-2.5 whitespace-nowrap text-lead font-extrabold"
        >
          <span className="rounded-full bg-white p-1 empty:hidden">
            <PlayerCharacterIcon characterKey={acting.avatarKey} size={40} />
          </span>
          <span className="inline-flex min-w-0">
            {PERSON_PHRASES[acting.choosing ? "decision" : "turn"]}&nbsp;
            <bdi className="max-w-[16ch] truncate text-[color:var(--look-gold)]">
              {acting.name}
            </bdi>
            ، من الجوال
          </span>
        </p>
      )}
      {aside}
    </header>
  );
}

/** Who the room is waiting for, where the shared screen is told who it is. */
function useActingPlayer() {
  const { snapshot } = useLiveSession();
  const acting = actingPlayerOf(snapshot?.gameplay);
  const player = acting
    ? snapshot?.participants?.find(
        (person) => person.id === acting.participantId,
      )
    : undefined;
  if (!acting || !player) return undefined;
  return {
    name: player.displayName,
    avatarKey: player.avatarKey,
    choosing: acting.choosing,
  };
}

/** The team colour as the project allows it: a dot, never a surface. */
export function TeamDot({
  className,
  size = 16,
}: {
  /** The team's `dot` class from `teamIdentityOf`. */
  className?: string;
  size?: number;
}) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size }}
      className={cn(
        "inline-block flex-none rounded-full border-2 border-white/70",
        className,
      )}
    />
  );
}
