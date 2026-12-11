"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getMediaUrl } from "@/lib/api/media-url";
import type { CandidateMediaSlot, ReviewCandidate } from "./types";

type CompareMode = "slider" | "toggle" | "side-by-side";
type ToggleView = "modified" | "original";

interface NormalizedPoint {
  x: number;
  y: number;
}

interface OddPieceImageMeta {
  width?: number;
  height?: number;
}

interface OddPieceV2Payload {
  variant?: string;
  version?: number;
  targetVehicleLabel?: string;
  intruderVehicleLabel?: string;
  intruderPartLabel?: string;
  difficulty?: string;
  originalImage?: OddPieceImageMeta;
  modifiedImage?: OddPieceImageMeta;
  hotspot?: {
    polygon?: unknown;
    secondaryPolygon?: unknown;
    tolerance?: number;
  };
}

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: "سهل",
  medium: "متوسط",
  hard: "صعب",
};

function readPayload(candidate: ReviewCandidate): OddPieceV2Payload | null {
  const raw = candidate.draft?.mechanicPayload;
  if (!raw || typeof raw !== "object") return null;
  return raw as OddPieceV2Payload;
}

function readResolvedSlot(
  plan: CandidateMediaSlot[] | undefined,
  slotKey: "original-image" | "modified-image",
): { slot: CandidateMediaSlot; url: string } | null {
  const slot = (plan ?? []).find((entry) => entry.slotKey === slotKey);
  if (!slot || slot.status !== "resolved") return null;
  const url = slot.asset?.url?.trim();
  if (!url) return null;
  return { slot, url };
}

function readValidPolygon(raw: unknown): NormalizedPoint[] {
  if (!Array.isArray(raw)) return [];
  const points: NormalizedPoint[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const { x, y } = item as { x?: unknown; y?: unknown };
    if (
      typeof x === "number" &&
      typeof y === "number" &&
      Number.isFinite(x) &&
      Number.isFinite(y) &&
      x >= 0 &&
      x <= 1 &&
      y >= 0 &&
      y <= 1
    ) {
      points.push({ x, y });
    }
  }
  return points.length >= 3 ? points : [];
}

function resolveDimension(
  slotValue: number | undefined,
  payloadValue: number | undefined,
): number | null {
  if (typeof slotValue === "number" && Number.isFinite(slotValue) && slotValue > 0) {
    return slotValue;
  }
  if (
    typeof payloadValue === "number" &&
    Number.isFinite(payloadValue) &&
    payloadValue > 0
  ) {
    return payloadValue;
  }
  return null;
}

function HotspotSvgOverlay({
  points,
  secondary = [],
}: {
  points: NormalizedPoint[];
  /** The other instance of a paired part; it counts as the answer too. */
  secondary?: NormalizedPoint[];
}) {
  if (points.length < 3) return null;
  const toSvg = (polygon: NormalizedPoint[]) =>
    polygon
      .map((point) => `${(point.x * 100).toFixed(2)},${(point.y * 100).toFixed(2)}`)
      .join(" ");

  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-label="منطقة التعديل"
      data-testid="odd-piece-hotspot-overlay"
    >
      {[points, secondary]
        .filter((polygon) => polygon.length >= 3)
        .map((polygon, index) => (
          <polygon
            key={index}
            points={toSvg(polygon)}
            fill="rgb(16 185 129 / 0.24)"
            stroke="rgb(16 185 129)"
            strokeWidth={0.8}
            vectorEffect="non-scaling-stroke"
            data-testid={
              index === 0
                ? "odd-piece-hotspot-polygon"
                : "odd-piece-hotspot-polygon-secondary"
            }
          />
        ))}
    </svg>
  );
}

/**
 * Odd Piece V2 Before/After Comparison & Hotspot Overlay viewer for Review Studio.
 *
 * Preserves native image aspect ratio (§30.22 Invariant 3: `w-full h-auto`,
 * never `object-cover` or a forced container aspect ratio).
 */
export function OddPieceCompareViewer({
  candidate,
}: {
  candidate: ReviewCandidate;
}) {
  const [mode, setMode] = useState<CompareMode>("slider");
  const [sliderPercent, setSliderPercent] = useState<number>(50);
  const [toggleView, setToggleView] = useState<ToggleView>("modified");
  const [showHotspot, setShowHotspot] = useState<boolean>(true);

  const originalResolved = readResolvedSlot(candidate.mediaPlan, "original-image");
  const modifiedResolved = readResolvedSlot(candidate.mediaPlan, "modified-image");

  if (!originalResolved && !modifiedResolved) return null;

  const payload = readPayload(candidate);
  const polygon = readValidPolygon(payload?.hotspot?.polygon);
  const secondaryPolygon = readValidPolygon(payload?.hotspot?.secondaryPolygon);
  const hasHotspot = polygon.length >= 3;

  const originalSrc = originalResolved ? getMediaUrl(originalResolved.url) : null;
  const modifiedSrc = modifiedResolved ? getMediaUrl(modifiedResolved.url) : null;
  const bothResolved = Boolean(originalSrc && modifiedSrc);

  const origWidth = resolveDimension(
    originalResolved?.slot.asset?.width,
    payload?.originalImage?.width,
  );
  const origHeight = resolveDimension(
    originalResolved?.slot.asset?.height,
    payload?.originalImage?.height,
  );
  const modWidth = resolveDimension(
    modifiedResolved?.slot.asset?.width,
    payload?.modifiedImage?.width,
  );
  const modHeight = resolveDimension(
    modifiedResolved?.slot.asset?.height,
    payload?.modifiedImage?.height,
  );

  const hasBothDimensions =
    origWidth !== null &&
    origHeight !== null &&
    modWidth !== null &&
    modHeight !== null;
  const dimensionsMatch =
    hasBothDimensions && origWidth === modWidth && origHeight === modHeight;

  const targetVehicleLabel = payload?.targetVehicleLabel?.trim();
  const intruderVehicleLabel = payload?.intruderVehicleLabel?.trim();
  const intruderPartLabel = payload?.intruderPartLabel?.trim();
  const difficulty = payload?.difficulty?.trim();
  const hasSummaryPills = Boolean(
    targetVehicleLabel || intruderVehicleLabel || intruderPartLabel || difficulty,
  );

  return (
    <section
      dir="rtl"
      aria-label="مقارنة صور القطعة الغريبة"
      className="mb-4 rounded-md border bg-muted/20 p-3 space-y-3"
      data-testid="odd-piece-compare-viewer"
    >
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h4 className="text-sm font-semibold">مقارنة قبل وبعد التعديل</h4>
          {hasBothDimensions && (
            <Badge
              variant="outline"
              className={
                dimensionsMatch
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-amber-500/50 bg-amber-500/15 text-amber-800 dark:text-amber-300"
              }
              data-testid="odd-piece-dimensions-badge"
              data-status={dimensionsMatch ? "match" : "mismatch"}
            >
              {dimensionsMatch
                ? `الأبعاد متطابقة (${origWidth}×${origHeight})`
                : `تفاوت في الأبعاد: الأصلية ${origWidth}×${origHeight} · المعدّلة ${modWidth}×${modHeight}`}
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {bothResolved && (
            <div
              role="group"
              aria-label="وضع المقارنة"
              className="flex flex-wrap items-center gap-1"
            >
              <Button
                type="button"
                size="sm"
                variant={mode === "slider" ? "default" : "outline"}
                aria-pressed={mode === "slider"}
                onClick={() => setMode("slider")}
                data-testid="odd-piece-mode-slider"
              >
                مقارنة بالسحب
              </Button>
              <Button
                type="button"
                size="sm"
                variant={mode === "toggle" ? "default" : "outline"}
                aria-pressed={mode === "toggle"}
                onClick={() => setMode("toggle")}
                data-testid="odd-piece-mode-toggle"
              >
                تبديل سريع
              </Button>
              <Button
                type="button"
                size="sm"
                variant={mode === "side-by-side" ? "default" : "outline"}
                aria-pressed={mode === "side-by-side"}
                onClick={() => setMode("side-by-side")}
                data-testid="odd-piece-mode-side-by-side"
              >
                جنباً إلى جنب
              </Button>
            </div>
          )}

          {hasHotspot && modifiedSrc && (
            <Button
              type="button"
              size="sm"
              variant={showHotspot ? "secondary" : "outline"}
              aria-pressed={showHotspot}
              onClick={() => setShowHotspot((current) => !current)}
              data-testid="odd-piece-hotspot-toggle"
            >
              {showHotspot ? "إخفاء منطقة التعديل" : "إظهار منطقة التعديل"}
            </Button>
          )}
        </div>
      </header>

      {hasSummaryPills && (
        <div
          className="flex flex-wrap items-center gap-1.5 text-xs"
          data-testid="odd-piece-summary-pills"
        >
          {targetVehicleLabel && (
            <Badge variant="secondary" data-testid="odd-piece-target-vehicle">
              المركبة الأساسية: {targetVehicleLabel}
            </Badge>
          )}
          {intruderVehicleLabel && (
            <Badge variant="outline" data-testid="odd-piece-intruder-vehicle">
              المركبة الدخيلة: {intruderVehicleLabel}
            </Badge>
          )}
          {intruderPartLabel && (
            <Badge variant="outline" data-testid="odd-piece-intruder-part">
              القطعة الدخيلة: {intruderPartLabel}
            </Badge>
          )}
          {difficulty && (
            <Badge variant="outline" data-testid="odd-piece-difficulty">
              الصعوبة: {DIFFICULTY_LABELS[difficulty] ?? difficulty}
            </Badge>
          )}
        </div>
      )}

      {bothResolved && originalSrc && modifiedSrc ? (
        <>
          {mode === "slider" && (
            <div className="space-y-2" data-testid="odd-piece-slider-view">
              <div className="relative w-full overflow-hidden rounded-md border bg-background select-none">
                {/* Modified image sets the native aspect ratio height */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={modifiedSrc}
                  alt="الصورة المعدّلة"
                  className="block w-full h-auto"
                  data-testid="odd-piece-modified-img"
                />
                {hasHotspot && showHotspot && (
                  <HotspotSvgOverlay points={polygon} secondary={secondaryPolygon} />
                )}
                <div
                  className="pointer-events-none absolute inset-0 overflow-hidden"
                  style={{ clipPath: `inset(0 ${100 - sliderPercent}% 0 0)` }}
                  data-testid="odd-piece-original-clip"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={originalSrc}
                    alt="الصورة الأصلية"
                    className="block w-full h-auto"
                    data-testid="odd-piece-original-img"
                  />
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_4px_rgba(0,0,0,0.65)]"
                  style={{ left: `${sliderPercent}%` }}
                />
                <span className="pointer-events-none absolute top-2 left-2 rounded bg-background/85 px-2 py-0.5 text-[11px] font-medium">
                  الصورة الأصلية
                </span>
                <span className="pointer-events-none absolute top-2 right-2 rounded bg-background/85 px-2 py-0.5 text-[11px] font-medium">
                  الصورة المعدّلة
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="text-muted-foreground">الصورة المعدّلة</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={sliderPercent}
                  onChange={(event) => setSliderPercent(Number(event.target.value))}
                  aria-label="نسبة مقارنة الصورة الأصلية والمعدّلة"
                  className="flex-1 accent-primary"
                  dir="ltr"
                  data-testid="odd-piece-slider-input"
                />
                <span className="text-muted-foreground">
                  الصورة الأصلية ({sliderPercent}%)
                </span>
              </div>
            </div>
          )}

          {mode === "toggle" && (
            <div className="space-y-2" data-testid="odd-piece-toggle-view">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  المعروضة حالياً:{" "}
                  {toggleView === "modified" ? "الصورة المعدّلة" : "الصورة الأصلية"}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setToggleView((current) =>
                      current === "modified" ? "original" : "modified",
                    )
                  }
                  data-testid="odd-piece-toggle-switch"
                >
                  {toggleView === "modified"
                    ? "عرض الصورة الأصلية"
                    : "عرض الصورة المعدّلة"}
                </Button>
              </div>
              <div className="relative w-full overflow-hidden rounded-md border bg-background">
                {toggleView === "modified" ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={modifiedSrc}
                      alt="الصورة المعدّلة"
                      className="block w-full h-auto"
                      data-testid="odd-piece-modified-img"
                    />
                    {hasHotspot && showHotspot && (
                      <HotspotSvgOverlay points={polygon} secondary={secondaryPolygon} />
                    )}
                  </>
                ) : (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={originalSrc}
                    alt="الصورة الأصلية"
                    className="block w-full h-auto"
                    data-testid="odd-piece-original-img"
                  />
                )}
              </div>
            </div>
          )}

          {mode === "side-by-side" && (
            <div
              className="grid gap-3 md:grid-cols-2"
              data-testid="odd-piece-side-by-side-view"
            >
              <figure className="space-y-1.5">
                <figcaption className="text-xs font-medium text-muted-foreground">
                  الصورة المعدّلة
                </figcaption>
                <div className="relative w-full overflow-hidden rounded-md border bg-background">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={modifiedSrc}
                    alt="الصورة المعدّلة"
                    className="block w-full h-auto"
                    data-testid="odd-piece-modified-img"
                  />
                  {hasHotspot && showHotspot && (
                    <HotspotSvgOverlay points={polygon} secondary={secondaryPolygon} />
                  )}
                </div>
              </figure>
              <figure className="space-y-1.5">
                <figcaption className="text-xs font-medium text-muted-foreground">
                  الصورة الأصلية
                </figcaption>
                <div className="relative w-full overflow-hidden rounded-md border bg-background">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={originalSrc}
                    alt="الصورة الأصلية"
                    className="block w-full h-auto"
                    data-testid="odd-piece-original-img"
                  />
                </div>
              </figure>
            </div>
          )}
        </>
      ) : (
        <div className="space-y-2" data-testid="odd-piece-single-preview">
          <p
            className="rounded-md bg-amber-500/10 p-2 text-xs text-amber-800 dark:text-amber-300"
            data-testid="odd-piece-missing-twin-note"
          >
            {modifiedSrc
              ? "الصورة الأصلية غير متوفرة بعد؛ تُعرض الصورة المعدّلة فقط حتى تكتمل المقارنة."
              : "الصورة المعدّلة غير متوفرة بعد؛ تُعرض الصورة الأصلية فقط حتى تكتمل المقارنة."}
          </p>
          <div className="relative w-full overflow-hidden rounded-md border bg-background">
            {modifiedSrc ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={modifiedSrc}
                  alt="الصورة المعدّلة"
                  className="block w-full h-auto"
                  data-testid="odd-piece-modified-img"
                />
                {hasHotspot && showHotspot && (
                  <HotspotSvgOverlay points={polygon} secondary={secondaryPolygon} />
                )}
              </>
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={originalSrc!}
                alt="الصورة الأصلية"
                className="block w-full h-auto"
                data-testid="odd-piece-original-img"
              />
            )}
          </div>
        </div>
      )}
    </section>
  );
}
