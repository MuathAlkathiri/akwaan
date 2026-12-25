"use client";

import { useMemo } from "react";
import { cn } from "@/lib/utils";
import { getMediaUrl } from "@/lib/api/media-url";
import { teamIdentityOf } from "@/lib/team-identity";
import { PositionDisc } from "./position-disc";
import { challengeIcon } from "../challenge-identity";
import { unavailableReasons } from "../presentation";
import {
  LAPTOP_SLOT_PLACES,
  LaptopNodeBody,
  LaptopOrbitFrame,
} from "./laptop-orbit";
import type { MatchTeamStanding, UnifiedBoardPosition } from "../types";

/**
 * A World as a planet, with its four challenges on the orbit around it.
 *
 * Everything here is a fraction of one square box, so the system scales with
 * its column instead of pinning itself to a pixel size. The geometry is the
 * agreed one: an orbit tilted 14°, the planet at its centre, and the four
 * challenges sitting *on* the orbit line — two on each side — rather than near
 * it, because a ring that misses the things it is drawn for reads as
 * decoration that slipped.
 */

/** Half-axes of the orbit, as a share of the box. */
const ORBIT = { x: 44, y: 37.5, tiltDeg: -14 };
const CENTRE = { x: 50, y: 49 };

/** Where each slot sits, right to left, and which side its name takes. */
const SLOT_ANGLES = [-40, -140, 40, 140] as const;

function onOrbit(angleDeg: number) {
  const a = (angleDeg * Math.PI) / 180;
  const t = (ORBIT.tiltDeg * Math.PI) / 180;
  const x = Math.cos(a) * ORBIT.x;
  const y = Math.sin(a) * ORBIT.y;
  return {
    left: `${(CENTRE.x + x * Math.cos(t) - y * Math.sin(t)).toFixed(2)}%`,
    top: `${(CENTRE.y + x * Math.sin(t) + y * Math.cos(t)).toFixed(2)}%`,
    // The two above the planet carry their name above the disc, so no label
    // ever sits over the artwork.
    labelAbove: angleDeg < 0,
  };
}

const SLOT_PLACES = SLOT_ANGLES.map(onOrbit);

/**
 * Which team a finished challenge went to; a draw belongs to neither.
 *
 * Exported because the dashes under the orbit answer the same question, and
 * they used to answer it differently: a `reduce` that keeps the first highest
 * score hands a drawn challenge to whichever team the array happened to list
 * first, and a team's colour then appears on this board for something it did
 * not win.
 */
export function winnerOf(position: UnifiedBoardPosition): string | undefined {
  const scores = position.scoreSummary ?? [];
  if (scores.length === 0) return undefined;
  const best = Math.max(...scores.map((score) => score.signedTotal));
  const leaders = scores.filter((score) => score.signedTotal === best);
  return leaders.length === 1 ? leaders[0].teamId : undefined;
}

function OrbitNode({
  position,
  place,
  canSelect,
  blockedReason,
  pending,
  laptop,
  standings,
  onSelect,
  onResume,
}: {
  position: UnifiedBoardPosition;
  place: { left: string; top: string; labelAbove: boolean };
  canSelect: boolean;
  blockedReason?: string;
  pending: boolean;
  laptop: boolean;
  standings: MatchTeamStanding[];
  onSelect: (position: UnifiedBoardPosition) => void;
  onResume: (position: UnifiedBoardPosition) => void;
}) {
  const completed = position.status === "completed";
  const inProgress = position.status === "in_progress";
  const unplayable =
    position.status === "unavailable" ||
    position.launchability !== "launchable";
  const reason = unplayable
    ? unavailableReasons[
        position.unavailableReason ?? "launcher_not_implemented"
      ]
    : undefined;
  // «خلّصتوها ✓» (owner, 2026-12-11): every question this position could
  // draw has been played on this account. It was not played in this Match, so
  // its circle is locked, and the word under it says why.
  const spent =
    !completed && !inProgress && !unplayable && position.contentSpent === true;
  const Icon = challengeIcon(position.challengeKey);
  const face = {
    Icon,
    completed,
    // Not finished, so it wears no colour: a lock, like what cannot be played.
    locked: unplayable || spent,
    inProgress,
    paused: Boolean(position.pausedAt),
    pending,
  };
  const interactive = (canSelect && !spent) || inProgress;

  const ownerTeamId = completed ? winnerOf(position) : undefined;
  const owner = ownerTeamId
    ? teamIdentityOf(
        ownerTeamId,
        standings.map((team) => ({ id: team.teamId })),
      )
    : undefined;
  const ownerName = ownerTeamId
    ? standings.find((team) => team.teamId === ownerTeamId)?.name
    : undefined;

  // What the circle's colour cannot say on its own, said in the accessible
  // name: who took it and for how much. The board shows the owner as colour
  // and the tally as dashes; printing the numbers under twelve circles is how
  // this screen became unreadable the first time.
  const tally = (position.scoreSummary ?? [])
    .map(
      (score) =>
        `${standings.find((team) => team.teamId === score.teamId)?.name ?? "فريق"} ${score.displayTotal}`,
    )
    .join(" · ");
  const state = completed
    ? ownerName
      ? `مكتمل · ${ownerName}${tally ? ` · ${tally}` : ""}`
      : `مكتمل · تعادل${tally ? ` · ${tally}` : ""}`
    : inProgress
      ? position.pausedAt
        ? "موقّف · اضغطوا تكمّلون"
        : "قيد اللعب"
      : spent
        ? "خلّصتوها · لعبتوا كل أسئلته"
        : unplayable
        ? laptop
          ? // The laptop board shows a lock and no word, so the word is here.
            `غير متاح${reason?.detail ? ` · ${reason.detail}` : ""}`
          : (reason?.detail ?? reason?.label ?? "غير متاح")
        : blockedReason
          ? "مقفل الحين"
          : "جاهز للاختيار";

  // Whatever is worth hovering: why it cannot be played, or why nothing can be
  // picked right now. The old tile printed this under the icon; here it is the
  // title and the accessible name, because twelve copies of one board-level
  // sentence is what made this screen unreadable.
  const hint = reason?.detail ?? blockedReason;

  const disc = (
    <PositionDisc
      {...face}
      {...(owner ? { ownerFill: owner.dot } : {})}
      interactive={interactive}
      className={laptop ? "size-full" : "w-[45%]"}
    />
  );
  const body = laptop ? (
    <LaptopNodeBody
      name={position.challengeName}
      labelAbove={place.labelAbove}
      dim={face.locked}
      disc={disc}
    />
  ) : (
    <>
      {disc}
      <span
        className={cn(
          "whitespace-nowrap text-[17px] font-normal leading-[26px] [font-family:var(--look-title-font)] sm:text-[19px] [@media(max-height:500px)]:text-[14px] [@media(max-height:500px)]:leading-[18px] lg:text-[21px] lg:leading-[30px]",
          face.locked && "text-[color:var(--look-lavender)]",
        )}
      >
        {position.challengeName}
      </span>
      {spent && (
        <span
          data-testid="position-content-spent"
          className="text-small font-bold whitespace-nowrap text-[color:var(--look-on-soft)]"
        >
          خلّصتوها ✓
        </span>
      )}
      {/* Said on the tile, not only in its title: the room reads this board
          on a TV, where nobody can hover to learn why a circle is grey. */}
      {unplayable && position.unavailableReason === "content_short" && (
        <span
          data-testid="position-content-short"
          className="text-small font-bold whitespace-nowrap text-[color:var(--look-on-soft)]"
        >
          {reason?.label}
        </span>
      )}
    </>
  );

  const data = {
    "data-testid": `unified-position-${position.positionKey}`,
    "data-status": position.status,
    "data-challenge-key": position.challengeKey,
    "data-position-status": position.status,
    "data-launchability": position.launchability,
    ...(spent ? { "data-content-spent": "true" } : {}),
  } as const;

  const shell = laptop
    ? "group absolute z-20 size-[54px] -translate-x-1/2 -translate-y-1/2 border-0 bg-transparent p-0"
    : cn(
        "group absolute z-20 flex w-[27%] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5 border-0 bg-transparent p-0",
        place.labelAbove && "flex-col-reverse",
      );

  if (interactive) {
    return (
      <button
        type="button"
        {...data}
        style={{ left: place.left, top: place.top }}
        className={cn(shell, "cursor-pointer focus-visible:outline-none")}
        disabled={pending}
        aria-label={`${position.challengeName} — ${state}`}
        {...(hint ? { title: hint } : {})}
        onClick={() => (inProgress ? onResume(position) : onSelect(position))}
      >
        {body}
      </button>
    );
  }

  return (
    <article
      {...data}
      style={{ left: place.left, top: place.top }}
      className={shell}
      aria-label={`${position.challengeName} — ${state}`}
      {...(hint ? { title: hint } : {})}
    >
      {body}
    </article>
  );
}

export function WorldOrbit({
  seed,
  worldName,
  artworkUrl,
  positions,
  canSelect,
  blockedReason,
  pendingKey,
  laptop = false,
  standings,
  onSelect,
  onResume,
}: {
  seed: number;
  worldName: string;
  artworkUrl?: string;
  positions: UnifiedBoardPosition[];
  canSelect: (position: UnifiedBoardPosition) => boolean;
  blockedReason: (position: UnifiedBoardPosition) => string | undefined;
  pendingKey?: string;
  /** The laptop board's drawing; see `use-laptop-board.ts`. */
  laptop?: boolean;
  standings: MatchTeamStanding[];
  onSelect: (position: UnifiedBoardPosition) => void;
  onResume: (position: UnifiedBoardPosition) => void;
}) {
  const artwork = useMemo(
    () => (artworkUrl ? getMediaUrl(artworkUrl) : undefined),
    [artworkUrl],
  );
  const places = laptop ? LAPTOP_SLOT_PLACES : SLOT_PLACES;
  const nodes = positions.map((position, index) => (
    <OrbitNode
      key={position.positionKey}
      position={position}
      place={places[index % places.length]}
      canSelect={canSelect(position)}
      {...(blockedReason(position)
        ? { blockedReason: blockedReason(position) }
        : {})}
      pending={pendingKey === position.positionKey}
      laptop={laptop}
      standings={standings}
      onSelect={onSelect}
      onResume={onResume}
    />
  ));
  if (laptop) {
    return (
      <LaptopOrbitFrame
        worldName={worldName}
        {...(artwork ? { artwork } : {})}
      >
        {nodes}
      </LaptopOrbitFrame>
    );
  }
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[25rem] md:w-[min(100cqw_-_2rem,100cqh,30rem)] md:max-w-none">
      {/* The path the four challenges stand on, drawn once and still. */}
      <svg
        aria-hidden
        viewBox="0 0 400 400"
        className="absolute inset-0 size-full overflow-visible"
      >
        <ellipse
          cx="200"
          cy="196"
          rx="176"
          ry="150"
          transform="rotate(-14 200 196)"
          fill="none"
          stroke="white"
          strokeOpacity=".5"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="0.1 11"
        />
      </svg>

      {/* Two spans, not one: the centring translate and the drift are both
          transforms, and an animation on the same element would throw the
          planet off centre the moment it ran. */}
      <span
        data-planet
        className="absolute top-[49%] left-1/2 z-10 aspect-square w-[52%] -translate-x-1/2 -translate-y-1/2"
      >
        <span
          className="akwaan-planet-drift relative block size-full"
          style={{ animationDelay: `${-seed * 2.3}s` }}
        >
          {artwork ? (
            // Whole, not cropped to a circle: a World's picture is a cut-out
            // planet with things standing on its edge.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={artwork} alt="" className="size-full object-contain" />
          ) : (
            <span className="grid size-full place-items-center rounded-full bg-[var(--look-surface-3)] p-3 text-center text-body font-bold text-white">
              {worldName}
            </span>
          )}
        </span>
      </span>

      {nodes}
    </div>
  );
}
