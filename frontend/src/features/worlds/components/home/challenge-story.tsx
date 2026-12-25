"use client";

import { useEffect, useRef, useState } from "react";
import { motionAllowed } from "../../utils/motion";
import { CHALLENGE_STORIES } from "./challenge-stories";
import { HomeScene } from "./home-scene";
import styles from "./home-all-challenges.module.css";

/**
 * How one challenge goes, in three drawn moments that follow each other. With
 * motion off it waits for a press. A challenge nobody has drawn yet shows its
 * name, never another one's story.
 */
export default function ChallengeStory({
  slug,
  name,
}: {
  slug: string;
  name: string;
}) {
  const beats = Object.prototype.hasOwnProperty.call(CHALLENGE_STORIES, slug)
    ? CHALLENGE_STORIES[slug]
    : undefined;
  const [at, setAt] = useState(0);
  const ref = useRef<HTMLButtonElement>(null);
  const count = beats?.length ?? 0;
  const stays = beats?.[at].stays;

  useEffect(() => {
    if (!stays || !motionAllowed()) return;
    const timer = window.setInterval(() => {
      const box = ref.current?.getBoundingClientRect();
      const seen =
        !document.hidden &&
        box &&
        box.bottom > 0 &&
        box.top < window.innerHeight;
      if (seen) setAt((now) => (now + 1) % count);
    }, stays);
    return () => window.clearInterval(timer);
  }, [stays, at, count]);

  if (!beats) return <strong className={styles.undrawn}>{name}</strong>;
  return (
    <>
      <button
        ref={ref}
        type="button"
        aria-label="المشهد التالي"
        onClick={() => setAt((at + 1) % count)}
        className={styles.scene}
      >
        <HomeScene key={at} scene={beats[at]} />
      </button>
      <p className={styles.caption}>
        <span aria-hidden="true">
          {beats.map((beat, index) => (
            <i key={beat.caption} data-on={index === at || undefined} />
          ))}
        </span>
        <b>{beats[at].caption}</b>
      </p>
    </>
  );
}
