import { Fragment, type ReactNode } from "react";
import { BidiText, bidiSegments } from "@/components/akwaan/bidi-text";
import { LookTitle } from "@/components/look/look-title";
import look from "@/components/look/look.module.css";

/**
 * A title's last word, and what stands before it. A Latin or number run is
 * never split («FIFA World Cup 2022؟»): its words would swap places.
 */
export function splitKeyWord(text: string): [rest: string, mark: string] {
  const title = text.trim();
  const segments = bidiSegments(title);
  const isTail = (segment: { text: string }) =>
    /^[^\p{L}\p{N}]*$/u.test(segment.text);
  let from = segments.length - 1;
  while (from > 0 && isTail(segments[from]!)) from -= 1;
  const tail = segments
    .slice(from)
    .map((segment) => segment.text)
    .join("");
  let mark = segments[from]?.ltr ? tail : (tail.match(/\S+$/)?.[0] ?? tail);
  // A letter stuck to a number («2010م») is one word with it.
  const before = segments[from - 1];
  if (mark === tail && before?.ltr && !/\s$/.test(before.text)) {
    mark = before.text + mark;
  }
  return [title.slice(0, title.length - mark.length), mark];
}

/**
 * `BidiText` for words in the titles' face. That face draws «…» as one dot, so
 * the dots take the play face.
 */
export function TitleText({ children }: { children: string }) {
  if (!children.includes("…")) return <BidiText>{children}</BidiText>;
  return (
    <>
      {bidiSegments(children).map(({ text, ltr }, index) => {
        const words = text.split(/(…)/).map((part, at) =>
          part === "…" ? (
            <span key={at} className="font-play">
              …
            </span>
          ) : (
            part
          ),
        );
        return ltr ? (
          <span key={index} dir="ltr" style={{ unicodeBidi: "isolate" }}>
            {words}
          </span>
        ) : (
          <Fragment key={index}>{words}</Fragment>
        );
      })}
    </>
  );
}

/** `LookTitle` for a title that is one string: its last word is underlined. */
export function KeyWordTitle({
  text,
  as,
  className,
}: {
  text: string;
  as?: "h1" | "h2";
  className?: string;
}) {
  const [rest, mark] = splitKeyWord(text);
  return (
    <LookTitle
      {...(as ? { as } : {})}
      {...(className ? { className } : {})}
      mark={<TitleText>{mark}</TitleText>}
    >
      {rest ? <TitleText>{rest}</TitleText> : null}
    </LookTitle>
  );
}

/**
 * One word with the gold hand-drawn line under it, inside a bigger line that
 * `LookTitle` cannot hold: an outlined call («قدها» then «يا سارة!»).
 */
export function UnderlinedWord({
  children,
  tone = "gold",
}: {
  children: ReactNode;
  /** `inherit` keeps the line's own colour: only the drawn line is gold. */
  tone?: "gold" | "inherit";
}) {
  return (
    <span
      className={tone === "gold" ? "text-[color:var(--look-gold)]" : undefined}
    >
      <span className={look.mark}>
        {children}
        <svg
          viewBox="0 0 200 12"
          preserveAspectRatio="none"
          aria-hidden
          className={look.underline}
        >
          <path
            d="M3 8Q44 1 92 6T197 5"
            fill="none"
            stroke="var(--look-gold-deep)"
            strokeWidth="5"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </span>
    </span>
  );
}
