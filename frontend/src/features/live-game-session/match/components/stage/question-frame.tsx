"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactNode,
  useId,
} from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import look from "@/components/look/look.module.css";
import { LookStage } from "@/components/look/look-stage";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { BombPicture } from "../../../components/bomb-picture";
import { BombDial } from "./bomb-dial";
import styles from "./question-frame.module.css";
import { RingTimer } from "./ring-timer";
import { ChallengeTeamSlotContext, useStageGlow } from "./stage-context";
import { TeamMascot } from "./team-mascot";

/**
 * The one frame of every question on a player's phone.
 *
 * On top, the stage: the names and the score, then the question or the picture
 * it asks about. Under it, within the thumb's reach, the sheet: cream holds what
 * you choose or type, the navy tray holds the buttons that send it, and the
 * timer sits on the seam between the stage and the sheet. While the other side
 * is playing the sheet is one flat panel in *their* colour with their character;
 * that colour never means anything else.
 *
 * Every challenge fills these pieces; none draws its own frame. No line icons:
 * a button says what it does in words.
 */

export interface QuestionHeader {
  own: { name: string; slot: TeamSlot };
  other?: { name: string; slot: TeamSlot };
  score?: { own: number; other: number };
  /** The shell's small switches, one at each edge of the row. */
  start?: ReactNode;
  end?: ReactNode;
  /** One row under the names: a game on phones has its chat there. */
  strip?: ReactNode;
  /** The frame draws the header: the shell's own one steps aside until then. */
  claim: () => () => void;
}

const HeaderContext = createContext<QuestionHeader | undefined>(undefined);
export const QuestionHeaderProvider = HeaderContext.Provider;
export const useQuestionHeader = () => useContext(HeaderContext);

const TEAM_BASE: Record<TeamSlot, string> = {
  "1": "bg-team-1-base",
  "2": "bg-team-2-base",
};
const otherSlotOf = (slot: TeamSlot): TeamSlot => (slot === "1" ? "2" : "1");

/** The slot of whoever holds this phone; the first team in a preview. */
export function useOwnSlot(): TeamSlot {
  return useContext(ChallengeTeamSlotContext) ?? "1";
}
export function useRivalSlot(): TeamSlot {
  return otherSlotOf(useOwnSlot());
}

/** Below this share of the page, what is missing is the on-screen keyboard. */
const KEYBOARD_SHARE = 0.8;

/**
 * What the open keyboard leaves of the page. A phone's browser does not shrink
 * `100dvh` for its keyboard, so the frame takes the visible part itself and the
 * question stays in sight while its answer is typed.
 */
export function useKeyboardView({
  shrinks = false,
}: {
  /**
   * Measure against the tallest this page has been: some browsers (Firefox on
   * Android) shrink the page itself for the keyboard, and it then looks closed.
   */
  shrinks?: boolean;
} = {}) {
  const tallest = useRef({ width: 0, height: 0 });
  const [view, setView] = useState<{ top: number; height: number }>();
  const typing = useRef(false);
  const read = useCallback(() => {
    const visible = window.visualViewport;
    const page = tallest.current;
    if (page.width !== window.innerWidth) page.height = 0;
    page.width = window.innerWidth;
    page.height = Math.max(page.height, window.innerHeight);
    const full = shrinks ? page.height : window.innerHeight;
    setView((previous) => {
      const open =
        typing.current &&
        visible &&
        // Zoomed in by the player: a small view, and no keyboard.
        visible.scale < 1.05 &&
        visible.height < full * KEYBOARD_SHARE;
      if (!open) return undefined;
      const next = { top: visible.offsetTop, height: visible.height };
      return previous?.top === next.top && previous.height === next.height
        ? previous
        : next;
    });
  }, [shrinks]);
  // The page as it is before any keyboard.
  useEffect(read, [read]);
  useEffect(() => {
    const visible = window.visualViewport;
    visible?.addEventListener("resize", read);
    visible?.addEventListener("scroll", read);
    return () => {
      visible?.removeEventListener("resize", read);
      visible?.removeEventListener("scroll", read);
    };
  }, [read]);
  const onFocus = useCallback(
    (event: React.FocusEvent) => {
      typing.current =
        event.target instanceof HTMLInputElement &&
        event.target.type !== "range";
      read();
    },
    [read],
  );
  const onBlur = useCallback(() => {
    typing.current = false;
    read();
  }, [read]);
  return { view, onFocus, onBlur };
}

export function QuestionFrame({
  testId,
  children,
  className,
  keyboardShrinks = false,
  ...marks
}: {
  testId?: string;
  children: ReactNode;
  className?: string;
  /** See `useKeyboardView`. */
  keyboardShrinks?: boolean;
  [mark: `data-${string}`]: string | number | undefined;
}) {
  const own = useOwnSlot();
  const header = useContext(HeaderContext);
  const claim = header?.claim;
  // Before the paint, so the two headers are never seen together.
  useLayoutEffect(() => claim?.(), [claim]);
  const { view, onFocus, onBlur } = useKeyboardView({
    shrinks: keyboardShrinks,
  });
  return (
    <main
      {...marks}
      {...(testId ? { "data-testid": testId } : {})}
      {...(view ? { "data-keyboard": "open" } : {})}
      data-question-frame=""
      onFocus={onFocus}
      onBlur={onBlur}
      className={cn(styles.frame, "font-play", className)}
      style={
        {
          "--q-own": `hsl(var(--team-${own}-base))`,
          "--q-rival": `hsl(var(--team-${otherSlotOf(own)}-base))`,
          ...(view ? { top: view.top, height: view.height } : {}),
        } as CSSProperties
      }
    >
      {children}
    </main>
  );
}

function HeaderName({
  name,
  slot,
  end = false,
}: {
  name: string;
  slot: TeamSlot;
  end?: boolean;
}) {
  return (
    <span className={cn(styles.name, end && styles.nameEnd)}>
      <i aria-hidden className={TEAM_BASE[slot]} />
      <bdi>{name}</bdi>
    </span>
  );
}

function QuestionHeaderRow() {
  const header = useContext(HeaderContext);
  if (!header) return null;
  const { own, other, score, start, end, strip } = header;
  return (
    <>
    <header
      data-testid="question-header"
      {...(strip ? { "data-strip": "true" } : {})}
      className={styles.header}
    >
      {start}
      <HeaderName {...own} />
      {score && (
        <strong
          data-testid="phone-frame-score"
          className={cn(styles.score, "akwaan-numeral")}
        >
          {score.own} : {score.other}
        </strong>
      )}
      {other ? <HeaderName {...other} end /> : <span className={styles.name} />}
      {end}
    </header>
    {strip}
    </>
  );
}

/** The upper half: names, then the picture, then what is asked. */
export function QuestionStage({
  picture,
  board,
  children,
  className,
}: {
  /** What a finger works on, in place of the words: all the room, no scroll. */
  board?: ReactNode;
  /** The question's picture; the words then stand at its foot. */
  picture?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const glow = useStageGlow();
  return (
    <LookStage
      {...(glow ? { glow } : {})}
      data-testid="question-stage"
      data-picture={picture ? "true" : "false"}
      className={cn(styles.stage, className)}
    >
      <QuestionHeaderRow />
      {picture}
      {board ? (
        <div className={styles.board}>{board}</div>
      ) : (
        <div className={styles.middle}>{children}</div>
      )}
    </LookStage>
  );
}

/** Three sizes, by how much there is to read. */
export function promptSize(text: string): "short" | "medium" | "long" {
  return text.length > 80 ? "long" : text.length > 42 ? "medium" : "short";
}

export function QuestionPrompt({
  children,
  testId,
  size,
}: {
  children: string;
  testId?: string;
  size?: "short" | "medium" | "long";
}) {
  return (
    <h1
      {...(testId ? { "data-testid": testId } : {})}
      data-size={size ?? promptSize(children)}
      className={styles.prompt}
    >
      <BidiText>{children}</BidiText>
    </h1>
  );
}

/** A photo this wide loses a little of its sides; anything else loses none. */
const PHOTO_FROM = 1.2;
const isPhoto = (url: string) => /\.jpe?g(?:[?#]|$)/i.test(url);

/**
 * The picture a question asks about, edge to edge. A wide photo may lose a
 * narrow strip of each side; a tall one, a square, and anything drawn (a logo,
 * a card with writing) is shown whole over a blurred copy of itself, because a
 * crop could take the answer with it.
 */
export function QuestionPicture({
  url,
  alt,
  decoded,
  grey = false,
  testId,
  onLoad,
  onError,
}: {
  url: string;
  alt: string;
  decoded?: HTMLImageElement | undefined;
  /** In black and white, its blurred copy behind it too. */
  grey?: boolean;
  testId?: string;
  onLoad?: () => void;
  onError?: () => void;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState(() =>
    decoded?.naturalWidth ? decoded.naturalWidth / decoded.naturalHeight : 0,
  );
  const measure = useCallback(() => {
    const image = holder.current?.querySelector<HTMLImageElement>(
      "img[data-bomb-picture]",
    );
    if (image?.naturalWidth) setRatio(image.naturalWidth / image.naturalHeight);
    onLoad?.();
  }, [onLoad]);
  const fill = ratio >= PHOTO_FROM && isPhoto(url);
  return (
    <div
      ref={holder}
      data-testid="question-picture"
      data-fit={fill ? "fill" : "whole"}
      className={`${styles.picture} ${grey ? "grayscale" : ""}`}
      style={ratio ? ({ "--ratio": ratio } as CSSProperties) : undefined}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img aria-hidden alt="" src={url} className={styles.blurred} />
      <BombPicture
        url={url}
        alt={alt}
        decoded={decoded}
        className={styles.shown ?? ""}
        {...(testId ? { testId } : {})}
        onLoad={measure}
        {...(onError ? { onError } : {})}
      />
    </div>
  );
}

/** A picture the frame did not load itself (a canvas, a clip), shown whole. */
export function QuestionMedia({ children }: { children: ReactNode }) {
  return (
    <div
      data-testid="question-picture"
      data-fit="own"
      className={styles.picture}
    >
      {children}
    </div>
  );
}

/** The lower half. `mine` is cream, `theirs` the other side's own colour. */
export function QuestionSheet({
  tone = "mine",
  slot,
  host = false,
  timer,
  tray,
  children,
  className,
  testId = "question-sheet",
}: {
  tone?: "mine" | "theirs";
  /** Whose colour it is; the phone's rival by default. */
  slot?: TeamSlot;
  /** `theirs` is رائد's, the game's own character, and no team's. */
  host?: boolean;
  /** `SeamRing` or `SeamBomb`; it sits on the seam. */
  timer?: ReactNode;
  tray?: ReactNode;
  children?: ReactNode;
  className?: string;
  testId?: string;
}) {
  const rival = useRivalSlot();
  const theirs = tone === "theirs";
  return (
    <section
      data-testid={testId}
      data-tone={tone}
      data-timer={timer ? "true" : "false"}
      data-solo={children ? "false" : "true"}
      className={cn(
        styles.sheet,
        theirs ? (host ? styles.host : TEAM_BASE[slot ?? rival]) : look.light,
        className,
      )}
    >
      {timer && <div className={styles.seam}>{timer}</div>}
      {children && <div className={styles.zone}>{children}</div>}
      {tray}
    </section>
  );
}

/** The navy tray: the buttons that send what the cream holds. */
export function QuestionTray({
  children,
  hint,
}: {
  children: ReactNode;
  /** One line over the buttons. */
  hint?: ReactNode;
}) {
  return (
    <div data-testid="question-tray" className={styles.tray}>
      {hint && <p className={styles.hint}>{hint}</p>}
      {children}
    </div>
  );
}

/** The typed answer's box: a label with its input, and a small button if any. */
export function QuestionField({ children }: { children: ReactNode }) {
  return <div className={styles.field}>{children}</div>;
}

/** Two buttons beside each other; `narrow` keeps the first one small. */
export function QuestionPair({
  children,
  narrow = false,
  ...marks
}: {
  children: ReactNode;
  narrow?: boolean;
  [mark: `data-${string}`]: string | undefined;
}) {
  return (
    <div {...marks} className={cn(styles.pair, narrow && styles.pairNarrow)}>
      {children}
    </div>
  );
}

export function QuestionButton({
  tone = "gold",
  size = "big",
  note,
  children,
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: "gold" | "purple" | "ghost" | "white";
  /** `tall` for a choice of two, `yesno` for one word. */
  size?: "big" | "tall" | "yesno";
  /** What pressing it means, in small under it. */
  note?: ReactNode;
}) {
  const id = useId();
  return (
    <button
      type={type}
      // The note explains the button; it is not part of its name.
      {...(note
        ? { "aria-labelledby": `${id}l`, "aria-describedby": `${id}n` }
        : {})}
      {...props}
      data-tone={tone}
      data-size={size}
      className={cn(styles.button, className)}
    >
      <span id={`${id}l`} className={styles.label}>
        {children}
      </span>
      {note && <small id={`${id}n`}>{note}</small>}
    </button>
  );
}

/** The seconds left, on the seam. */
export function SeamRing({
  seconds,
  fraction,
  urgentFrom,
}: {
  seconds: number;
  fraction: number;
  urgentFrom?: number;
}) {
  return (
    <RingTimer
      seconds={seconds}
      fraction={fraction}
      size="seam"
      {...(urgentFrom !== undefined ? { urgentFrom } : {})}
    />
  );
}

/** «القنبلة»'s own clock, on the seam. */
export function SeamBomb(
  props: Omit<Parameters<typeof BombDial>[0], "size" | "className">,
) {
  return (
    <span data-seam="bomb" className={styles.bomb}>
      <BombDial {...props} size="fill" />
    </span>
  );
}

/** A side's character at the frame's own size. */
export function QuestionCharacter({
  slot,
  pose = "phone",
  size = "md",
}: {
  slot: TeamSlot;
  pose?: Parameters<typeof TeamMascot>[0]["pose"];
  size?: "sm" | "md" | "lg";
}) {
  return (
    <span aria-hidden data-size={size} className={styles.character}>
      <TeamMascot
        slot={slot}
        {...(pose ? { pose } : {})}
        className="size-full"
      />
    </span>
  );
}

export function QuestionTitle({
  children,
  testId,
  main = false,
}: {
  children: ReactNode;
  testId?: string;
  /** The screen's own heading, where the stage carries no question. */
  main?: boolean;
}) {
  const Heading = main ? "h1" : "h2";
  // The title face draws «…» as one dot; three full stops read as they should.
  const text =
    typeof children === "string" ? children.replace(/…/g, "...") : children;
  return (
    <Heading
      {...(testId ? { "data-testid": testId } : {})}
      className={styles.title}
    >
      {text}
    </Heading>
  );
}

export function QuestionLine({
  children,
  testId,
}: {
  children: ReactNode;
  testId?: string;
}) {
  return (
    <p {...(testId ? { "data-testid": testId } : {})} className={styles.line}>
      {children}
    </p>
  );
}

/** What the sheet says while the other side plays: their character and a line. */
export function QuestionWaiting({
  slot,
  title,
  titleTestId,
  main = false,
  character,
  children,
}: {
  slot: TeamSlot;
  title: ReactNode;
  titleTestId?: string;
  /** The stage above carries no question. */
  main?: boolean;
  /** The player's own avatar, in place of the team's character. */
  character?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <>
      {character ?? <QuestionCharacter slot={slot} />}
      <QuestionTitle
        main={main}
        {...(titleTestId ? { testId: titleTestId } : {})}
      >
        {title}
      </QuestionTitle>
      {children}
    </>
  );
}

export function QuestionTiles({
  children,
  single = false,
}: {
  children: ReactNode;
  single?: boolean;
}) {
  return (
    <div className={cn(styles.tiles, single && styles.tilesSingle)}>
      {children}
    </div>
  );
}

/** One fact of a result: a small label over what it was. */
export function QuestionTile({
  label,
  children,
  gold = false,
  number = false,
  testId,
  ...marks
}: {
  label: ReactNode;
  children: ReactNode;
  /** The right answer, and the winning count. */
  gold?: boolean;
  /** A count, in the big figures. */
  number?: boolean;
  testId?: string;
  [mark: `data-${string}`]: string | undefined;
}) {
  return (
    <div
      {...marks}
      {...(testId ? { "data-testid": testId } : {})}
      data-gold={gold ? "true" : "false"}
      data-number={number ? "true" : "false"}
      className={styles.tile}
    >
      <span>
        <bdi>{label}</bdi>
      </span>
      <strong>{children}</strong>
    </div>
  );
}

/** «+1», «من أفضل 5»: the verdict, stamped at an angle. */
export function QuestionStamp({
  tone = "right",
  children,
  className,
  testId,
  ...marks
}: {
  tone?: "right" | "wrong";
  children: ReactNode;
  className?: string;
  testId?: string;
  [mark: `data-${string}`]: string | undefined;
}) {
  return (
    <strong
      {...marks}
      {...(testId ? { "data-testid": testId } : {})}
      data-tone={tone}
      className={cn(styles.stamp, className)}
    >
      {children}
    </strong>
  );
}
