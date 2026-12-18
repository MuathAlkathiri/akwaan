"use client";

import { getMediaUrl } from "@/lib/api/media-url";
import { toast } from "sonner";
import { matchBoardRoute } from "@/features/match-setup/routes";
import { usePlayableWorlds } from "@/features/worlds/hooks/use-player-catalog";
import { copyToClipboard } from "@/lib/share";
import { worldRayColor } from "../match/lobby-world-rays";
import { useLiveSession } from "../hooks/live-session-context";

/**
 * The room's header, between the logo and the far end: the Match's Worlds in
 * order, each in its own colour with its own picture (RoomEmpty's header).
 * Before the session starts there is no score to show, so this takes the
 * score's place.
 */
export function RoomWorlds() {
  const { snapshot } = useLiveSession();
  const worlds = usePlayableWorlds(true);
  const occurrences = snapshot?.match?.unified?.occurrences ?? [];
  if (occurrences.length === 0) return null;
  return (
    <div
      aria-label="عوالم المباراة"
      data-testid="room-worlds"
      className="flex flex-wrap justify-center gap-2.5"
    >
      {occurrences.map((occurrence) => {
        const world = worlds.data?.find(
          (candidate) => candidate.id === occurrence.worldId,
        );
        // An upload is a path on the API's host, not this one.
        const picture = getMediaUrl(world?.icon?.url ?? world?.banner?.url);
        return (
          <span
            key={occurrence.occurrenceIndex}
            style={{ background: worldRayColor(world?.slug) }}
            className="flex h-[46px] items-center gap-2 whitespace-nowrap rounded-full border-[2.5px] border-[hsl(var(--brand-navy))] pe-4 ps-3.5 text-[18px] font-bold text-[hsl(var(--brand-navy))]"
          >
            {picture && (
              // eslint-disable-next-line @next/next/no-img-element -- a World's own uploaded picture, any host
              <img
                src={picture}
                alt=""
                // A missing picture leaves the name alone, not a broken icon.
                onError={(event) => {
                  event.currentTarget.hidden = true;
                }}
                className="size-[34px] object-contain"
              />
            )}
            {occurrence.worldName ?? world?.name ?? "عالم"}
          </span>
        );
      })}
    </div>
  );
}

/**
 * «افتحها على شاشة ثانية»: copies this screen's own address — not the
 * invite, which would sit the television down as a player. It opens for the
 * host's account only.
 */
export function OpenOnSecondScreen() {
  const { snapshot } = useLiveSession();
  if (!snapshot) return null;
  return (
    <button
      type="button"
      data-testid="room-second-screen"
      onClick={async () => {
        const copied = await copyToClipboard(
          `${window.location.origin}${matchBoardRoute(snapshot.sessionId)}`,
        );
        if (copied) {
          toast.success("نسخنا رابط الشاشة — افتحه هناك وأنت داخل بنفس حسابك.");
        } else {
          toast.error("ما قدرنا ننسخ الرابط تلقائيًا.");
        }
      }}
      className="h-11 whitespace-nowrap rounded-full border-[2.5px] border-[hsl(var(--brand-navy))] bg-white px-[18px] text-[17px] font-bold text-[hsl(var(--brand-navy))] max-sm:h-10 max-sm:px-3 max-sm:text-small"
    >
      افتحها على شاشة ثانية
    </button>
  );
}
