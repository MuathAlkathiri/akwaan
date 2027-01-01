"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BombDial,
  BombMark,
} from "@/features/live-game-session/match/components/stage/bomb-dial";
import { getMediaUrl } from "@/lib/api/media-url";
import { cn } from "@/lib/utils";
import { bombApi, bombCode, type Turn, type Verdict } from "../bomb.api";
import { sounds } from "../sound";
import styles from "../bomb.module.css";

const TOTAL = 7;
/** A picture slower than this may not come at all. */
const PICTURE_PATIENCE = 7000;
/** How long the end of a question waits for its whole picture. */
const WHOLE_PATIENCE = 500;
/** How long a skipped question stays once it is whole. */
const SKIPPED_LOOK = 700;
/** A tap this soon is the second half of the one that brought the question. */
const FIRST_LOOK = 0.4;

const pictureOf = ({ question }: Pick<Turn, "question">) =>
  question.imageUrl ? getMediaUrl(question.imageUrl) : "";

/** Fully drawn and ready, or false when it would not come. */
function loadPicture(
  url: string,
  patience = PICTURE_PATIENCE,
): Promise<boolean> {
  if (!url) return Promise.resolve(true);
  return new Promise((done) => {
    const picture = new Image();
    const timer = setTimeout(() => done(false), patience);
    const settle = (ok: boolean) => {
      clearTimeout(timer);
      done(ok);
    };
    picture.onload = () =>
      picture.decode
        ? picture.decode().then(
            () => settle(true),
            () => settle(true),
          )
        : settle(true);
    picture.onerror = () => settle(false);
    picture.src = url;
  });
}

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

export const isStill = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/**
 * One question and seven seconds. Nothing of the question is shown before its
 * clock runs, and the clock does not run before its picture is here.
 */
export function TurnScreen({
  turn: caught,
  secondsLeft,
  onVerdict,
  onFailed,
}: {
  turn: Turn;
  /** Back from a reload while the clock was running. */
  secondsLeft: number | null;
  onVerdict: (turnId: string, verdict: Verdict) => void;
  onFailed: (cause: unknown) => void;
}) {
  /** The caught one, or the one it was changed for. */
  const [turn, setTurn] = useState(caught);
  const { turnId, question, skipsLeft } = turn;
  const picture = pictureOf({ question });
  const [hasPicture, setHasPicture] = useState(!!picture);
  /** The picture with nothing taken off it, once the question is settled. */
  const [whole, setWhole] = useState<string | null>(null);
  /** Skipped, and standing still until its picture has been seen whole. */
  const [leaving, setLeaving] = useState(false);
  const isLeaving = useRef(false);
  const [slow, setSlow] = useState(false);
  /** When the clock ends, on this phone's own clock. */
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [left, setLeft] = useState(TOTAL);
  const [chosen, setChosen] = useState<string | null>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const answered = useRef(false);
  const alive = useRef(true);
  const section = useRef<HTMLElement>(null);
  const heard = useRef({ onVerdict, onFailed });
  heard.current = { onVerdict, onFailed };

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  /** Puts the whole picture in the asked one's place, if it comes in time. */
  const makeWhole = useCallback(async (address?: string | null) => {
    if (!address) return false;
    const url = getMediaUrl(address);
    const here = await loadPicture(url, WHOLE_PATIENCE);
    if (here && alive.current) setWhole(url);
    return here;
  }, []);

  /** Shows a question once all of it is here, and its clock runs from there. */
  const begin = useCallback(async (dealt: Turn, running: number | null) => {
    setSlow(false);
    const slowly = setTimeout(() => setSlow(true), 900);
    try {
      let now = dealt;
      let here = await loadPicture(pictureOf(now));
      if (!here) {
        // Before the clock another question can take its place; after it, the
        // same picture gets one more try.
        if (running === null) now = await bombApi.swap(now);
        here = await loadPicture(pictureOf(now));
      }
      if (!alive.current) return;
      setTurn(now);
      setHasPicture(here && !!pictureOf(now));
      const seconds = running ?? (await bombApi.start(now)).seconds ?? TOTAL;
      setLeft(seconds);
      setEndsAt(performance.now() + seconds * 1000);
    } catch (cause) {
      if (alive.current) heard.current.onFailed(cause);
    } finally {
      clearTimeout(slowly);
    }
  }, []);

  const began = useRef(false);
  useEffect(() => {
    if (began.current) return;
    began.current = true;
    void begin(caught, secondsLeft);
  }, [begin, caught, secondsLeft]);

  /** The page itself breaks: every piece drops off the screen. */
  const breakApart = useCallback(async () => {
    sounds.boom();
    const pieces =
      section.current?.querySelectorAll<HTMLElement>("[data-piece]");
    if (isStill() || !pieces?.[0]?.animate) return;
    const between = (from: number, to: number) =>
      from + Math.random() * (to - from);
    section.current?.setAttribute("data-boom", "");
    pieces.forEach((piece) =>
      piece.animate(
        [
          { transform: "none" },
          {
            transform: `translate(${between(-60, 60)}px,-40px) rotate(${between(-15, 15)}deg)`,
            offset: 0.15,
          },
          {
            transform: `translate(${between(-140, 140)}px,110vh) rotate(${between(-160, 160)}deg)`,
          },
        ],
        {
          duration: between(700, 1000),
          easing: "cubic-bezier(.5,0,.9,.6)",
          fill: "forwards",
        },
      ),
    );
    await new Promise((done) => setTimeout(done, 1050));
  }, []);

  const answer = useCallback(
    async (optionId: string | null) => {
      if (answered.current) return;
      answered.current = true;
      setChosen(optionId);
      try {
        const result = await bombApi.answer(turn, optionId);
        if (!alive.current) return;
        setVerdict(result);
        if (result.outcome === "survived") {
          sounds.right();
          await makeWhole(result.revealUrl);
          await pause(150);
          sounds.fling();
          await pause(600);
        } else {
          sounds.wrong();
          await makeWhole(result.revealUrl);
          await pause(700);
          if (alive.current) await breakApart();
        }
        if (alive.current) heard.current.onVerdict(turnId, result);
      } catch (cause) {
        if (alive.current) heard.current.onFailed(cause);
      }
    },
    [breakApart, makeWhole, turn, turnId],
  );

  const skip = async () => {
    if (answered.current || isLeaving.current || left > TOTAL - FIRST_LOOK)
      return;
    isLeaving.current = true;
    setLeaving(!!question.partial);
    // The clock stops here: the next question has one of its own.
    setEndsAt(null);
    try {
      const next = await bombApi.skip(turn);
      if (next.skippedRevealUrl) {
        // On its way while the skipped one is looked at.
        void loadPicture(pictureOf(next));
        if (await makeWhole(next.skippedRevealUrl)) await pause(SKIPPED_LOOK);
      }
      if (!alive.current) return;
      isLeaving.current = false;
      setLeaving(false);
      setWhole(null);
      await begin(next, null);
    } catch (cause) {
      if (!alive.current) return;
      // It came after the time was over: hear how the turn ended.
      if (bombCode(cause) === "BOMB_TURN_OVER") void answer(null);
      else heard.current.onFailed(cause);
    }
  };

  // A timer, not the drawing, ends it: a hidden page draws nothing.
  useEffect(() => {
    if (endsAt === null) return;
    let shown = -1;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      if (answered.current) return;
      const rest = Math.max(0, (endsAt - performance.now()) / 1000);
      setLeft(rest);
      const whole = Math.ceil(rest);
      if (whole !== shown && whole > 0) sounds.tick(whole <= 3);
      shown = whole;
      if (rest <= 0) void answer(null);
      else timer = setTimeout(tick, 80);
    };
    tick();
    return () => clearTimeout(timer);
  }, [endsAt, answer]);

  const running = endsAt !== null || leaving;
  const closed = chosen !== null || verdict !== null || leaving;
  const survived = verdict?.outcome === "survived";
  const dead = verdict?.outcome === "blew-up";
  const seconds = dead ? 0 : Math.ceil(left);
  return (
    <section
      ref={section}
      className={cn(styles.screen, styles.turn)}
      data-picture={hasPicture ? "" : undefined}
      data-running={running ? "" : undefined}
    >
      <div className={styles.middle} data-piece="">
        <div className={cn(styles.bomb, survived && styles.fling)}>
          {running ? (
            <BombDial
              size="fill"
              seconds={seconds}
              share={dead ? 0 : left / TOTAL}
              hurry={seconds <= 3}
              still={survived || leaving || (chosen !== null && !dead)}
            />
          ) : (
            <BombMark className={cn("size-full", styles.sway)} />
          )}
        </div>
      </div>
      {!running && (
        <p role="status" className={styles.wait}>
          {slow && (hasPicture ? "لحظة، الصورة تفتح" : "لحظة")}
        </p>
      )}
      {running && (
        <>
          {hasPicture && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={whole ?? picture}
              alt=""
              className={styles.picture}
              data-piece=""
            />
          )}
          <h1 className={styles.question} data-piece="">
            {question.prompt}
          </h1>
          <div
            className={styles.options}
            data-four={question.options.length === 4 ? "" : undefined}
          >
            {question.options.map(({ id, text }) => (
              <button
                key={id}
                type="button"
                // «SCAR-H» reads from the left.
                dir="auto"
                data-piece=""
                data-state={
                  verdict?.correctOptionId === id
                    ? "right"
                    : chosen === id
                      ? dead
                        ? "wrong"
                        : "chosen"
                      : undefined
                }
                aria-disabled={closed}
                onClick={() => {
                  if (!isLeaving.current) void answer(id);
                }}
              >
                {text}
              </button>
            ))}
          </div>
          {!!skipsLeft && (
            <button
              type="button"
              className={styles.skip}
              data-piece=""
              aria-disabled={closed}
              onClick={() => void skip()}
            >
              تخطي {skipsLeft}
            </button>
          )}
        </>
      )}
      <div className={styles.flash} aria-hidden />
    </section>
  );
}
