"use client";

import { usePlayableWorlds } from "@/features/worlds/hooks/use-player-catalog";
import { getMediaUrl } from "@/lib/api/media-url";
import { cn } from "@/lib/utils";
import { useLiveSession } from "../../hooks/live-session-context";

/**
 * The challenge lobby's background, behind the whole page: navy with rays,
 * the current World's planet and a few stars. The Match shell draws it, under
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
  const bannerUrl = worlds.data?.find((world) => world.id === worldId)?.banner
    ?.url;
  const planetUrl = bannerUrl ? getMediaUrl(bannerUrl) : "";

  return (
    <div
      aria-hidden
      data-testid="challenge-lobby-backdrop"
      className={cn(
        "pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-lobby-bg",
        // The rays: two navies turning around a point behind the ticket.
        "bg-[repeating-conic-gradient(from_3deg_at_59%_62%,hsl(var(--lobby-bg))_0deg_7.5deg,hsl(var(--lobby-ray))_7.5deg_15deg)]",
      )}
    >
      {planetUrl && (
        // The planet behind the cards, under a light dot screen. No rings.
        <div
          data-testid="challenge-lobby-planet"
          className="absolute left-1/2 top-[calc(21.3dvh/var(--host-zoom,1))] ml-[calc(-32.7dvh/var(--host-zoom,1))] size-[calc(99.6dvh/var(--host-zoom,1))]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={planetUrl}
            alt=""
            className="w-full opacity-85 contrast-[1.1] saturate-[1.15]"
          />
          <span className="absolute inset-[10%] rounded-full bg-[radial-gradient(hsl(var(--lobby-bg)/0.5)_1.5px,transparent_2px)] bg-[length:7px_7px]" />
        </div>
      )}
      <Sparkles />
    </div>
  );
}

/** A few stars on the navy, where the reference puts them. */
function Sparkles() {
  const stars = [
    { className: "left-[66px] top-[16%] size-[26px] fill-lobby-gold" },
    { className: "left-[560px] top-[18%] size-[15px] fill-white" },
    { className: "left-[46px] top-[91%] size-[17px] fill-white" },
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
