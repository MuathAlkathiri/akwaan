import Link from "next/link";
import { LookButton } from "@/components/look/look-button";
import { LookTitle } from "@/components/look/look-title";

/**
 * The close of the story: the same primary action the home hero offers, in the
 * same treatment.
 *
 * It routes to the Worlds picker on the home page — the real first move of a
 * Match — rather than jumping into setup, which has nothing to work with until
 * three Worlds have been chosen. This page opens no new way into a game.
 */
export function HowToPlayCta() {
  return (
    <section className="flex flex-col items-center gap-8 text-center">
      <LookTitle as="h2" mark="المنافسة؟" className="max-w-[760px]">
        جاهزين تجمعون أصحابكم وتبدأون{" "}
      </LookTitle>
      <LookButton
        asChild
        className="min-h-[62px] w-full max-w-[420px] rounded-[18px] px-12 text-[26px] sm:min-h-[72px] sm:w-auto"
      >
        <Link href="/#worlds">ابدأ اللعبة</Link>
      </LookButton>
    </section>
  );
}
