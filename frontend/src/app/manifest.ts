import type { MetadataRoute } from "next";
import {
  SITE_BACKGROUND_COLOR,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_SHORT_NAME,
  SITE_THEME_COLOR,
} from "@/lib/site";

/**
 * What a phone reads to put أكوان on its home screen. No orientation is set:
 * the same site runs on laptops and TVs. No service worker either: the game
 * needs the network, and a cached old build would break a live Match.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    start_url: "/",
    scope: "/",
    name: SITE_NAME,
    short_name: SITE_SHORT_NAME,
    description: SITE_DESCRIPTION,
    lang: "ar",
    dir: "rtl",
    display: "standalone",
    theme_color: SITE_THEME_COLOR,
    background_color: SITE_BACKGROUND_COLOR,
    icons: [
      { src: "/brand/icon-192.png?v=4", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png?v=4", sizes: "512x512", type: "image/png" },
      {
        src: "/brand/icon-maskable-512.png?v=4",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
