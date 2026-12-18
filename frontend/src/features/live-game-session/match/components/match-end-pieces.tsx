"use client";

import { useEffect, useMemo, useRef, type CSSProperties } from "react";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { usePlayableWorlds } from "@/features/worlds/hooks/use-player-catalog";
import { useLiveSession } from "../../hooks/live-session-context";
import { useLiveSessionClock } from "../../hooks/live-session-clock-context";
import { PlayerCharacterIcon } from "../../components/player-characters";
import { DEFAULT_WORLD_RAY, worldRayColor } from "../lobby-world-rays";
import { MVP_MEDAL_ART, titleArt } from "../match-end-titles";
import type { MatchTitleHolder } from "../types";
import { usePlaySound, type PlaySoundName } from "./stage/play-sound";
import { TeamMascot } from "./stage/team-mascot";
import styles from "./match-end.module.css";

/**
 * The pieces the end of the Match is drawn from (batch 7), shared by the
 * screen's result and titles and by the phones.
 */

/**
 * How long ago the Match entered `match_complete`, on the server's clock.
 * `undefined` when the snapshot carries no usable time: callers then show the
 * end as already revealed.
 */
export function useStageElapsed(): number | undefined {
  const { snapshot, snapshotReceivedAtMs } = useLiveSession();
  const nowMs = useLiveSessionClock();
  const entered = Date.parse(snapshot?.match?.stage.enteredAt ?? "");
  if (!Number.isFinite(entered)) return undefined;
  const anchor = Date.parse(snapshot?.serverTimestamp ?? "");
  const serverNow = Number.isFinite(anchor)
    ? anchor + Math.max(0, nowMs - (snapshotReceivedAtMs ?? nowMs))
    : nowMs;
  return Math.max(0, serverNow - entered);
}

export interface EndCue {
  id: string;
  at: number;
  sound: PlaySoundName;
  i?: number;
}

/** A cue this late is not sounded: the screen was refreshed past it. */
const STALE_CUE_MS = 1500;

/**
 * Sounds each cue once, when its beat arrives. A beat already well past when
 * the screen first sees it (a refresh, a late join) stays silent.
 */
export function useEndCues(cues: readonly EndCue[], elapsed: number) {
  const play = usePlaySound();
  const played = useRef(new Set<string>());
  useEffect(() => {
    for (const cue of cues) {
      if (played.current.has(cue.id) || elapsed < cue.at) continue;
      played.current.add(cue.id);
      if (elapsed - cue.at < STALE_CUE_MS) play(cue.sound, cue.i);
    }
  }, [cues, elapsed, play]);
}

/** Each World's colour and planet, from the player catalog when it is at hand. */
export function useWorldLooks(enabled: boolean) {
  const worlds = usePlayableWorlds(enabled);
  return useMemo(() => {
    const map = new Map<string, { color: string; planet?: string }>();
    for (const world of worlds.data ?? []) {
      const planet = world.banner?.url ?? world.icon?.url;
      map.set(world.id, {
        color: worldRayColor(world.slug),
        ...(planet ? { planet } : {}),
      });
    }
    return (worldId: string) =>
      map.get(worldId) ?? { color: DEFAULT_WORLD_RAY };
  }, [worlds.data]);
}

/** A World's planet, drawn as a background so a missing one leaves no mark. */
export function WorldPlanet({
  url,
  className,
}: {
  url?: string;
  className?: string;
}) {
  if (!url) return null;
  return (
    <span
      aria-hidden
      data-testid="world-planet"
      className={cn("block flex-none bg-contain bg-center bg-no-repeat", className)}
      style={{ backgroundImage: `url("${url.replace(/"/g, "%22")}")` }}
    />
  );
}

const SLOT_FILL: Record<TeamSlot, string> = {
  "1": "bg-team-1-base",
  "2": "bg-team-2-base",
};

/** A team's dot; a drawn challenge is half of each. */
export function EndDot({
  slot,
  size = 14,
  split = false,
  hollow = false,
  className,
}: {
  slot?: TeamSlot;
  size?: number;
  split?: boolean;
  hollow?: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      style={{
        width: size,
        height: size,
        ...(split
          ? {
              background:
                "linear-gradient(90deg, hsl(var(--team-2-base)) 50%, hsl(var(--team-1-base)) 50%)",
            }
          : {}),
      }}
      className={cn(
        "box-border flex-none rounded-full border-2 border-[hsl(var(--brand-navy))]",
        !split && (hollow || !slot ? "bg-white" : SLOT_FILL[slot]),
        className,
      )}
    />
  );
}

/** The winner's crown, as the reference draws it. */
export function EndCrown({
  className,
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      viewBox="0 0 92 66"
      aria-hidden
      data-testid="match-end-crown"
      className={className}
      style={style}
    >
      <path
        d="M8 58L4 16l22 17L46 5l20 28 22-17-4 42z"
        fill="#D9B168"
        stroke="#1B173B"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <circle
        cx="46"
        cy="44"
        r="5"
        fill="#E00B6E"
        stroke="#1B173B"
        strokeWidth="3"
      />
    </svg>
  );
}

/** A team's character, with the crown on it when it won. */
export function CrownedMascot({
  slot,
  crowned,
  crownClassName,
  className,
}: {
  slot: TeamSlot;
  crowned: boolean;
  crownClassName?: string;
  className?: string;
}) {
  return (
    <span className={cn("relative block", className)}>
      <TeamMascot slot={slot} className="size-full" />
      {crowned && (
        <span
          className="absolute left-[15%] top-[-26%] w-[70%] -rotate-6"
          aria-hidden
        >
          <EndCrown className={cn("block w-full", crownClassName)} />
        </span>
      )}
    </span>
  );
}

/** One 120×120 drawing (a title, the MVP's rosette). */
export function EndArt({
  art,
  className,
}: {
  art: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 120 120"
      aria-hidden
      className={cn("block size-full", className)}
      dangerouslySetInnerHTML={{ __html: art }}
    />
  );
}

/** A title's drawing in its lavender circle. */
export function TitleBadge({
  titleKey,
  modeKey,
  mvp = false,
  className,
}: {
  titleKey?: string;
  modeKey?: string;
  mvp?: boolean;
  className?: string;
}) {
  return (
    <span
      data-testid="title-badge"
      className={cn(
        "box-border block flex-none rounded-full border-[3px] border-[hsl(var(--brand-navy))]",
        mvp ? "bg-[hsl(var(--brand-gold))]" : "bg-[#EAE4FA]",
        className,
      )}
    >
      <EndArt art={mvp ? MVP_MEDAL_ART : titleArt(titleKey ?? "", modeKey)} />
    </span>
  );
}

const RING: Record<TeamSlot, string> = {
  "1": "border-team-1-base bg-[#DDE5FC]",
  "2": "border-team-2-base bg-[#F9D8E4]",
};

/**
 * Who holds a title: the player's character in a ring of their team's colour,
 * or the team's own character when the team held it under a captain.
 */
export function HolderAvatar({
  holder,
  slot,
  size,
  ring = 3,
  className,
}: {
  holder: MatchTitleHolder;
  slot: TeamSlot;
  size?: number;
  ring?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      data-testid="title-holder-avatar"
      data-holder-kind={holder.kind}
      style={{
        ...(size ? { width: size, height: size } : {}),
        borderWidth: ring,
      }}
      className={cn(
        "box-border flex flex-none items-center justify-center overflow-hidden rounded-full border-solid p-[2px]",
        RING[slot],
        className,
      )}
    >
      {holder.kind === "player" ? (
        <span className="block size-full [&>svg]:size-full">
          <PlayerCharacterIcon
            characterKey={holder.avatarKey ?? undefined}
            size={120}
          />
        </span>
      ) : (
        <TeamMascot slot={slot} className="block size-[92%]" />
      )}
    </span>
  );
}

/** The stars over the end's rays. */
const STARS: Array<[string, number, number, string, number]> = [
  ["4%", 60, 7, "gold", 0],
  ["9%", 190, 5, "white", 0.6],
  ["16%", 40, 5, "white", 1.2],
  ["24%", 120, 8, "gold", 0.3],
  ["33%", 34, 5, "white", 1.7],
  ["41%", 150, 6, "white", 0.9],
  ["61%", 60, 6, "gold", 1.4],
  ["66%", 170, 5, "white", 0.2],
  ["73%", 40, 7, "white", 1],
  ["96%", 44, 6, "gold", 0.5],
  ["3%", 330, 5, "white", 1.1],
  ["27%", 300, 5, "white", 0.8],
];

export function EndStars() {
  return (
    <>
      {STARS.map(([left, top, size, tone, delay], index) => (
        <i
          key={index}
          aria-hidden
          className={cn(
            "pointer-events-none absolute rounded-full",
            styles.tw,
            tone === "gold" ? "bg-[hsl(var(--brand-gold))]" : "bg-white",
          )}
          style={{
            left,
            top,
            width: size,
            height: size,
            animationDelay: `-${delay}s`,
          }}
        />
      ))}
    </>
  );
}

const CONFETTI: Array<[string, number, number, string, number]> = [
  ["7%", 120, 28, "gold", 0.1],
  ["3%", 210, -30, "blue", 0.4],
  ["21%", 70, 40, "white", 0.2],
  ["30%", 210, -18, "gold", 0.5],
  ["26%", 330, 15, "blue", 0],
  ["57%", 110, -35, "gold", 0.3],
  ["63%", 230, 22, "white", 0.6],
  ["67%", 76, 50, "blue", 0.15],
];

/** Confetti falling once, in the winner's colour, gold and white. */
export function EndConfetti({ slot }: { slot?: TeamSlot }) {
  return (
    <>
      {CONFETTI.map(([left, top, turn, tone, delay], index) => (
        <i
          key={index}
          aria-hidden
          data-testid="match-end-confetti"
          className={cn(
            "pointer-events-none absolute h-[26px] w-[13px] rounded-[4px] border-2 border-[hsl(var(--brand-navy))]",
            styles.fall,
            tone === "gold"
              ? "bg-[hsl(var(--brand-gold))]"
              : tone === "white"
                ? "bg-white"
                : slot === "2"
                  ? "bg-team-2-base"
                  : "bg-team-1-base",
          )}
          style={
            {
              left,
              top,
              "--q": `${turn}deg`,
              transform: `rotate(${turn}deg)`,
              animationDelay: `${delay}s`,
            } as CSSProperties
          }
        />
      ))}
    </>
  );
}

export { styles as endStyles };
