import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { ALL_TRIAL_PACKS } from "@/features/solo-trial/packs";
import { SITE_URL } from "@/lib/site";

vi.mock("next/font/local", () => ({ default: () => ({ variable: "" }) }));

/**
 * Every page once told Google it was a copy of the home page, because the
 * layout carried a canonical and each page inherited it. The pages are found on
 * disk, so a new one without its own address fails here.
 */

interface PageModule {
  metadata?: Metadata;
  generateMetadata?: (props: {
    params: Promise<Record<string, string>>;
  }) => Promise<Metadata>;
}

const APP = path.resolve(__dirname, "../app");

const routes = readdirSync(APP, { recursive: true })
  .map(String)
  .filter((file) => path.basename(file) === "page.tsx")
  .map((file) => {
    const folder = path.dirname(file);
    return folder === "." ? "/" : `/${folder.split(path.sep).join("/")}`;
  });

const rule = [robots().rules].flat()[0];
const closed = [rule.disallow ?? []].flat();
const isClosed = (route: string) =>
  closed.some((prefix) => route === prefix || route.startsWith(`${prefix}/`));

/** Only a redirect into setup: it has no page for Google to keep. */
const REDIRECTS = ["/worlds/[worldId]"];
const PARAMS: Record<string, Record<string, string>[]> = {
  "/try/[packId]": ALL_TRIAL_PACKS.map((pack) => ({ packId: pack.id })),
  // One result stands for all of them.
  "/bomb/r/[result]": [{ result: "s-5" }],
  "/try/[packId]/r/[result]": [{ packId: "games-1", result: "2-1-78" }],
};

const load = (route: string): Promise<PageModule> =>
  import(/* @vite-ignore */ path.join(APP, route, "page.tsx"));

const publicPages = routes
  .filter((route) => !isClosed(route) && !REDIRECTS.includes(route))
  .flatMap((route) =>
    (PARAMS[route] ?? [{}]).map((params) => ({
      route,
      params,
      address: route.replace(/\[(\w+)\]/g, (_, name) => params[name] ?? ""),
    })),
  );

/** Written for searches that do not name the game. */
const SEARCH_PAGES = ["/group-games", "/guess-the-song", "/anime-quiz"];

const absolute = (url: unknown) =>
  new URL(String(url), SITE_URL).toString().replace(/\/$/, "");

describe("each public page's own address", () => {
  it("finds the public pages", () => {
    expect(publicPages.map((page) => page.address)).toEqual(
      expect.arrayContaining([
        "/",
        "/how-to-play",
        "/worlds",
        "/faq",
        "/shop",
        ...SEARCH_PAGES,
      ]),
    );
  });

  it.each(publicPages)(
    "$address says it is itself",
    async ({ route, params, address }) => {
      const page = await load(route);
      const metadata =
        page.metadata ??
        (await page.generateMetadata?.({ params: Promise.resolve(params) }));
      const own = absolute(address);
      expect(metadata?.alternates?.canonical).toBeDefined();
      expect(absolute(metadata?.alternates?.canonical)).toBe(own);
      expect(metadata?.openGraph?.url).toBeDefined();
      expect(absolute(metadata?.openGraph?.url)).toBe(own);
      // A page's own `openGraph` drops the picture of the folder above it.
      expect(metadata?.openGraph?.images).toBeTruthy();
      expect(metadata?.description).toBeTruthy();
    },
    // The first page to load brings most of the site with it.
    20_000,
  );

  it("gives no page an address or a robots value from the layout", async () => {
    const { metadata } = await import("@/app/layout");
    expect(metadata.alternates?.canonical).toBeUndefined();
    expect(metadata.openGraph?.url).toBeUndefined();
    // Next adds `noindex` to the 404 page by itself; a value here joins it.
    expect(metadata.robots).toBeUndefined();
  }, 20_000);

  it("gives the pages robots.txt closes no address", async () => {
    // A page may have a layout of its own, which would pass one down too.
    const layouts = closed
      .map((prefix) => path.join(APP, prefix, "layout.tsx"))
      .filter((file) => existsSync(file));
    const modules: PageModule[] = [
      ...(await Promise.all(routes.filter(isClosed).map(load))),
      ...(await Promise.all(
        layouts.map((file) => import(/* @vite-ignore */ file)),
      )),
    ];
    for (const { metadata } of modules)
      expect(metadata?.alternates?.canonical).toBeUndefined();
  }, 60_000);
});

describe("the search pages", () => {
  it.each(SEARCH_PAGES)(
    "%s names the site once in its title",
    async (route) => {
      const { metadata } = await load(route);
      // `absolute` keeps the layout's «| أكوان» off a title that has it.
      const { absolute: title } = metadata?.title as { absolute: string };
      expect(title.match(/أكوان/g)).toHaveLength(1);
    },
  );

  it("are in the sitemap", () => {
    expect(sitemap().map((entry) => entry.url)).toEqual(
      expect.arrayContaining(SEARCH_PAGES.map((path) => `${SITE_URL}${path}`)),
    );
  });
});

describe("the sitemap", () => {
  it("lists only open pages, and claims no date it does not know", () => {
    const own = publicPages.map((page) => absolute(page.address));
    for (const entry of sitemap()) {
      expect(own).toContain(absolute(entry.url));
      expect(entry.lastModified).toBeUndefined();
    }
  });
});
