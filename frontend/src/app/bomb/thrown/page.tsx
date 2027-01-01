import { BombPage } from "@/features/bomb/bomb-page";
import { bombMetadata } from "@/features/bomb/metadata";

export const metadata = bombMetadata("/bomb/thrown");

/**
 * What `/bomb?from=…` is served from (`next.config.js`), so that a friend's
 * link has a picture of its own while both pages stay static.
 */
export default function ThrownBomb() {
  return <BombPage />;
}
