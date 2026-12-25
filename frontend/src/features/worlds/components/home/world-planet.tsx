import Image from "next/image";
import { getMediaUrl } from "@/lib/api/media-url";
import { cn } from "@/lib/utils";
import { worldColour } from "@/lib/world-colour";
import type { PlayableWorld } from "../../types";

type Pictured = Pick<PlayableWorld, "slug" | "icon" | "banner">;

/** The World's own uploaded picture, or "" while nobody has uploaded one. */
export function worldArtwork(world: Pictured): string {
  return getMediaUrl(world.icon?.url) || getMediaUrl(world.banner?.url) || "";
}

/**
 * A World as its picture alone, filling the box its caller gives. Without a
 * picture it is a plain planet in the World's colour, so it still reads as one.
 */
export function WorldPlanet({
  world,
  className,
}: {
  world: Pictured;
  className?: string;
}) {
  const artwork = worldArtwork(world);
  return (
    <span className={cn("relative block", className)}>
      {artwork ? (
        <span data-has-artwork="true" className="absolute inset-0 block">
          <Image
            src={artwork}
            alt=""
            fill
            unoptimized
            sizes="350px"
            draggable={false}
            className="object-contain"
          />
        </span>
      ) : (
        <span
          className="absolute inset-[10%] block rounded-full border-2 border-white/25"
          style={{ background: worldColour(world.slug) }}
        />
      )}
    </span>
  );
}
