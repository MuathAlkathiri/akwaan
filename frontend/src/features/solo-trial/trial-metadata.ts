import type { Metadata } from "next";
import { ownPage } from "@/lib/page-metadata";
import type { TrialPack } from "./pack";
import { resultPath } from "./result-link";
import type { TrialResult } from "./rules";

/**
 * `app/try/opengraph-image.png`. Named here because a page that sets its own
 * `openGraph`, as each pack's page does, drops the picture of the folder above.
 */
const IMAGE = {
  url: "/try/opengraph-image.png",
  width: 1200,
  height: 630,
  alt: "تقدر على مقمق؟ 3 تحديات من أكوان، بدون تسجيل",
};

/** What a shared link says. Names أكوان and the dare, never what a pack is about. */
export function trialMetadata(
  pack: TrialPack,
  path = `/try/${pack.id}`,
): Metadata {
  const title = `تقدر على ${pack.opponent.name}؟`;
  const description = `جرّب لعبة أكوان مجانًا: ${pack.challenges.length} تحديات سريعة على جوالك ضد ${pack.opponent.name}، بدون تسجيل.`;
  return {
    title,
    ...ownPage(path, { title, description, image: IMAGE }),
  };
}

/**
 * A result link: its own picture, and out of search engines, which would find
 * one page of the same trial for every score. `robots.txt` leaves it open, or
 * X could not read the picture either.
 */
export function resultMetadata(pack: TrialPack, result: TrialResult): Metadata {
  const path = resultPath(pack.id, result);
  const { name } = pack.opponent;
  const { player, opponent } = result.wins;
  const outcome =
    result.winner === "player"
      ? `فوز على ${name} ${player}-${opponent}`
      : result.winner === "opponent"
        ? `${name} فاز ${opponent}-${player}`
        : `تعادل مع ${name}`;
  const title = `تقدر على ${name}؟`;
  const description = `${outcome}، والنتيجة ${result.score} من ${result.max}. جرّب نفس التحديات بدون تسجيل.`;
  return {
    title,
    ...ownPage(path, {
      title,
      description,
      image: {
        url: `${path}/card.png`,
        width: 1200,
        height: 630,
        alt: `${outcome}، ${result.score} من ${result.max}`,
      },
    }),
    robots: { index: false, follow: true },
  };
}
