"use client";

import {
  useEffect,
  useMemo,
  useRef,
  type ComponentProps,
  type CSSProperties,
} from "react";
import { LookCharacter, type LookPose } from "@/components/look/look-character";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { knownWorldColour, worldColour } from "@/lib/world-colour";
import { usePlayableWorlds } from "@/features/worlds/hooks/use-player-catalog";
import { useLiveSession } from "../../hooks/live-session-context";
import { useLiveSessionClock } from "../../hooks/live-session-clock-context";
import {
  PLAYER_CHARACTER_KEYS,
  PlayerCharacterIcon,
} from "../../components/player-characters";
import { resultTimeline } from "../match-end";
import { MVP_MEDAL_ART, titleArt } from "../match-end-titles";
import type { MatchTitleHolder } from "../types";
import { MatchScoreHud } from "./match-score-hud";
import { Crown } from "./stage/celebration";
import { usePlaySound, type PlaySoundName } from "./stage/play-sound";
import { TeamMascot } from "./stage/team-mascot";
import styles from "./match-end.module.css";

/**
 * The pieces the end of the Match is drawn from, shared by the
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

/** The crowd comes in under the fanfare's last notes, not over its first. */
export const CROWD_AFTER = 500;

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
    const map = new Map<string, { slug: string; planet?: string }>();
    for (const world of worlds.data ?? []) {
      const planet = world.banner?.url ?? world.icon?.url;
      map.set(world.id, { slug: world.slug, ...(planet ? { planet } : {}) });
    }
    return (worldId: string, worldName: string) => {
      const known = map.get(worldId);
      return {
        color:
          (known && knownWorldColour(known.slug)) ?? worldColour(worldName),
        ...(known?.planet ? { planet: known.planet } : {}),
      };
    };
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
        "box-border block flex-none rounded-full",
        !split &&
          (hollow || !slot ? "bg-[var(--look-lavender)]" : SLOT_FILL[slot]),
        className,
      )}
    />
  );
}

/** A team's whole character, with the crown on it when it won. */
export function CrownedMascot({
  slot,
  pose,
  crowned,
  crownClassName,
  className,
}: {
  slot: TeamSlot;
  pose: LookPose;
  crowned: boolean;
  crownClassName?: string;
  className?: string;
}) {
  return (
    <span className={cn("relative flex justify-center", className)}>
      <TeamMascot slot={slot} pose={pose} className="h-full w-auto" />
      {crowned && (
        <span
          aria-hidden
          data-testid="match-end-crown"
          className={cn(
            "absolute left-1/2 w-[34%] max-w-[76px] -translate-x-1/2 [&_svg]:h-auto [&_svg]:w-full",
            // On the head itself: over the robot's one antenna, between the
            // alien's two.
            slot === "1" ? "top-[1%]" : "top-[-2%]",
          )}
        >
          <span className={cn("block", crownClassName)}>
            <Crown />
          </span>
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

/** A title's drawing, bare on its card. */
export function TitleDrawing({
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
      className={cn("block flex-none", className)}
    >
      <EndArt art={mvp ? MVP_MEDAL_ART : titleArt(titleKey ?? "", modeKey)} />
    </span>
  );
}

/**
 * Who holds a title, whole: the player's own character, or the team's when the
 * team held it under a captain.
 */
export function HolderCharacter({
  holder,
  slot,
  pose,
  className,
}: {
  holder: MatchTitleHolder;
  slot: TeamSlot;
  pose: LookPose;
  className?: string;
}) {
  const key = holder.kind === "player" ? holder.avatarKey : null;
  const known = key && PLAYER_CHARACTER_KEYS.includes(key) ? key : undefined;
  return (
    <span
      aria-hidden
      data-testid="title-holder"
      data-holder-kind={holder.kind}
      className={cn("flex flex-none justify-center", className)}
    >
      {known ? (
        <LookCharacter characterKey={known} pose={pose} className="h-full w-auto" />
      ) : (
        <TeamMascot slot={slot} pose={pose} className="h-full w-auto" />
      )}
    </span>
  );
}

/** A name on its team's colour. */
export function TeamNamePill({
  name,
  slot,
  className,
}: {
  name: string;
  slot: TeamSlot;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-block min-w-0 overflow-hidden rounded-full font-normal [font-family:var(--look-title-font)]",
        slot === "1"
          ? "bg-team-1-fill text-team-1-fill-foreground"
          : "bg-team-2-fill text-team-2-fill-foreground",
        className,
      )}
    >
      {/* Cut here, so a Latin name also loses its end and not its start. */}
      <bdi className="block truncate">{name}</bdi>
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

// Scattered the same way every time, so a re-render moves nothing.
const scatter = (index: number, salt: number) =>
  ((index * 37 + salt * 53) % 101) / 101;
const TONES = ["gold", "team", "cream", "gold", "tint"] as const;

/** The rain: it starts with the crown and keeps coming for the whole cheer. */
const RAIN = Array.from({ length: 130 }, (_, index) => {
  const pick = (salt: number) => scatter(index, salt);
  return {
    // Two of three fall behind the words and the numbers.
    front: index % 3 === 0,
    style: {
      left: `${((index * 7.7 + pick(1) * 5) % 100).toFixed(1)}%`,
      "--rest": `${Math.round(4 + pick(2) * 88)}%`,
      "--t": `${(3 + pick(3) * 2).toFixed(2)}s`,
      "--d": `${((index / 130) * 6.4).toFixed(2)}s`,
      "--x": `${Math.round(pick(5) * 120 - 60)}px`,
      "--q": `${Math.round(pick(6) * 900 - 450)}deg`,
    } as CSSProperties,
    tone: TONES[index % 5]!,
  };
});

/** Two bursts from the lower corners as the crown lands. */
const BURST = Array.from({ length: 44 }, (_, index) => {
  const pick = (salt: number) => scatter(index, salt + 7);
  const side = index % 2 ? 1 : -1;
  return {
    style: {
      left: side > 0 ? "2%" : "98%",
      "--bx": `${Math.round(side * (120 + pick(1) * 520))}px`,
      "--by": `${Math.round(-260 - pick(2) * 380)}px`,
      "--t": `${(1.9 + pick(3) * 0.9).toFixed(2)}s`,
      "--d": `${(pick(4) * 0.25).toFixed(2)}s`,
      "--q": `${Math.round(pick(6) * 1200 - 600)}deg`,
    } as CSSProperties,
    tone: TONES[index % 5]!,
  };
});

/** How long the last piece takes to leave the screen. */
export const CONFETTI_MS = 11_500;
/** A draw's few pieces are gone sooner. */
export const DRAW_CONFETTI_MS = 6000;

function pieceTone(tone: (typeof TONES)[number], slot: TeamSlot): string {
  if (tone === "gold") return "bg-[var(--look-gold)]";
  if (tone === "cream") return "bg-[var(--look-cream)]";
  return tone === "team" ? SLOT_FILL[slot] : "bg-[var(--look-lavender)]";
}

const PIECE = "absolute block h-[18px] w-[11px] rounded-[3px]";

/**
 * Confetti when the crown lands: two bursts and a long rain in the winner's
 * colour, gold and cream. With no winner, a short light rain in both teams'.
 */
export function EndConfetti({ slot }: { slot?: TeamSlot }) {
  const rain = slot ? RAIN : RAIN.slice(0, 54).filter((_, i) => i % 2 === 0);
  const layer = (front: boolean) => (
    <span
      aria-hidden
      data-testid={front ? "match-end-confetti" : "match-end-confetti-back"}
      data-draw={slot ? undefined : "true"}
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        styles.confettiLayer,
        front && "z-[4]",
      )}
    >
      {rain.map((piece, index) =>
        piece.front === front ? (
          <i
            key={index}
            className={cn(
              PIECE,
              styles.fall,
              slot
                ? pieceTone(piece.tone, slot)
                : SLOT_FILL[index % 2 ? "1" : "2"],
            )}
            style={piece.style}
          />
        ) : null,
      )}
      {front &&
        slot &&
        BURST.map((piece, index) => (
          <i
            key={`burst-${index}`}
            className={cn(PIECE, styles.burst, pieceTone(piece.tone, slot))}
            style={piece.style}
          />
        ))}
    </span>
  );
  return (
    <>
      {layer(false)}
      {layer(true)}
    </>
  );
}

/**
 * Whether the crown has landed on the room's screen: the moment the end of the
 * Match says who won, and the first in which any screen may show the score.
 */
export function useCrowned(): boolean {
  const { snapshot } = useLiveSession();
  const elapsed = useStageElapsed() ?? Number.POSITIVE_INFINITY;
  const match = snapshot?.match;
  if (match?.stage.key !== "match_complete") return false;
  return elapsed >= resultTimeline(match.unified.occurrences.length).crownAt;
}

/** The header's score bar at the end: the two names alone until the crown. */
export function EndScoreHud(props: ComponentProps<typeof MatchScoreHud>) {
  const crowned = useCrowned();
  return (
    <MatchScoreHud
      {...props}
      teams={
        crowned
          ? props.teams
          : props.teams.map((team) => ({ ...team, score: null }))
      }
    />
  );
}

export { styles as endStyles };
