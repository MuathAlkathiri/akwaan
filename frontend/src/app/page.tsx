import { siteStructuredData, websiteStructuredData } from "@/lib/site";
import { WorldsHome } from "@/features/worlds";
import {
  miniOpenForFirstHtml,
  worldsForFirstHtml,
} from "@/features/worlds/api/server-catalog";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata("/");

// Also when the API was down at the build, so its Worlds arrive after it.
export const revalidate = 300;

/**
 * Worlds are the product, so the home page is the World browser for everyone.
 * The admin control panel lives at /admin.
 *
 * The two JSON-LD blocks are what tell a search engine which أكوان this is:
 * a game, not the children's toy shop that shares the Arabic name. See
 * `lib/site.ts`.
 */
export default async function Home() {
  const [firstWorlds, miniOpen] = await Promise.all([
    worldsForFirstHtml(),
    miniOpenForFirstHtml(),
  ]);
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(siteStructuredData()),
        }}
      />
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(websiteStructuredData()),
        }}
      />
      <WorldsHome firstWorlds={firstWorlds} miniOpen={miniOpen} />
    </>
  );
}
