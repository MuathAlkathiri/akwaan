import { LookTitle } from "@/components/look/look-title";
import { HowToPlayVideo } from "./how-to-play-video";

/** The opening of How to Play: the title and the explainer video. */
export function HowToPlayHero() {
  return (
    <section className="flex flex-col items-center gap-7 text-center lg:gap-9">
      <LookTitle
        mark="أكوان؟"
        className="text-[clamp(40px,calc(5.2vw/var(--host-zoom,1)),72px)]"
      >
        كيف تلعب{" "}
      </LookTitle>
      <HowToPlayVideo className="max-w-[920px]" />
    </section>
  );
}
