"use client";

import { useEffect, useRef, useState } from "react";
import { getMediaUrl } from "@/lib/api/media-url";
import { cn } from "@/lib/utils";
import { hueRamp } from "../closest-colour";
import { loadImage } from "../match/result-card-image";

/** The two grey layers the server cuts from an approved picture. */
export interface ColourPartUrls {
  picture: string;
  /** The same picture with the asked part cut out. */
  cover: string;
}

interface ColourPartLayers {
  width: number;
  height: number;
  picture: Uint8ClampedArray;
  cover: Uint8ClampedArray;
}

/**
 * The picture with its asked part in the chosen hue, or all grey before one is
 * chosen. Worked out here rather than by a CSS blend: browsers differ on the
 * blends that keep a picture's light, and the phone's is the one that matters.
 */
export function colourPartPixels(
  { picture, cover }: Pick<ColourPartLayers, "picture" | "cover">,
  hue: number | null,
): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(picture);
  if (hue === null) return out;
  const ramp = hueRamp(hue);
  for (let i = 0; i < out.length; i += 4) {
    const covered = cover[i + 3]! / 255;
    if (covered === 1) continue;
    const light = picture[i]!;
    for (let k = 0; k < 3; k++)
      out[i + k] = light * covered + ramp[light * 3 + k]! * (1 - covered);
  }
  return out;
}

function readLayers(
  picture: HTMLImageElement,
  cover: HTMLImageElement,
): ColourPartLayers | null {
  const { naturalWidth: width, naturalHeight: height } = picture;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context || !width || !height) return null;
  const read = (image: HTMLImageElement) => {
    context.clearRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);
    return context.getImageData(0, 0, width, height).data;
  };
  try {
    return { width, height, picture: read(picture), cover: read(cover) };
  } catch {
    // A browser that will not hand the pixels over: the circle does the job.
    return null;
  }
}

/**
 * The layers once both are here. Null means «draw the circle»: the question
 * has none, they are still on their way, or they did not load.
 */
export function useColourPart(
  urls: ColourPartUrls | null | undefined,
): ColourPartLayers | null {
  const picture = getMediaUrl(urls?.picture);
  const cover = getMediaUrl(urls?.cover);
  const key = `${picture} ${cover}`;
  const [loaded, setLoaded] = useState<{
    key: string;
    layers: ColourPartLayers | null;
  }>();
  useEffect(() => {
    if (!picture || !cover) return;
    let current = true;
    void Promise.all([loadImage(picture, true), loadImage(cover, true)]).then(
      ([a, b]) => {
        if (current)
          setLoaded({ key, layers: a && b ? readLayers(a, b) : null });
      },
    );
    return () => {
      current = false;
    };
  }, [picture, cover, key]);
  return loaded?.key === key ? loaded.layers : null;
}

export function ColourPartPicture({
  part,
  hue,
  label,
  className,
}: {
  part: ColourPartLayers;
  hue: number | null;
  label: string;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    canvas.current
      ?.getContext("2d")
      ?.putImageData(
        new ImageData(colourPartPixels(part, hue), part.width, part.height),
        0,
        0,
      );
  }, [part, hue]);
  return (
    <canvas
      ref={canvas}
      width={part.width}
      height={part.height}
      role="img"
      aria-label={label}
      data-testid="closest-colour-part"
      data-hue={hue ?? ""}
      className={cn("block max-h-full max-w-full", className)}
    />
  );
}
