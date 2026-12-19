"use client";

import type { CSSProperties, ReactNode } from "react";
import type { TeamSlot } from "@/lib/team-identity";
import { getMediaUrl } from "@/lib/api/media-url";
import {
  PlayField,
  PlayTopRow,
  type FieldTeam,
} from "../match/components/stage/play-field";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import { RingTimer } from "../match/components/stage/ring-timer";
import {
  ODD_PIECE_CHALLENGE_NAME,
  pieceBounds,
  pieceCrop,
  type OddPieceAttemptView,
  type OddPieceHotspotImage,
  type OddPiecePoint,
} from "../match/odd-piece.presentation";
import styles from "./odd-piece.module.css";
import { DeciderHighlight } from "../match/components/stage/decider-highlight";
import { personPhrase, type PersonPhraseKind } from "../match/person-phrases";

/** When the reveal's ring lands on the piece, from the reveal's first frame. */
export const ODD_REVEAL_RING_MS = 300;
/** When the first team's tap lands; each next one follows a step later. */
export const ODD_REVEAL_PIN_MS = 900;
export const ODD_REVEAL_PIN_STEP_MS = 400;
/** The round crops beside the revealed picture: 176 px, smaller on a short field. */
const CROP_SIZE = 176;
/** Room the two captions and the gaps take in the crops' column, plus the field's padding. */
const CROP_COLUMN_EXTRA = 154;

const TEAM_FILL: Record<TeamSlot, string> = {
  "1": "hsl(var(--team-1-base))",
  "2": "hsl(var(--team-2-base))",
};

/**
 * «القطعة الدخيلة» on the room's screen: the top row (the Scope, the headline
 * over «الصورة 2 من 3», the clock or the way on), and the field with each team
 * as a narrow column at its edge and the picture in the middle.
 */
export function OddTvScreen({
  scope,
  title,
  question = false,
  subtitle,
  titleSize = "xl",
  end,
  teams,
  center,
  rayColor,
  testId,
}: {
  scope?: string;
  title: ReactNode;
  /** The title is the question itself, so it wears the question face. */
  question?: boolean;
  subtitle?: ReactNode;
  titleSize?: "xl" | "lg" | "md";
  end?: ReactNode;
  teams: readonly [FieldTeam, FieldTeam];
  center: ReactNode;
  rayColor: string;
  testId: string;
}) {
  return (
    <section
      dir="rtl"
      data-testid={testId}
      className="flex min-h-[635px] flex-1 flex-col overflow-hidden bg-white font-play text-[hsl(var(--brand-navy))]"
    >
      <PlayTopRow
        {...(scope ? { scope } : {})}
        challengeName={ODD_PIECE_CHALLENGE_NAME}
        title={title}
        question={question}
        titleSize={titleSize}
        {...(subtitle ? { subtitle } : {})}
        sideWidth={210}
        {...(end ? { end } : {})}
      />
      <PlayField columns teams={teams} rayColor={rayColor} center={center} />
    </section>
  );
}

/** The clock at the top row's end. */
export function OddTvTimer({
  seconds,
  fraction,
  urgentFrom,
}: {
  seconds: number;
  fraction: number;
  urgentFrom: number;
}) {
  return (
    <RingTimer
      seconds={seconds}
      fraction={fraction}
      size="tv-sm"
      urgentFrom={urgentFrom}
    />
  );
}

/** «اللمسة عند سارة», with her character, in a team column's status line. */
export function OddPlayerStatus({
  avatarKey,
  slot,
  kind,
  name,
}: {
  avatarKey: string | undefined;
  slot: TeamSlot;
  kind: PersonPhraseKind;
  name: string;
}) {
  return (
    <span
      data-testid="odd-piece-player-status"
      className="flex min-w-0 items-center justify-center gap-2"
    >
      <PlayerAvatar avatarKey={avatarKey} slot={slot} size={42} />
      <bdi className="line-clamp-2 min-w-0">{personPhrase(kind, name)}</bdi>
      <DeciderHighlight
        kind={kind}
        name={name}
        avatarKey={avatarKey}
        slot={slot}
      />
    </span>
  );
}

/**
 * The picture card in the field's middle, as large as the field lets it be
 * (at most 700 px wide) and never cropped: its width follows the room left
 * across and down (`cq` units of the box around it).
 */
function PictureCard({
  image,
  maxWidth,
  reserve = 0,
  overlay,
  testId,
}: {
  image: OddPieceHotspotImage;
  maxWidth: number;
  /** Width kept free beside the card (the crops on a reveal). */
  reserve?: number;
  overlay?: ReactNode;
  testId: string;
}) {
  const src = getMediaUrl(image.media.assets[0]?.url);
  const ratio = image.width / image.height;
  const style: CSSProperties = {
    width: `min(${maxWidth}px, calc(100cqw - ${reserve}px), calc(100cqh * ${ratio}))`,
    aspectRatio: `${image.width} / ${image.height}`,
  };
  return (
    <div
      data-testid={testId}
      className="relative box-border flex-none overflow-hidden rounded-[24px] border-[3px] border-[hsl(var(--brand-navy))] bg-white shadow-[6px_7px_0_hsl(var(--brand-navy))]"
      style={style}
    >
      {src ? (
        <img
          src={src}
          alt="سيارة فيها قطعة من سيارة ثانية"
          draggable={false}
          className="block size-full select-none object-cover"
        />
      ) : null}
      {overlay}
    </div>
  );
}

/** The search: the picture alone, the same one every phone zooms into. */
export function OddLookCenter({ image }: { image?: OddPieceHotspotImage }) {
  return (
    <div className="box-border size-full px-3 pb-[22px] pt-4 [container-type:size]">
      <div className="flex size-full items-center justify-center">
        {image ? (
          <PictureCard image={image} maxWidth={700} testId="odd-piece-tv-picture" />
        ) : (
          <p className="rounded-[20px] border-2 border-dashed border-brand-dash bg-white p-10 text-center text-[24px] font-bold">
            الصورة مو متوفرة الحين
          </p>
        )}
      </div>
    </div>
  );
}

/** An ellipse as a path, for cutting it out of the dimmed picture. */
function ellipsePath(cx: number, cy: number, rx: number, ry: number) {
  return `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
}

/**
 * The reveal on the picture: everything dimmed but the piece, a gold ring
 * around it, and each team's tap where it landed, in its colour — a tick on
 * the one that found it, a cross on a miss. The ring lands first, then the
 * taps one by one (`ODD_REVEAL_*`, which the sounds follow).
 */
function RevealOverlay({
  image,
  polygons,
  attempts,
  slotOf,
}: {
  image: OddPieceHotspotImage;
  polygons: ReadonlyArray<readonly OddPiecePoint[]>;
  attempts: readonly OddPieceAttemptView[];
  slotOf: (teamId: string) => TeamSlot;
}) {
  const W = image.width;
  const H = image.height;
  const u = W / 960;
  const rings = polygons
    .map((polygon) => pieceBounds(polygon))
    .filter((box): box is NonNullable<typeof box> => Boolean(box))
    .map((box) => ({
      cx: box.cx * W,
      cy: box.cy * H,
      rx: Math.max(box.rx * W, 0.03 * W) * 1.08,
      ry: Math.max(box.ry * H, 0.03 * W) * 1.08,
    }));
  const pins = attempts.filter(
    (attempt) =>
      typeof attempt.x === "number" &&
      typeof attempt.y === "number" &&
      Number.isFinite(attempt.x) &&
      Number.isFinite(attempt.y),
  );
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      aria-hidden
      data-testid="odd-piece-reveal-overlay"
      className="absolute inset-0 size-full"
    >
      <path
        fillRule="evenodd"
        fill="hsl(var(--brand-navy))"
        fillOpacity={0.62}
        d={`M0 0H${W}V${H}H0Z${rings.map((ring) => ellipsePath(ring.cx, ring.cy, ring.rx, ring.ry)).join("")}`}
      />
      {rings.map((ring, index) => (
        <g
          key={index}
          className={styles.ping}
          style={{ animationDelay: `${ODD_REVEAL_RING_MS}ms` }}
          data-testid="odd-piece-reveal-ring"
        >
          <ellipse
            cx={ring.cx}
            cy={ring.cy}
            rx={ring.rx}
            ry={ring.ry}
            fill="none"
            stroke="hsl(var(--brand-navy))"
            strokeWidth={16 * u}
          />
          <ellipse
            cx={ring.cx}
            cy={ring.cy}
            rx={ring.rx}
            ry={ring.ry}
            fill="none"
            stroke="hsl(var(--brand-gold))"
            strokeWidth={9 * u}
          />
        </g>
      ))}
      {pins.map((attempt, index) => {
        const x = attempt.x! * W;
        const y = attempt.y! * H;
        const slot = slotOf(attempt.teamId);
        return (
          <g
            key={`${attempt.teamId}:${index}`}
            className={styles.ping}
            style={{
              animationDelay: `${ODD_REVEAL_PIN_MS + index * ODD_REVEAL_PIN_STEP_MS}ms`,
            }}
            data-testid="odd-piece-reveal-pin"
            data-team-slot={slot}
            data-correct={attempt.correct ? "true" : "false"}
          >
            <circle
              cx={x}
              cy={y}
              r={25 * u}
              style={{ fill: TEAM_FILL[slot] }}
              stroke="white"
              strokeWidth={6 * u}
            />
            <circle
              cx={x}
              cy={y}
              r={29 * u}
              fill="none"
              stroke="hsl(var(--brand-navy))"
              strokeWidth={4 * u}
            />
            <path
              d={
                attempt.correct
                  ? `M${x - 11 * u} ${y + u}l${8 * u} ${8 * u} ${14 * u} ${-16 * u}`
                  : `M${x - 9 * u} ${y - 9 * u}l${18 * u} ${18 * u}M${x + 9 * u} ${y - 9 * u}l${-18 * u} ${18 * u}`
              }
              fill="none"
              stroke="white"
              strokeWidth={6 * u}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        );
      })}
    </svg>
  );
}

/** One round crop of the piece, with its caption under it. */
function PieceCrop({
  image,
  polygon,
  caption,
  tone,
  testId,
}: {
  image: OddPieceHotspotImage;
  polygon: readonly OddPiecePoint[];
  caption: string;
  tone: "coral" | "mint";
  testId: string;
}) {
  // Laid out on a 100-unit circle, so the crop is in percent of whatever size
  // the circle takes.
  const crop = pieceCrop({
    polygon,
    width: image.width,
    height: image.height,
    size: 100,
  });
  const src = getMediaUrl(image.media.assets[0]?.url);
  return (
    <figure
      data-testid={testId}
      className="m-0 flex flex-col items-center gap-2"
    >
      <span
        className="relative box-border block overflow-hidden rounded-full border-4 border-[hsl(var(--brand-navy))] bg-white shadow-[4px_5px_0_hsl(var(--brand-navy))]"
        style={{
          width: `min(${CROP_SIZE}px, calc((100cqh - ${CROP_COLUMN_EXTRA}px) / 2))`,
          aspectRatio: "1",
        }}
      >
        {crop && src ? (
          <img
            src={src}
            alt=""
            draggable={false}
            className="absolute max-w-none select-none"
            style={{
              width: `${crop.width}%`,
              height: `${crop.height}%`,
              left: `${crop.left}%`,
              top: `${crop.top}%`,
            }}
          />
        ) : null}
      </span>
      <figcaption
        className={
          tone === "coral"
            ? "rounded-xl border-[2.5px] border-[hsl(var(--brand-navy))] bg-brand-coral px-[18px] text-[20px] font-bold leading-[34px]"
            : "rounded-xl border-[2.5px] border-[hsl(var(--brand-navy))] bg-brand-mint px-[18px] text-[20px] font-bold leading-[34px]"
        }
      >
        {caption}
      </figcaption>
    </figure>
  );
}

/**
 * The reveal in the field's middle: the picture with the taps and the ring,
 * and beside it the piece cropped from this picture («الدخيلة») over the same
 * spot from the original («الأصلية»).
 */
export function OddRevealCenter({
  modifiedImage,
  originalImage,
  polygon,
  secondaryPolygon,
  attempts,
  slotOf,
}: {
  modifiedImage: OddPieceHotspotImage;
  originalImage?: OddPieceHotspotImage;
  polygon: readonly OddPiecePoint[];
  secondaryPolygon?: readonly OddPiecePoint[];
  attempts: readonly OddPieceAttemptView[];
  slotOf: (teamId: string) => TeamSlot;
}) {
  const polygons = [polygon, ...(secondaryPolygon ? [secondaryPolygon] : [])];
  const hasCrops = Boolean(pieceBounds(polygon));
  return (
    <div className="box-border size-full px-3 pb-[22px] pt-4 [container-type:size]">
      <div
        data-testid="odd-piece-tv-reveal-center"
        className="flex size-full items-center justify-center gap-[26px]"
      >
        <PictureCard
          image={modifiedImage}
          maxWidth={690}
          reserve={hasCrops ? CROP_SIZE + 26 : 0}
          testId="odd-piece-tv-reveal-picture"
          overlay={
            <RevealOverlay
              image={modifiedImage}
              polygons={polygons}
              attempts={attempts}
              slotOf={slotOf}
            />
          }
        />
        {hasCrops && (
          <div className="flex flex-none flex-col gap-5">
            <PieceCrop
              image={modifiedImage}
              polygon={polygon}
              caption="الدخيلة"
              tone="coral"
              testId="odd-piece-crop-modified"
            />
            {originalImage && (
              <PieceCrop
                image={originalImage}
                polygon={polygon}
                caption="الأصلية"
                tone="mint"
                testId="odd-piece-crop-original"
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
