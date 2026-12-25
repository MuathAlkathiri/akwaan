import type { Metadata } from "next";
import { ownPage } from "@/lib/page-metadata";
import type { TrialPack } from "./pack";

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
