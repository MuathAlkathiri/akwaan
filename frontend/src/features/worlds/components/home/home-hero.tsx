"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { LookButton } from "@/components/look/look-button";
import { LookTitle } from "@/components/look/look-title";
import { trackEvent } from "@/lib/analytics";
import { motionAllowed } from "../../utils/motion";
import { worldTitle, type HomeChallenge } from "./home-challenges";
import { HERO_SCENES } from "./hero-scenes";
import { HomeScene } from "./home-scene";
import { WorldPlanet } from "./world-planet";
import styles from "./home-hero.module.css";

/** How long each challenge stays on the television. */
const SCENE_MS = 4_600;

/** The order the television plays them in: the easiest to grasp first. */
const SCENE_ORDER = Object.keys(HERO_SCENES);

/**
 * The top of the home page: what the game is, one main thing to press, and a
 * television that plays a moment of each challenge that can be played today.
 *
 * The television only replays our own drawings. It is given the challenges and
 * asks the server for nothing.
 */
export function HomeHero({
  challenges,
  disabled,
  onPlayNow,
  miniOpen = false,
  joinHere = false,
  onJoin,
}: {
  challenges: readonly HomeChallenge[];
  disabled: boolean;
  onPlayNow: () => void;
  /** The two-phone game is open, so its button stands beside the main one. */
  miniOpen?: boolean;
  /**
   * Signed in on a small phone, the header keeps «ادخل بكود» in its menu, so
   * the way to the code box stands here. Anywhere else it would say it twice.
   */
  joinHere?: boolean;
  /** Opens the room-code box. */
  onJoin?: () => void;
}) {
  return (
    <section data-testid="home-hero-band" className={styles.hero}>
      <div className={styles.words}>
        <LookTitle mark="ثانية" className={styles.title}>
          كل جولة <br />
          لعبة{" "}
        </LookTitle>
        <p className={styles.sub}>شاشة وحدة، وكل واحد بجواله</p>
        <div className={styles.actions}>
          <LookButton
            id="hero-play-now"
            data-testid="hero-play-now"
            disabled={disabled}
            onClick={onPlayNow}
            className={styles.play}
          >
            العب الحين
          </LookButton>
          {miniOpen && (
            <LookButton asChild tone="cream" className={styles.mini}>
              <Link href="/mini" data-testid="hero-mini">
                العب ضد خويك
              </Link>
            </LookButton>
          )}
        </div>
      </div>
      <div data-testid="hero-more" className={styles.more}>
        {joinHere && (
          <button
            type="button"
            data-testid="hero-join-code-trigger"
            onClick={onJoin}
            className="min-[520px]:hidden"
          >
            ادخل للغرفة
          </button>
        )}
        {/* One player against «مقمق», no account. */}
        <Link
          href="/try"
          title="تجربة لحالك، بدون تسجيل"
          data-testid="hero-solo-trial"
          onClick={() => trackEvent("demo_cta_click")}
          // A middle click opens a new tab without firing `click`.
          onAuxClick={(event) => {
            if (event.button === 1) trackEvent("demo_cta_click");
          }}
        >
          العب ضد مقمق
        </Link>
        <a href="#worlds" data-testid="hero-customise">
          أو اختر عوالمك بنفسك
        </a>
      </div>
      <Television challenges={challenges} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/home/sofa.webp"
        alt=""
        width={1300}
        height={703}
        draggable={false}
        className={styles.sofa}
      />
    </section>
  );
}

function Television({ challenges }: { challenges: readonly HomeChallenge[] }) {
  const drawn = useMemo(
    () =>
      challenges
        .filter(({ slug }) => SCENE_ORDER.includes(slug))
        .sort(
          (a, b) => SCENE_ORDER.indexOf(a.slug) - SCENE_ORDER.indexOf(b.slug),
        ),
    [challenges],
  );
  // By name, not by place: Worlds arriving late add scenes round the one on
  // screen without changing it.
  const [slug, setSlug] = useState(SCENE_ORDER[0]);
  const at = Math.max(
    0,
    drawn.findIndex((challenge) => challenge.slug === slug),
  );
  const challenge = drawn[at];
  const following = drawn[(at + 1) % drawn.length]?.slug;
  const screenRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(screenRef);

  useEffect(() => {
    if (!visible || !following || !motionAllowed()) return;
    const timer = window.setTimeout(() => setSlug(following), SCENE_MS);
    return () => window.clearTimeout(timer);
  }, [visible, following]);

  if (!challenge) return null;
  const { world } = challenge;
  return (
    <div
      ref={screenRef}
      data-testid="hero-scene"
      data-challenge={challenge.slug}
      className={styles.tv}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/home/tv.webp"
        alt=""
        width={910}
        height={840}
        fetchPriority="high"
        draggable={false}
      />
      <div className={styles.screen}>
        <HomeScene key={challenge.slug} scene={HERO_SCENES[challenge.slug]} />
      </div>
      <p className={styles.console}>
        <b key={challenge.slug}>{challenge.name}</b>
        <small>
          {at + 1} من {drawn.length}
        </small>
        <span>
          {world && <WorldPlanet world={world} className={styles.pictured} />}
          {world ? `خاص ب${worldTitle(world.name)}` : "في كل العوالم"}
        </span>
      </p>
      <button
        type="button"
        aria-label="التحدي التالي"
        className={styles.next}
        onClick={() => following && setSlug(following)}
      />
    </div>
  );
}

/** Whether the element is on a visible page and inside the window. */
function useOnScreen(ref: React.RefObject<HTMLElement | null>): boolean {
  const [inside, setInside] = useState(true);
  const [shown, setShown] = useState(true);
  useEffect(() => {
    const read = () => setShown(!document.hidden);
    document.addEventListener("visibilitychange", read);
    const element = ref.current;
    const observer =
      element && typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(([entry]) => setInside(entry.isIntersecting))
        : undefined;
    if (element) observer?.observe(element);
    return () => {
      document.removeEventListener("visibilitychange", read);
      observer?.disconnect();
    };
  }, [ref]);
  return inside && shown;
}
