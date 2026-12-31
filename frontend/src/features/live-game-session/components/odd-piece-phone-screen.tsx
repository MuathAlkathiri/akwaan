"use client";

import { useRef, type ReactNode } from "react";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { getMediaUrl } from "@/lib/api/media-url";
import { cssZoomOf } from "@/components/layout/host-scale";
import { HandIcon } from "../match/components/stage/drawn-phone";
import { PhoneFrameBody } from "../match/components/stage/phone-frame";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import { RingTimer } from "../match/components/stage/ring-timer";
import styles from "../match/components/stage/stage.module.css";
import type {
  OddPieceHotspotImage,
  OddPiecePoint,
} from "../match/odd-piece.presentation";

export interface PictureZoom {
  scale: number;
  x: number;
  y: number;
}

export const NO_ZOOM: PictureZoom = { scale: 1, x: 0, y: 0 };

/**
 * The picture on a phone, filling the room it is given and zooming with two
 * fingers (a drag pans a zoomed picture). A single still tap reports where it
 * landed on the picture, 0..1, through `onTap` — the screen decides whether a
 * tap means anything. The zoom is held by the caller, so it survives the
 * screen changing under it (searching → tapping → waiting).
 */
export function OddPhonePicture({
  image,
  zoom,
  onZoom,
  onTap,
  className,
  testId = "odd-piece-phone-picture",
}: {
  image: OddPieceHotspotImage;
  zoom: PictureZoom;
  onZoom: (value: PictureZoom) => void;
  onTap?: (point: OddPiecePoint) => void;
  className?: string;
  testId?: string;
}) {
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const start = useRef<
    { x: number; y: number; moved: boolean; from: PictureZoom } | undefined
  >(undefined);
  const pinch = useRef<{ distance: number; scale: number } | undefined>(
    undefined,
  );
  const tappedAt = useRef(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const distance = (a: { x: number; y: number }, b: { x: number; y: number }) =>
    Math.hypot(a.x - b.x, a.y - b.y);
  // Pointer positions and the box's rectangle are in screen px; the pan offset
  // is applied inside the page's zoom, so it is kept in the box's own px and
  // converted at the boundary.
  const zoomOfBox = () => cssZoomOf(boxRef.current);
  const pointFromClient = (clientX: number, clientY: number) => {
    const box = boxRef.current?.getBoundingClientRect();
    if (!box || !box.width || !box.height) return undefined;
    const center = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    const pageZoom = zoomOfBox();
    const baseX =
      center.x + (clientX - center.x - zoom.x * pageZoom) / zoom.scale;
    const baseY =
      center.y + (clientY - center.y - zoom.y * pageZoom) / zoom.scale;
    // The picture is drawn whole inside the box (contain): find its rectangle.
    const imageRatio = image.width / image.height;
    const boxRatio = box.width / box.height;
    const drawn =
      imageRatio > boxRatio
        ? {
            width: box.width,
            height: box.width / imageRatio,
            left: box.left,
            top: center.y - box.width / imageRatio / 2,
          }
        : {
            width: box.height * imageRatio,
            height: box.height,
            left: center.x - (box.height * imageRatio) / 2,
            top: box.top,
          };
    if (
      baseX < drawn.left ||
      baseX > drawn.left + drawn.width ||
      baseY < drawn.top ||
      baseY > drawn.top + drawn.height
    )
      return undefined;
    return {
      x: Math.min(1, Math.max(0, (baseX - drawn.left) / drawn.width)),
      y: Math.min(1, Math.max(0, (baseY - drawn.top) / drawn.height)),
    };
  };
  const report = (clientX: number, clientY: number) => {
    if (!onTap) return;
    const point = pointFromClient(clientX, clientY);
    if (!point) return;
    tappedAt.current = Date.now();
    onTap(point);
  };
  const transform = `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.scale})`;
  const src = getMediaUrl(image.media.assets[0]?.url);
  return (
    <div
      ref={boxRef}
      data-testid={testId}
      data-zoom={zoom.scale.toFixed(2)}
      className={cn(
        "relative box-border w-full overflow-hidden rounded-[20px] border-[3px] border-[hsl(var(--brand-navy))] bg-[#F5F2FD]",
        className,
      )}
      style={{ touchAction: "none" }}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture?.(event.pointerId);
        pointers.current.set(event.pointerId, {
          x: event.clientX,
          y: event.clientY,
        });
        if (pointers.current.size === 1)
          start.current = {
            x: event.clientX,
            y: event.clientY,
            moved: false,
            from: zoom,
          };
        if (pointers.current.size === 2) {
          const [a, b] = [...pointers.current.values()];
          pinch.current = { distance: distance(a!, b!), scale: zoom.scale };
          if (start.current) start.current.moved = true;
        }
      }}
      onPointerMove={(event) => {
        if (!pointers.current.has(event.pointerId)) return;
        pointers.current.set(event.pointerId, {
          x: event.clientX,
          y: event.clientY,
        });
        if (pointers.current.size >= 2 && pinch.current) {
          if (start.current) start.current.moved = true;
          const [a, b] = [...pointers.current.values()];
          const scale = Math.min(
            4,
            Math.max(
              1,
              pinch.current.scale * (distance(a!, b!) / pinch.current.distance),
            ),
          );
          onZoom(scale === 1 ? NO_ZOOM : { ...zoom, scale });
          return;
        }
        if (pointers.current.size === 1 && start.current) {
          const last = pointers.current.get(event.pointerId)!;
          const dx = last.x - start.current.x;
          const dy = last.y - start.current.y;
          if (Math.hypot(dx, dy) > 6) start.current.moved = true;
          if (zoom.scale > 1) {
            const pageZoom = zoomOfBox();
            onZoom({
              ...zoom,
              x: start.current.from.x + dx / pageZoom,
              y: start.current.from.y + dy / pageZoom,
            });
          }
        }
      }}
      onPointerUp={(event) => {
        const single = pointers.current.size === 1;
        const moved = start.current?.moved === true;
        pointers.current.delete(event.pointerId);
        pinch.current = undefined;
        if (single && !moved) {
          const x = Number.isFinite(event.clientX)
            ? event.clientX
            : start.current?.x;
          const y = Number.isFinite(event.clientY)
            ? event.clientY
            : start.current?.y;
          if (typeof x === "number" && typeof y === "number") report(x, y);
        }
        start.current = undefined;
      }}
      onClick={(event) => {
        // A pointer-less click (keyboard, a test) — never a second report of a
        // tap the pointer handlers already sent.
        if (Date.now() - tappedAt.current < 500) return;
        report(event.clientX, event.clientY);
      }}
      onPointerCancel={() => {
        pointers.current.clear();
        pinch.current = undefined;
        start.current = undefined;
      }}
    >
      {src ? (
        <img
          src={src}
          alt="السيارة"
          draggable={false}
          className="absolute inset-0 block size-full select-none object-contain"
          style={{ transform, transformOrigin: "center" }}
        />
      ) : null}
    </div>
  );
}

/**
 * One phone screen of «القطعة الدخيلة»: a row on top (the clock beside a
 * headline, or a centred headline with no clock), the picture taking the room
 * that is left, and a line or two under it.
 */
export function OddPhoneScreen({
  timer,
  title,
  subtitle,
  picture,
  pictureClassName,
  hint,
  footer,
  testId,
}: {
  timer?: { seconds: number; fraction: number; urgentFrom: number };
  title: ReactNode;
  subtitle: ReactNode;
  picture: ReactNode;
  /** Caps the picture's height (the search, with its big button under it). */
  pictureClassName?: string;
  hint?: ReactNode;
  footer?: ReactNode;
  testId: string;
}) {
  return (
    <PhoneFrameBody>
      {timer ? (
        <div className="flex items-center gap-3.5 px-[18px] pt-1">
          <RingTimer
            seconds={timer.seconds}
            fraction={timer.fraction}
            size="phone-sm"
            urgentFrom={timer.urgentFrom}
          />
          <div className="min-w-0 flex-1 font-play">
            <strong
              data-testid="odd-piece-phone-title"
              className="block break-words text-[25px] font-bold leading-9"
            >
              {title}
            </strong>
            <span className="text-[18px] leading-[27px] text-brand-slate">
              {subtitle}
            </span>
          </div>
        </div>
      ) : (
        <div className="px-[18px] pt-[min(1dvh,8px)] text-center font-play">
          <strong
            data-testid="odd-piece-phone-title"
            className="block break-words text-[25px] font-bold leading-9"
          >
            {title}
          </strong>
          <span className="text-[18px] leading-[27px] text-brand-slate">
            {subtitle}
          </span>
        </div>
      )}
      <main
        data-testid={testId}
        className="box-border flex min-h-0 flex-1 flex-col gap-[min(1.5dvh,12px)] px-[18px] pb-[min(4.4dvh,34px)] pt-[min(2dvh,16px)] text-center"
      >
        <div
          className={cn(
            "flex min-h-[72px] flex-1 flex-col",
            pictureClassName,
          )}
        >
          {picture}
        </div>
        {hint && (
          <p className="m-0 font-play text-[18px] leading-7 text-brand-slate">
            {hint}
          </p>
        )}
        {footer}
      </main>
    </PhoneFrameBody>
  );
}

/** «لقيناها!»: the one big gold button of the search. */
export function OddFoundButton({
  onPress,
  disabled,
  sending,
}: {
  onPress: () => void;
  disabled: boolean;
  sending: boolean;
}) {
  return (
    // The button fits the room left (its own height, with its shadow), never
    // more than the reference's 222 px.
    <div className="flex min-h-[60px] flex-1 items-center justify-center [container-type:size]">
      <button
        type="button"
        data-testid="odd-piece-phone-claim"
        disabled={disabled}
        onClick={onPress}
        className={cn(
          "box-border flex size-[max(48px,min(222px,28.5dvh,calc(100cqh-14px)))] flex-none flex-col items-center justify-center gap-0.5 rounded-full border-[5px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] font-play text-[min(36px,22cqh)] font-bold leading-[1.33] text-[hsl(var(--brand-navy))] shadow-[0_11px_0_hsl(var(--brand-navy))] transition-transform active:translate-y-[6px] active:shadow-[0_5px_0_hsl(var(--brand-navy))] disabled:opacity-70",
          !disabled && styles.buz,
        )}
      >
        <span className="block size-[min(74px,9.5dvh,33cqh)] [&>svg]:size-full">
          <HandIcon size={74} />
        </span>
        {sending ? "لحظة…" : "لقيناها!"}
      </button>
    </div>
  );
}

/** The line under a teammate's picture: who presses, with their character. */
export function OddHolderLine({
  avatarKey,
  slot,
  text,
}: {
  avatarKey: string | undefined;
  slot: TeamSlot;
  text: string;
}) {
  return (
    <strong
      data-testid="odd-piece-phone-holder"
      className="my-auto flex flex-none items-center justify-center gap-3 font-play text-[24px] font-bold leading-9"
    >
      <PlayerAvatar
        avatarKey={avatarKey}
        slot={slot}
        size={52}
        className="!size-[min(6.7dvh,52px)]"
      />
      <bdi className="min-w-0 break-words">{text}</bdi>
    </strong>
  );
}
