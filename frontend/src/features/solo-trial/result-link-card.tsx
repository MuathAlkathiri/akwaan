import { readFile } from "node:fs/promises";
import path from "node:path";
import { cardPicture, linkCard } from "@/lib/link-card";
import type { TrialResult } from "./rules";

/**
 * The 1200×630 preview of a result link. The words, the characters and the
 * light are three finished pictures (`link-card/`, drawn by
 * `scripts/make-brand-images.mjs`, because `next/og` cannot join Arabic
 * letters). Only the numbers are written here.
 */

const GOLD = "#efcf8e";
const CREAM = "#f7f4ed";
const INK = "#1b173b";

export async function resultLinkCard({
  winner,
  wins,
  score,
  max,
}: TrialResult): Promise<Response> {
  const picture = await cardPicture(
    readFile(
      path.join(
        process.cwd(),
        "src/features/solo-trial/link-card",
        `${!winner ? "draw" : winner === "player" ? "won" : "lost"}.png`,
      ),
    ),
  );
  const number = (
    value: number,
    {
      left,
      top,
      width,
      size,
    }: Record<"left" | "top" | "width" | "size", number>,
    color: string,
    justifyContent: "center" | "flex-start" | "flex-end" = "center",
  ) => (
    <div
      style={{
        position: "absolute",
        display: "flex",
        justifyContent,
        left,
        top,
        width,
        fontSize: size,
        lineHeight: 1,
        color,
      }}
    >
      {value}
    </div>
  );
  return linkCard(
    <div style={{ display: "flex", width: "100%", height: "100%" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={picture} alt="" width={1200} height={630} />
      {/* The player on the right, beside his own character. */}
      {number(
        wins.player,
        { left: 630, top: 240, width: 160, size: 190 },
        winner === "player" ? GOLD : CREAM,
      )}
      {number(
        wins.opponent,
        { left: 410, top: 240, width: 160, size: 190 },
        winner === "opponent" ? GOLD : CREAM,
      )}
      {number(
        score,
        { left: 654, top: 474, width: 170, size: 80 },
        INK,
        "flex-start",
      )}
      {number(
        max,
        { left: 390, top: 488, width: 150, size: 56 },
        INK,
        "flex-end",
      )}
    </div>,
  );
}
