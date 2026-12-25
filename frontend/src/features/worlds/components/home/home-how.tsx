import Link from "next/link";
import { LookTitle } from "@/components/look/look-title";
import { HowToPlayVideo } from "@/features/how-to-play/components/how-to-play-video";
import styles from "./worlds-home.module.css";

/**
 * «كيف تلعب»: the explainer video alone (owner, 2026-12-25). The steps in words
 * are on the How to Play page, one quiet link away.
 */
export function HomeHow() {
  return (
    <section id="how" aria-labelledby="how-title" className={styles.how}>
      <div id="how-title">
        <LookTitle as="h2" mark="تلعب" className={styles.heading}>
          كيف{" "}
        </LookTitle>
      </div>
      <HowToPlayVideo className={styles.video} />
      <Link
        href="/how-to-play"
        data-testid="hero-how-to-play"
        className={styles.textLink}
      >
        أول مرة تلعب؟ شوف كيف تلعب
      </Link>
    </section>
  );
}
