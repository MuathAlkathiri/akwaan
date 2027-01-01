"use client";

import { useEffect, useRef, useState } from "react";
import { BombMark } from "@/features/live-game-session/match/components/stage/bomb-dial";
import { buildWhatsAppUrl, shareOrCopy } from "@/lib/share";
import { bombApi, type ThrowState } from "../bomb.api";
import { linkText, whereLine } from "../copy";
import type { Followed } from "../phone";
import { isOver } from "../use-bomb";
import styles from "../bomb.module.css";
import { CopyButton, Ending, Line, type Bomb } from "./parts";
import { StarMap } from "./star-map";

const FIRST_LOOK = 3500;
const SLOWEST = 40_000;

/**
 * Asks how the throw is doing: every few seconds at first, then slower and
 * slower, and never while nobody is looking at the page.
 */
export function useFollow(
  state: ThrowState,
  onState: (state: ThrowState) => void,
) {
  const over = isOver(state);
  const { throwId } = state;
  const heard = useRef(onState);
  heard.current = onState;
  const hops = useRef(state.hops.length);
  useEffect(() => {
    if (over) return;
    let wait = FIRST_LOOK;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let alive = true;
    const look = async () => {
      timer = undefined;
      try {
        const next = await bombApi.thrown(throwId);
        if (!alive) return;
        // Something moved, so the next move may be close.
        if (next.hops.length !== hops.current) wait = FIRST_LOOK;
        hops.current = next.hops.length;
        heard.current(next);
        if (isOver(next)) return;
      } catch {
        // It is asked again, later than the last time.
      }
      if (!alive) return;
      wait = Math.min(SLOWEST, wait * 1.3);
      if (!document.hidden) timer = setTimeout(look, wait);
    };
    const seen = () => {
      clearTimeout(timer);
      if (!document.hidden) timer = setTimeout(look, 300);
    };
    if (!document.hidden) timer = setTimeout(look, wait);
    document.addEventListener("visibilitychange", seen);
    return () => {
      alive = false;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", seen);
    };
  }, [throwId, over]);
}

/** The bomb is out of these hands: a friend's link to send, or the sky. */
export function FollowScreen({
  bomb,
  followed,
  state,
}: {
  bomb: Bomb;
  followed: Followed;
  state: ThrowState;
}) {
  useFollow(state, bomb.follow);
  // Kept here, not in the map: a friend's first hop comes before the map does.
  const [arrived, setArrived] = useState(state.hops.length);
  const { showNews } = bomb;
  const over = isOver(state);
  // The map finishes the road before the end is told.
  const settled = arrived >= state.hops.length;
  useEffect(() => {
    if (!over || !settled) return;
    const timer = setTimeout(
      () => showNews(state),
      state.bomb.blewUp ? 2100 : 0,
    );
    return () => clearTimeout(timer);
  }, [over, settled, showNews, state]);

  if (state.state === "waiting" && followed.link)
    return <SendLink bomb={bomb} followed={followed} state={state} />;

  // Only the hops already drawn are told.
  const told: ThrowState = settled
    ? state
    : {
        ...state,
        state: "caught",
        hops: state.hops.slice(0, Math.max(1, arrived)),
        bomb: { ...state.bomb, blewUp: false },
      };
  return (
    <section className={styles.screen}>
      <h1>نجيت</h1>
      <p>
        <Line>{`رقمك ${followed.count}`}</Line>
      </p>
      <StarMap
        hops={state.hops}
        from={bomb.place}
        drawn={arrived}
        boom={state.bomb.blewUp && settled}
        onArrived={setArrived}
      />
      <p className={styles.where} aria-live="polite">
        {whereLine(told)}
      </p>
      <Ending
        bomb={bomb}
        outcome="survived"
        count={followed.count}
        again="quiet"
      />
    </section>
  );
}

function SendLink({
  bomb,
  followed,
  state,
}: {
  bomb: Bomb;
  followed: Followed;
  state: ThrowState;
}) {
  const [failed, setFailed] = useState(false);
  const url = `${window.location.origin}/bomb?from=${encodeURIComponent(followed.link!)}`;
  const text = linkText(followed.name);
  const canShare = typeof navigator.share === "function" && !failed;
  const whatsApp = buildWhatsAppUrl(`${text}\n${url}`);
  return (
    <section className={styles.screen}>
      <div className={styles.middle}>
        <div className={styles.bomb}>
          <BombMark className={`size-full ${styles.sway}`} />
        </div>
      </div>
      <h1>أرسلها لخويك</h1>
      <p className={styles.under}>القنبلة تنتظره هو بس</p>
      {canShare ? (
        <button
          type="button"
          className={styles.go}
          onClick={async () => {
            const outcome = await shareOrCopy({
              title: "قنبلة أكوان",
              text,
              url,
            });
            if (outcome === "copied" || outcome === "failed") setFailed(true);
          }}
        >
          أرسل القنبلة
        </button>
      ) : (
        <a className={styles.go} href={whatsApp} target="_blank" rel="noopener">
          أرسلها بالواتساب
        </a>
      )}
      <div className={styles.pair}>
        {canShare && (
          <a
            className={styles.second}
            href={whatsApp}
            target="_blank"
            rel="noopener"
          >
            واتساب
          </a>
        )}
        <CopyButton text={`${text}\n${url}`} />
      </div>
      <p className={styles.where} aria-live="polite">
        {whereLine(state)}
      </p>
      <Ending
        bomb={bomb}
        outcome="survived"
        count={followed.count}
        again="quiet"
        beside
      />
    </section>
  );
}
