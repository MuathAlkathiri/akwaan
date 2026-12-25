"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { LookTitle } from "@/components/look/look-title";
import {
  challengeColour,
  worldTitle,
  type HomeChallenge,
} from "./home-challenges";
import { WorldPlanet } from "./world-planet";
import styles from "./home-all-challenges.module.css";

/** Far down the page and mostly drawings, so they come after everything. */
const ChallengeStory = dynamic(() => import("./challenge-story"), {
  ssr: false,
});

/** After a press the list scrolls to it; the scroll must not pick again. */
const PRESS_HOLD_MS = 1_200;

/**
 * «كل التحديات»: every challenge that can be played now, then those on their
 * way marked «قريب», and a short drawn story of the one being read. Scrolling down the list turns the stories.
 */
export function HomeAllChallenges({
  challenges,
}: {
  challenges: readonly HomeChallenge[];
}) {
  const [slug, setSlug] = useState(challenges[0]?.slug);
  const active =
    challenges.find((challenge) => challenge.slug === slug) ?? challenges[0];
  const listRef = useRef<HTMLOListElement>(null);
  const heldUntil = useRef(0);
  // The stories are only fetched once somebody is on the way to them.
  const [near, setNear] = useState(false);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      const box = list.getBoundingClientRect();
      if (box.bottom < 0 || box.top > window.innerHeight * 2) return;
      setNear(true);
      if (Date.now() < heldUntil.current || box.top > window.innerHeight)
        return;
      // On a phone the story covers the top half, so the eye reads lower.
      const line = window.innerHeight * (window.innerWidth > 900 ? 0.5 : 0.66);
      let best: { slug?: string; gap: number } = { gap: Infinity };
      for (const row of list.querySelectorAll<HTMLElement>("[data-slug]")) {
        const { top, height } = row.getBoundingClientRect();
        const gap = Math.abs(top + height / 2 - line);
        if (gap < best.gap) best = { slug: row.dataset.slug, gap };
      }
      if (best.slug) setSlug(best.slug);
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(read);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  if (!active) return null;
  return (
    <section
      id="challenges"
      aria-labelledby="challenges-title"
      data-testid="home-challenges"
      className={styles.section}
    >
      <div id="challenges-title">
        <LookTitle as="h2" mark="التحديات" className={styles.title}>
          كل{" "}
        </LookTitle>
      </div>
      <div className={styles.columns}>
        <div className={styles.viewer}>
          <div
            className={styles.panel}
            style={{ "--panel": challengeColour(active) } as CSSProperties}
          >
            {active.soon && (
              <em data-testid="story-soon" className={styles.soon}>
                قريب
              </em>
            )}
            {near && (
              <ChallengeStory
                key={active.slug}
                slug={active.slug}
                name={active.name}
              />
            )}
          </div>
        </div>
        <ol ref={listRef} className={styles.list}>
          {challenges.map((challenge) => (
            <li key={challenge.slug}>
              <button
                type="button"
                data-slug={challenge.slug}
                data-soon={challenge.soon}
                aria-current={challenge === active || undefined}
                onClick={() => {
                  heldUntil.current = Date.now() + PRESS_HOLD_MS;
                  setNear(true);
                  setSlug(challenge.slug);
                }}
                style={
                  { "--panel": challengeColour(challenge) } as CSSProperties
                }
              >
                {/* An announced World's own picture waits for its opening. */}
                {challenge.world && !challenge.soon ? (
                  <WorldPlanet
                    world={challenge.world}
                    className={styles.picture}
                  />
                ) : (
                  <i className={styles.picture} />
                )}
                <b>{challenge.name}</b>
                {challenge.soon && <em className={styles.soon}>قريب</em>}
                <span>
                  {challenge.world
                    ? worldTitle(challenge.world.name)
                    : "في كل العوالم"}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
