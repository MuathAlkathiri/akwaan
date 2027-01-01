import { describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";

vi.mock("@/features/solo-trial/trial-page", () => ({ TrialPage: () => null }));

const props = (result: string, packId = "games-1") => ({
  params: Promise.resolve({ packId, result }),
});

describe("a result link", () => {
  it("shows its own picture and stays out of search engines", async () => {
    const { generateMetadata } = await import(
      "@/app/try/[packId]/r/[result]/page"
    );
    const metadata = await generateMetadata(props("2-1-78"));
    for (const preview of [metadata.openGraph, metadata.twitter])
      expect(preview?.images).toEqual([
        {
          url: "/try/games-1/r/2-1-78/card.png",
          width: 1200,
          height: 630,
          alt: "فوز على مقمق 2-1، 78 من 100",
        },
      ]);
    expect(metadata.twitter).toMatchObject({ card: "summary_large_image" });
    expect(metadata.robots).toEqual({ index: false, follow: true });
    // Closed in robots.txt, X could not read the picture.
    expect(JSON.stringify(robots())).not.toContain("/try");
  });

  it("opens the trial itself when the code names no result", async () => {
    const { default: Page, generateMetadata } = await import(
      "@/app/try/[packId]/r/[result]/page"
    );
    expect(await generateMetadata(props("9-9-999"))).toEqual({});
    await expect(Page(props("9-9-999"))).rejects.toMatchObject({
      digest: expect.stringContaining(";/try/games-1;"),
    });
    await expect(Page(props("2-1-78", "nope"))).rejects.toMatchObject({
      digest: expect.stringContaining("404"),
    });
  });

  it("draws a picture of a real result only", async () => {
    const { GET } = await import(
      "@/app/try/[packId]/r/[result]/card.png/route"
    );
    const get = (result: string, packId?: string) =>
      GET(new Request("https://playakwaan.com"), props(result, packId));
    for (const code of ["2-1-78", "0-3-0", "1-1-100"]) {
      const response = await get(code);
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toBe("image/png");
      const file = Buffer.from(await response.arrayBuffer());
      expect([file.readUInt32BE(16), file.readUInt32BE(20)]).toEqual([
        1200, 630,
      ]);
      expect(file.length).toBeLessThan(600 * 1024);
    }
    expect((await get("2-1-101")).status).toBe(404);
    expect((await get("2-1-hello")).status).toBe(404);
    expect((await get("2-1-78", "nope")).status).toBe(404);
  }, 20_000);
});
