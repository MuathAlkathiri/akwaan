import { HowToPlayCta } from "./how-to-play-cta";
import { HowToPlayHero } from "./how-to-play-hero";
import { HowToPlaySteps } from "./how-to-play-steps";
import { HowToPlayWays } from "./how-to-play-ways";

/**
 * The How to Play walkthrough — inspired by Jackbox's scannable party-game
 * onboarding, built in Akwaan's own Arabic sticker identity:
 * 1. A bold 16:9 explainer stage (video/audio/interactive walkthrough)
 * 2. Four crisp numbered steps paired with a visual room guide
 * 3. Four "Ways to Play" scenario cards (in-person, friends, remote, events)
 * 4. The primary CTA back to choosing 3 Worlds
 */
export function HowToPlayPage() {
  return (
    <div className="relative z-10 mx-auto flex w-full max-w-[1180px] flex-col gap-16 px-4 pb-20 pt-2 sm:px-8 lg:gap-20 lg:pb-24">
      <HowToPlayHero />
      <HowToPlaySteps />
      <HowToPlayWays />
      <HowToPlayCta />
    </div>
  );
}
