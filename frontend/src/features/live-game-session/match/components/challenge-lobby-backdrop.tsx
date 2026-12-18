"use client";

import type { CSSProperties } from "react";
import { usePlayableWorlds } from "@/features/worlds/hooks/use-player-catalog";
import { getMediaUrl } from "@/lib/api/media-url";
import { WorldRays } from "@/components/akwaan/world-rays";
import { cn } from "@/lib/utils";
import { useLiveSession } from "../../hooks/live-session-context";
import { worldRayColor } from "../lobby-world-rays";

/**
 * The challenge lobby's background, behind the whole page: white with the
 * shared `WorldRays` in the World's colour (`--world-ray`, from
 * `lobby-world-rays.ts`), the current
 * World's planet and a few stars. The Match shell draws it, under
 * its header and the stage, only while `useChallengeLobby` says the lobby is
 * showing.
 *
 * It belongs to the viewport, not to the stage, so it fills the screen however
 * small `FitStage` zooms the lobby. Its sizes are the reference's at 1440×703,
 * written as parts of the viewport's height: on a wide screen the stage's zoom
 * follows the height, so the planet stays behind the cards at every size.
 * Viewport units are divided by `--host-zoom` (see `host-scale.ts`), which the
 * page's own zoom would otherwise multiply.
 */
export function ChallengeLobbyBackdrop() {
  const { snapshot } = useLiveSession();
  const worldId = snapshot?.match?.unified?.preflight?.worldId;
  // Only the host's screen draws the lobby, and it has a user session.
  const worlds = usePlayableWorlds(true);
  const world = worlds.data?.find((entry) => entry.id === worldId);
  const bannerUrl = world?.banner?.url;
  const ray = worldRayColor(world?.slug);
  const planetUrl = bannerUrl ? getMediaUrl(bannerUrl) : "";

  return (
    <div
      aria-hidden
      data-testid="challenge-lobby-backdrop"
      data-world-ray={ray}
      style={{ "--world-ray": ray } as CSSProperties}
      className={cn(
        "pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-lobby-bg",
      )}
    >
      {/* The rays: the shared World rays, turning around a point behind the
          ticket. */}
      <WorldRays
        color={ray}
        centerX="59%"
        centerY="62%"
        data-testid="challenge-lobby-rays"
      />
      {planetUrl && (
        // The planet behind the cards, under a dot screen kept inside its
        // circle. No rings, no transparency.
        <div
          data-testid="challenge-lobby-planet"
          className="absolute left-1/2 top-[calc(21.3dvh/var(--host-zoom,1))] ml-[calc(-32.7dvh/var(--host-zoom,1))] size-[calc(99.6dvh/var(--host-zoom,1))]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={planetUrl}
            alt=""
            className="w-full contrast-[1.1] saturate-[1.15]"
          />
          <span
            data-testid="challenge-lobby-planet-dots"
            className="absolute inset-[14.5%] rounded-full bg-[radial-gradient(hsl(var(--lobby-ink)/0.5)_1.5px,transparent_2px)] bg-[length:7px_7px]"
          />
        </div>
      )}
      <Sparkles />
    </div>
  );
}

/** A few stars on the white, where the reference puts them. */
function Sparkles() {
  const stars = [
    { className: "left-[66px] top-[16%] size-[26px] fill-lobby-gold" },
    { className: "left-[560px] top-[18%] size-[15px] fill-lobby-shadow-1" },
    { className: "left-[46px] top-[91%] size-[17px] fill-lobby-shadow-1" },
    { className: "right-[54px] top-[15.4%] size-[22px] fill-lobby-gold" },
  ];
  return (
    <>
      {stars.map((star, index) => (
        <svg
          key={index}
          viewBox="0 0 24 24"
          className={cn("absolute", star.className)}
        >
          <path d="M12 0l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" />
        </svg>
      ))}
    </>
  );
}
