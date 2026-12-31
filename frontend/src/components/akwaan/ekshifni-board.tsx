"use client";

import { useState, type ReactNode } from "react";
import { getMediaUrl } from "@/lib/api/media-url";
import { cn } from "@/lib/utils";

/**
 * The اكشفني board: one obscured photograph with authored clear windows.
 *
 * The whole picture is on screen from the first second, blurred past the point
 * where a face can be named. Each authored region is a *window*: revealing it
 * makes exactly that rectangle clear while everything around it stays obscured,
 * so the room buys sharpness in pieces and the windows accumulate.
 *
 * One media asset, never six. The clear windows are the same source image drawn
 * again and clipped — the crop is done with geometry, not with content — so a
 * ContentItem still carries a single picture and nothing is pre-rendered.
 *
 * Region boxes are fractions of the source image, and the box the component
 * draws into *is* the image at its natural aspect. That is what keeps a window
 * on the same eye at 1920×1080 and at 390 wide: no fixed pixels, no crop, and
 * therefore no drift.
 *
 * Shared deliberately. The player runtime and the Admin region editor render
 * through this one component, so an author is looking at the thing the room will
 * look at rather than at a second interpretation of the same numbers.
 */

/**
 * How hard the picture is to read before anything is revealed.
 *
 * The single tuning knob for difficulty — raise it if playtests find the face
 * too readable at three reveals, lower it if the first window never helps. It is
 * a presentation value, so it lives with the presentation rather than in the
 * mechanic's runtime contract, and nothing about scoring or reveal counts moves
 * with it.
 *
 * Two units on purpose. `relative` scales the blur with the rendered width, so a
 * television and a phone obscure the *same amount of face* rather than the same
 * number of pixels. `fallbackClassName` is a static blur that applies wherever
 * container units are not supported: an invalid inline `filter` is dropped at
 * parse time and the class below it wins, so the failure mode is still an
 * obscured picture.
 */
export const EKSHIFNI_OBSCURATION = {
  relative: "blur(2.4cqw)",
  fallbackClassName: "blur-2xl",
} as const;

export interface EkshifniBoardRegion {
  id: string;
  /** The neutral player-facing identity, 1..6. */
  number: number;
  revealed: boolean;
  /** Fractions of the source image. Absent means the client was not told. */
  shape?: { x: number; y: number; width: number; height: number };
}

/**
 * A fraction as a CSS percentage, without the floating-point tail.
 *
 * `0.55 * 100` is `55.00000000000001`, which is correct and unreadable. Four
 * decimals of a percentage is far finer than a pixel at any size this renders
 * at, so nothing moves and the markup stays legible.
 */
const percent = (value: number) => `${Math.round(value * 1_000_000) / 10_000}%`;

/**
 * One clear window: the same picture, drawn again and clipped to this rectangle.
 *
 * The inner image is sized to the whole board and shifted so that exactly this
 * region's slice lands in the frame. Pure geometry against the same natural
 * aspect, so it cannot drift from the blurred base underneath it.
 */
function ClearWindow({
  src,
  region,
  isNewest,
  tutorialPresentation,
}: {
  src: string;
  region: EkshifniBoardRegion & {
    shape: NonNullable<EkshifniBoardRegion["shape"]>;
  };
  isNewest: boolean;
  tutorialPresentation: boolean;
}) {
  const { x, y, width, height } = region.shape;
  return (
    <div
      data-testid={`ekshifni-window-${region.number}`}
      className={cn(
        "absolute overflow-hidden rounded-md",
        // The one that just opened, so the room registers the change without a
        // line of copy. Drawn from committed state, not a timer, so a screen
        // that rejoins mid-image sees the same board rather than a replay.
        tutorialPresentation
          ? isNewest
            ? "ring-2 ring-inset ring-brand-gold"
            : "ring-1 ring-inset ring-brand-gold/80"
          : cn(
              "rounded-[14px] ring-[3px] ring-inset ring-[hsl(var(--brand-gold))]",
              isNewest && "ring-[5px]",
            ),
      )}
      style={{
        left: percent(x),
        top: percent(y),
        width: percent(width),
        height: percent(height),
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        aria-hidden
        className="absolute max-w-none"
        style={{
          width: `${100 / width}%`,
          height: `${100 / height}%`,
          left: `${(-x / width) * 100}%`,
          top: `${(-y / height) * 100}%`,
        }}
      />
    </div>
  );
}

export function EkshifniBoard({
  url,
  altText,
  regions,
  unmasked = false,
  newestRegionId,
  imageClassName = "max-h-[calc(58vh/var(--host-zoom,1))]",
  showNumbers = true,
  resolveMediaUrl = true,
  presentation = "default",
  fit = false,
  onPick,
  disabled = false,
  whenBroken,
}: {
  url: string;
  altText: string;
  regions: EkshifniBoardRegion[];
  /** Terminal resolution: the whole picture, clear, through the canonical flow. */
  unmasked?: boolean;
  newestRegionId?: string;
  /** How tall the picture may get. Never changes its aspect. */
  imageClassName?: string;
  showNumbers?: boolean;
  /** Local tutorial assets are served by the frontend rather than the media API. */
  resolveMediaUrl?: boolean;
  /** Optional visual treatment for the fullscreen tutorial; gameplay stays default. */
  presentation?: "default" | "tutorial" | "tutorial-compact";
  /** As large as the size container around it allows, at the same aspect. */
  fit?: boolean;
  /** A phone that may open a region presses it where it is. */
  onPick?: (regionId: string) => void;
  disabled?: boolean;
  /** In place of a picture that did not load. */
  whenBroken?: ReactNode;
}) {
  const [ratio, setRatio] = useState(0);
  const src = resolveMediaUrl ? getMediaUrl(url) || url : url;
  const [broken, setBroken] = useState(false);
  /**
   * A projection that lost geometry is a projection to distrust.
   *
   * Under the clear-window model a missing box fails safe on its own — a window
   * that cannot be placed simply does not open — but a payload arriving without
   * the geometry it is supposed to carry means something upstream is wrong, and
   * the conservative answer for a board whose whole job is withholding a face is
   * to show nothing and be reported.
   */
  const undrawable = !unmasked && regions.some((region) => !region.shape);
  const withheld = undrawable || broken;
  const obscured = !unmasked && !withheld;
  const drawable = regions.filter(
    (
      region,
    ): region is EkshifniBoardRegion & {
      shape: NonNullable<EkshifniBoardRegion["shape"]>;
    } => Boolean(region.shape),
  );
  const tutorialPresentation = presentation !== "default";
  const compactTutorialPresentation = presentation === "tutorial-compact";

  if (withheld && whenBroken) return <>{whenBroken}</>;

  return (
    <div className="flex justify-center">
      <div
        className={cn(
          "relative inline-block max-w-full overflow-hidden bg-muted",
          // A least height would part the box from the picture it is.
          !fit && "min-h-40",
          tutorialPresentation
            ? "rounded-[var(--radius)] border border-border/70 shadow-sm"
            : "rounded-[20px] border-[3px] border-[hsl(var(--brand-navy))]",
        )}
        data-testid="ekshifni-board"
        data-unmasked={String(unmasked)}
        data-withheld={String(withheld)}
        data-obscured={String(obscured)}
      >
        {/* The box *is* the picture: natural aspect, no crop. Height is capped so
            a television shows the face large without a letterbox, width so a
            phone never overflows — neither changes the aspect, so neither moves
            a window. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={altText}
          onError={() => setBroken(true)}
          {...(fit
            ? {
                onLoad: (event) => {
                  const { naturalWidth, naturalHeight } = event.currentTarget;
                  if (naturalHeight) setRatio(naturalWidth / naturalHeight);
                },
                // Six pixels are the frame around it.
                style: ratio
                  ? {
                      width: `min(100cqw - 6px, (100cqh - 6px) * ${ratio})`,
                      maxWidth: "none",
                    }
                  : { maxHeight: "calc(100cqh - 6px)" },
              }
            : {})}
          data-testid="ekshifni-board-base"
          className={cn(
            "block w-auto max-w-full",
            !fit && imageClassName,
            // While masked this only sets the box; the obscured copy below is
            // what the room sees. At terminal resolution it *is* the picture.
            (withheld || (!unmasked && obscured)) && "invisible",
          )}
        />
        {obscured && (
          // The containment lives here, on a layer that fills the box, so the
          // blur can be expressed relative to the rendered width without taking
          // shrink-to-fit away from the box itself — which is what the authored
          // fractions are measured against.
          <div
            aria-hidden
            data-testid="ekshifni-obscured-layer"
            style={{ containerType: "inline-size" }}
            className="absolute inset-0 overflow-hidden"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt=""
              className={cn(
                "absolute inset-0 h-full w-full",
                // Scaled a little so the blur's own soft edge falls outside the
                // frame instead of showing as a translucent border. Separate
                // layer, so this cannot move a window.
                "scale-105",
                EKSHIFNI_OBSCURATION.fallbackClassName,
              )}
              style={{ filter: EKSHIFNI_OBSCURATION.relative }}
            />
          </div>
        )}
        {withheld && (
          <div
            className="absolute inset-0 grid place-items-center bg-muted p-6 text-center"
            role="status"
          >
            <p className="text-body font-black text-muted-foreground">
              ما قدرنا نعرض الصورة الحين
            </p>
          </div>
        )}
        {!withheld &&
          !unmasked &&
          drawable
            .filter((region) => region.revealed)
            .map((region) => (
              <ClearWindow
                key={region.id}
                src={src}
                region={region}
                isNewest={region.id === newestRegionId}
                tutorialPresentation={tutorialPresentation}
              />
            ))}
        {/* Still shut, and numbered — the whole player-facing vocabulary of
            this mechanic is «اكشفوا 3», so the number has to sit on the part of
            the picture it will open rather than in a list beside it. */}
        {!withheld &&
          !unmasked &&
          showNumbers &&
          drawable
            .filter((region) => !region.revealed)
            .map((region) => {
              const Marker = onPick ? "button" : "div";
              return (
                <Marker
                  key={region.id}
                  {...(onPick
                    ? {
                        type: "button" as const,
                        disabled,
                        onClick: () => onPick(region.id),
                        "aria-label": `اكشف المنطقة ${region.number}`,
                      }
                    : {})}
                  data-testid={`ekshifni-marker-${region.number}`}
                  className={cn(
                    "absolute grid place-items-center",
                    // A narrow region is still a whole finger wide to press.
                    onPick &&
                      "touch-manipulation after:absolute after:h-full after:min-h-11 after:w-full after:min-w-11 after:content-['']",
                    !tutorialPresentation &&
                      "rounded-[14px] border-[3px] border-dashed border-white bg-[hsl(var(--brand-navy)/.25)]",
                    tutorialPresentation &&
                      "rounded-md border-2 ring-1 ring-inset ring-primary/40",
                    tutorialPresentation &&
                      "border-primary-foreground/80 bg-primary/10 ring-2 ring-inset ring-brand-gold/70",
                  )}
                  style={{
                    left: percent(region.shape.x),
                    top: percent(region.shape.y),
                    width: percent(region.shape.width),
                    height: percent(region.shape.height),
                  }}
                >
                  {tutorialPresentation ? (
                    compactTutorialPresentation ? (
                      <span
                        data-ekshifni-label={region.number}
                        className="akwaan-numeral -translate-y-px text-[0.5rem] font-black leading-none text-primary-foreground drop-shadow lg:translate-y-0 lg:text-[0.65rem]"
                      >
                        {region.number}
                      </span>
                    ) : region.number <= 2 ? (
                      <span
                        data-ekshifni-label={region.number}
                        className="akwaan-numeral text-h3 font-black text-primary-foreground drop-shadow sm:text-h2"
                      >
                        {region.number}
                      </span>
                    ) : (
                      <span
                        data-ekshifni-label={region.number}
                        className="akwaan-numeral absolute grid min-w-7 place-items-center rounded-full border border-white/80 bg-[hsl(var(--brand-navy)/.92)] px-1 py-0.5 text-body font-black leading-none text-primary-foreground shadow-sm sm:min-w-8 sm:text-lead"
                        style={{
                          top: "50%",
                          transform: "translateY(-50%)",
                          ...(region.number === 3 || region.number === 6
                            ? { right: "calc(100% + 0.25rem)" }
                            : { left: "calc(100% + 0.25rem)" }),
                        }}
                      >
                        {region.number}
                      </span>
                    )
                  ) : (
                    <span
                      className={cn(
                        "akwaan-numeral text-h3 font-bold text-white drop-shadow",
                        !fit && "sm:text-display",
                      )}
                    >
                      {region.number}
                    </span>
                  )}
                </Marker>
              );
            })}
      </div>
    </div>
  );
}
