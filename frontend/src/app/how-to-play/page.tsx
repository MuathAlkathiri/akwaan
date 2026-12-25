import { HowToPlayPage } from "@/features/how-to-play";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata("/how-to-play");

export default function HowToPlay() {
  return <HowToPlayPage />;
}
