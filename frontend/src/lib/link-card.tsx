import { readFile } from "node:fs/promises";
import path from "node:path";
import type { ReactElement } from "react";
import { ImageResponse } from "next/og";

/**
 * The 1200×630 preview of a result link. `next/og` cannot join Arabic letters,
 * so every word comes in a finished picture drawn by
 * `scripts/make-brand-images.mjs`, and only numbers are written here.
 */
export async function linkCard(card: ReactElement): Promise<Response> {
  const digits = await readFile(
    path.join(
      process.cwd(),
      "src/app/fonts/Changa/Changa-ExtraBold-digits.ttf",
    ),
  );
  return new ImageResponse(card, {
    width: 1200,
    height: 630,
    fonts: [{ name: "Changa", data: digits, weight: 800, style: "normal" }],
    headers: { "cache-control": "public, max-age=86400, s-maxage=604800" },
  });
}

/**
 * A finished picture, for an `<img>`. Each card names its own folder in full
 * where it reads it: with a folder worked out here, the build would pack all of
 * `src` beside the route.
 */
export const cardPicture = async (picture: Promise<Buffer>) =>
  `data:image/png;base64,${(await picture).toString("base64")}`;
