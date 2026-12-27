"use client";

import { useEffect, useRef, useState } from "react";
import type { TeamSlot } from "@/lib/team-identity";
import { ERASER_BLOCKS_PER_ROUND } from "../match/eraser.presentation";
import { EraserBoard, type BoardHand } from "./eraser-board";
import { BLOCKS, SIZE } from "./eraser-canvas";
import {
  EraserPhonePage,
  RubberLeft,
  type PhoneTimer,
} from "./eraser-phone-parts";
import { blocksBetween, type Point } from "./eraser-tools";
import styles from "./eraser.module.css";
import type { EraserDrawing } from "./use-eraser-drawing";

const SEND_EVERY_MS = 60;
/** The room sees the eraser move this often; the server counts messages. */
const SHOW_EVERY_MS = 120;
/** Blocks one swipe may take. The server counts them; this only says so. */
const SWIPE_BLOCKS = 8;

const blockAt = ([x, y]: Point) =>
  Math.floor((y * BLOCKS) / SIZE) * BLOCKS + Math.floor((x * BLOCKS) / SIZE);

/**
 * The rival's phone: the word, their live drawing, and an eraser that takes
 * eight blocks a swipe and then rests. The server decides what was taken; this
 * only says where the finger went.
 */
export function EraserRivalPhone({
  drawing,
  word,
  slot,
  timer,
  elapsedMs,
}: {
  drawing: EraserDrawing;
  word: string;
  slot: TeamSlot;
  timer?: PhoneTimer;
  elapsedMs: number;
}) {
  const { client, rival, watch } = drawing;
  const [finger, setFinger] = useState<number | null>(null);
  const [taken, setTaken] = useState(0);
  const swipe = useRef<{
    id: number;
    last: Point;
    waiting: Set<number>;
    shown: number | null;
    shownAt: number;
  } | null>(null);
  const lastSwipe = useRef(-1);

  useEffect(
    () =>
      watch(({ applied }) => {
        const mine = applied.flatMap(({ op }) =>
          op[0] === "e" && op[1] === lastSwipe.current ? op[2] : [],
        );
        if (mine.length) setTaken((count) => count + mine.length);
      }),
    [watch],
  );

  useEffect(() => {
    const beat = window.setInterval(() => {
      const now = swipe.current;
      if (!now || !client) return;
      if (now.waiting.size) {
        client.erase(now.id, [...now.waiting].slice(0, 64));
        now.waiting.clear();
      }
      const block = blockAt(now.last);
      if (block !== now.shown && Date.now() - now.shownAt >= SHOW_EVERY_MS) {
        now.shown = block;
        now.shownAt = Date.now();
        client.at(block);
      }
    }, SEND_EVERY_MS);
    return () => window.clearInterval(beat);
  }, [client]);

  const left = rival?.left ?? ERASER_BLOCKS_PER_ROUND;
  const spent = finger !== null && taken >= SWIPE_BLOCKS;
  const restMs =
    (finger === null || spent) && rival?.restUntil != null
      ? rival.restUntil - elapsedMs
      : 0;
  // Resting is said, never enforced here: the clock that counts is the server's.
  const resting = left > 0 && restMs > 0;

  const hand: BoardHand = {
    down: (at) => {
      if (!client || left <= 0 || resting) return false;
      const id = client.nextSwipe();
      lastSwipe.current = id;
      setTaken(0);
      swipe.current = {
        id,
        last: at,
        waiting: new Set(blocksBetween(at, at)),
        shown: null,
        shownAt: 0,
      };
      setFinger(blockAt(at));
    },
    move: (at) => {
      const now = swipe.current;
      if (!now) return;
      for (const block of blocksBetween(now.last, at)) now.waiting.add(block);
      now.last = at;
      setFinger(blockAt(at));
    },
    up: () => {
      const now = swipe.current;
      swipe.current = null;
      setFinger(null);
      if (!now || !client) return;
      if (now.waiting.size) client.erase(now.id, [...now.waiting].slice(0, 64));
      client.lift(now.id);
      client.at(null);
    },
  };

  const line =
    left <= 0
      ? "خلصت الممحاة"
      : resting
        ? `الممحاة ترتاح ${Math.max(1, Math.ceil(restMs / 1000))}`
        : "امسحوا قبل ما يعرفونها";
  return (
    <EraserPhonePage
      testId="eraser-phone-rival"
      {...(timer ? { timer } : {})}
      title={word}
      line={line}
    >
      <div className={styles.fit}>
        <EraserBoard
          drawing={drawing}
          rivalSlot={slot}
          label="رسمة الخصم"
          rubber={finger}
          hand={hand}
          className={resting || left <= 0 ? "opacity-70" : undefined}
        />
      </div>
      <div
        data-testid="eraser-budget"
        className="flex h-[clamp(52px,8dvh,64px)] flex-none items-center gap-3.5 rounded-[18px] bg-white px-4 text-[18px] font-bold"
      >
        <span className="flex-none">باقي من الممحاة</span>
        <RubberLeft
          left={left}
          tint={`hsl(var(--team-${slot}-base))`}
          label="باقي"
        />
        <strong className="akwaan-numeral min-w-[1.4em] flex-none text-center text-[26px] font-extrabold [font-family:var(--look-number-font)]">
          {left}
        </strong>
      </div>
    </EraserPhonePage>
  );
}
