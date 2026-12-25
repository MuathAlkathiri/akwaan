import Link from "next/link";
import { LookTitle } from "@/components/look/look-title";
import { HowToPlayVideo } from "@/features/how-to-play/components/how-to-play-video";
import styles from "./worlds-home.module.css";

const STEPS = [
  {
    title: "اختاروا 3 عوالم",
    body: "والأحلى على شاشة كبيرة يشوفها الكل.",
  },
  { title: "الكل يدخل من جواله", body: "امسحوا الكود وانقسموا فريقين." },
  {
    title: "العبوا وشوفوا مين يفوز",
    body: "كل عالم فيه تحدي غير، والمعرفة لحالها ما تكفي.",
  },
];

/** «كيف تلعب»: the explainer video, and the three steps for who only reads. */
export function HomeHow() {
  return (
    <section id="how" aria-labelledby="how-title" className={styles.how}>
      <div id="how-title">
        <LookTitle as="h2" mark="تلعب" className={styles.heading}>
          كيف{" "}
        </LookTitle>
      </div>
      {/* The name opens the lead on purpose: it is what ties «أكوان» to
          playakwaan.com in a search result, rather than the bare domain. */}
      <p className={styles.lead}>
        <b>أكوان</b> لعبة تحديات جماعية للمّة، وكل عالم له تحديه الخاص. شاشة
        وحدة للكل، جوال لكل لاعب، وفريق ضد فريق.
      </p>
      <HowToPlayVideo className={styles.video} />
      <ol className={styles.steps}>
        {STEPS.map(({ title, body }) => (
          <li key={title}>
            <strong>{title}</strong>
            <span>{body}</span>
          </li>
        ))}
      </ol>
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
