export type SocialPlatformId = "tiktok" | "instagram" | "x" | "snapchat";

export interface SocialLink {
  id: SocialPlatformId;
  label: string;
  handle: string;
  href: string;
}

/**
 * Akwaan's public social channels, all under one name.
 *
 * Anything added here appears in the footer, the World suggestion box, the
 * match-complete screen, the saved result card and the site's `sameAs`. It also
 * needs a mark in `social-icon.tsx` and, for the card, `social-marks.ts`.
 */
export const SOCIAL_LINKS: SocialLink[] = [
  {
    id: "tiktok",
    label: "تيك توك",
    handle: "@playakwaan",
    href: "https://www.tiktok.com/@playakwaan",
  },
  {
    id: "instagram",
    label: "إنستقرام",
    handle: "@playakwaan",
    href: "https://www.instagram.com/playakwaan/",
  },
  {
    id: "snapchat",
    label: "سناب شات",
    handle: "playakwaan",
    href: "https://www.snapchat.com/add/playakwaan",
  },
];

/** First in the list. Its handle stands for all of them where only one fits. */
export const PRIMARY_SOCIAL_LINK = SOCIAL_LINKS[0];
