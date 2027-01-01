import { readFile } from "node:fs/promises";
import path from "node:path";
import { cardPicture, linkCard } from "@/lib/link-card";
import { cardText } from "./copy";
import { CARD_WORDS, PAD } from "./link-card/words";
import type { BombResult } from "./result-link";

/** The chip stays clear of the lower left corner: X writes the site there. */
const CHIP_ROOM = 560;

/** One line of ready words, the first on the right, in no more than `room`. */
function Words({
  kind,
  children,
  room = Infinity,
}: {
  kind: keyof typeof CARD_WORDS;
  children: string;
  room?: number;
}) {
  const words = children
    .split(" ")
    // A number's digits stand from left to right inside the line.
    .map((word) =>
      (/^\d+$/.test(word) ? [...word] : [word]).map(
        (part) => CARD_WORDS[kind][part]!,
      ),
    );
  const space = CARD_WORDS[kind][" "]!.width;
  const width =
    words.flat().reduce((sum, word) => sum + word.width, 0) +
    space * (words.length - 1);
  const scale = Math.min(1, room / width);
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "row-reverse",
        alignItems: "center",
        height: CARD_WORDS[kind][" "]!.height,
      }}
    >
      {words.map((parts, index) => (
        <div
          key={index}
          style={{ display: "flex", marginRight: index ? space * scale : 0 }}
        >
          {parts.map((part, at) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={at}
              src={part.src}
              alt=""
              width={(part.width + 2 * PAD) * scale}
              height={(part.height + 2 * PAD) * scale}
              style={{ margin: -PAD * scale }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

/** How a bomb ended, as the picture its link shows. */
export async function bombResultCard(result: BombResult): Promise<Response> {
  const { title, line, chip } = cardText(result);
  const survived = result.outcome === "survived";
  const art = await cardPicture(
    readFile(
      path.join(
        process.cwd(),
        "src/features/bomb/link-card",
        `${survived ? "bomb" : "fire"}.png`,
      ),
    ),
  );
  return linkCard(
    <div style={{ display: "flex", width: "100%", height: "100%" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={art} alt="" width={1200} height={630} />
      {survived && (
        <div
          style={{
            position: "absolute",
            left: 99,
            top: 263,
            width: 400,
            height: 200,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: result.count > 99 ? 136 : 190,
            lineHeight: 1,
            color: "#fff",
          }}
        >
          {result.count}
        </div>
      )}
      <div
        style={{
          position: "absolute",
          right: 70,
          top: 178,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-end",
        }}
      >
        <Words kind="title">{title}</Words>
        {line && (
          <div style={{ display: "flex", marginTop: 14 }}>
            <Words kind="line">{line}</Words>
          </div>
        )}
      </div>
      <div
        style={{
          position: "absolute",
          right: 70,
          bottom: 62,
          display: "flex",
          padding: "10px 34px 14px",
          borderRadius: 26,
          background: "#efcf8e",
        }}
      >
        <Words kind="chip" room={CHIP_ROOM}>
          {chip}
        </Words>
      </div>
    </div>,
  );
}
