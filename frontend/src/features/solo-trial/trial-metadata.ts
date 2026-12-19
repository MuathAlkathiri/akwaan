import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site";
import type { TrialPack } from "./pack";

/**
 * `app/try/opengraph-image.png`. Named here because a page that sets its own
 * `openGraph`, as each pack's page does, drops the picture of the folder above.
 */
const IMAGE = {
  url: "/try/opengraph-image.png",
  width: 1200,
  height: 630,
  alt: "تقدر على معذه؟ 3 تحديات من أكوان، بدون تسجيل",
};

/** What a shared link says. Names the dare, never a game. */
export function trialMetadata(pack: TrialPack): Metadata {
  const title = `تقدر على ${pack.opponent.name}؟`;
  const description = `${pack.challenges.length} تحديات سريعة على جوالك، بدون تسجيل.`;
  const path = `/try/${pack.id}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "ar_SA",
      siteName: SITE_NAME,
      url: path,
      title,
      description,
      images: [IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [IMAGE],
    },
  };
}
