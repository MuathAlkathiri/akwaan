export type SocialPlatformId = "tiktok" | "instagram" | "x" | "snapchat";

export interface SocialLink {
  id: SocialPlatformId;
  label: string;
  handle: string;
  href: string;
}

/**
 * Akwaan's public social channels.
 * Add Instagram, X, or Snapchat here once created and they appear automatically
 * in the footer and player-facing surfaces.
 */
export const SOCIAL_LINKS: SocialLink[] = [
  {
    id: "tiktok",
    label: "تيك توك",
    handle: "@akwaansa",
    href: "https://www.tiktok.com/@akwaansa",
  },
];

export const PRIMARY_SOCIAL_LINK = SOCIAL_LINKS[0];
