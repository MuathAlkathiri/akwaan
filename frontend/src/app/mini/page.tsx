import type { Metadata } from "next";
import { MiniMatchStart } from "@/features/mini-match/mini-match-start";
import { SITE_IMAGE, ownPage } from "@/lib/page-metadata";

const title = "العب ضد خويك";

export const metadata: Metadata = {
  title,
  ...ownPage("/mini", {
    title,
    description: "ترسل له الرابط وتلعبون الحين",
    image: SITE_IMAGE,
  }),
  // Not linked from anywhere yet, and kept out of search until it is.
  robots: { index: false, follow: false },
};

export default function MiniMatchPage() {
  return <MiniMatchStart />;
}
