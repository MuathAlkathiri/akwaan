import { Instagram } from "lucide-react";
import type { SocialPlatformId } from "@/lib/social";
import { SOCIAL_MARKS } from "@/lib/social-marks";
import { cn } from "@/lib/utils";

/**
 * A platform's mark in the colour of the text around it. Decorative: the link
 * that holds it carries the name.
 */
export function SocialIcon({
  platform,
  className,
}: {
  platform: SocialPlatformId;
  className?: string;
}) {
  const classes = cn("size-4 shrink-0", className);
  if (platform === "instagram") {
    return <Instagram aria-hidden="true" className={classes} />;
  }
  const mark = SOCIAL_MARKS[platform];
  if (!mark) return null;
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn("fill-current", classes)}
    >
      <path d={mark.d} />
    </svg>
  );
}
