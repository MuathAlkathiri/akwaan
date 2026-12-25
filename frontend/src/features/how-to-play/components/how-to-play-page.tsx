import { LookStage } from "@/components/look/look-stage";
import look from "@/components/look/look.module.css";
import { cn } from "@/lib/utils";
import { HowToPlayCta } from "./how-to-play-cta";
import { HowToPlayHero } from "./how-to-play-hero";
import { HowToPlaySteps } from "./how-to-play-steps";
import { HowToPlayWays } from "./how-to-play-ways";

/**
 * The How to Play walkthrough, on the look's charcoal page:
 * 1. The explainer video
 * 2. Four numbered steps
 * 3. Four "Ways to Play" scenes (in person, friends, remote, events)
 * 4. The primary action, back to choosing three Worlds
 */
export function HowToPlayPage() {
  return (
    <LookStage
      glow="transparent"
      className={cn(look.betweenBars, "flex-1")}
    >
      <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-14 px-4 pb-20 pt-7 sm:px-8 lg:gap-20 lg:pb-24 lg:pt-12">
        <HowToPlayHero />
        <HowToPlaySteps />
        <HowToPlayWays />
        <HowToPlayCta />
      </div>
    </LookStage>
  );
}
