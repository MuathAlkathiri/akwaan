import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildJoinInvite,
  extractJoinCode,
  shareImageOrDownload,
  teamInLink,
} from "./share";

const input = {
  blob: new Blob(["x"], { type: "image/png" }),
  filename: "card.png",
  title: "أكوان",
  text: "غلبت مقمق",
};
const url = "https://playakwaan.com/try/games-1";

function browser(parts: {
  share?: ReturnType<typeof vi.fn>;
  files?: boolean;
  writeText?: ReturnType<typeof vi.fn>;
}) {
  vi.stubGlobal("navigator", {
    ...(parts.share ? { share: parts.share } : {}),
    canShare: () => parts.files === true,
    ...(parts.writeText ? { clipboard: { writeText: parts.writeText } } : {}),
  });
}

const download = () => {
  const click = vi
    .spyOn(HTMLAnchorElement.prototype, "click")
    .mockImplementation(() => undefined);
  URL.createObjectURL = vi.fn(() => "blob:x");
  URL.revokeObjectURL = vi.fn();
  return click;
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("sharing a picture", () => {
  it("still downloads where files cannot be shared, without a url", async () => {
    const click = download();
    browser({ share: vi.fn(), files: false });
    await expect(shareImageOrDownload(input)).resolves.toBe("downloaded");
    expect(click).toHaveBeenCalledTimes(1);
  });

  it("still shares the picture with its text alone, without a url", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    browser({ share, files: true });
    await expect(shareImageOrDownload(input)).resolves.toBe("shared");
    expect(share.mock.calls[0]![0]).toMatchObject({ text: "غلبت مقمق" });
  });

  it("sends the link on its own line with the picture", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    browser({ share, files: true });
    await expect(shareImageOrDownload({ ...input, url })).resolves.toBe(
      "shared",
    );
    expect(share.mock.calls[0]![0].text).toBe(`غلبت مقمق\n${url}`);
    expect(share.mock.calls[0]![0].files).toHaveLength(1);
  });

  it("shares the text and link, and downloads nothing, when it has a url", async () => {
    const click = download();
    const share = vi.fn().mockResolvedValue(undefined);
    browser({ share, files: false });
    await expect(shareImageOrDownload({ ...input, url })).resolves.toBe(
      "shared",
    );
    expect(share).toHaveBeenCalledWith({
      title: "أكوان",
      text: "غلبت مقمق",
      url,
    });
    expect(click).not.toHaveBeenCalled();
  });

  it("copies the text and link where nothing can be shared", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    browser({ writeText });
    await expect(shareImageOrDownload({ ...input, url })).resolves.toBe(
      "copied",
    );
    expect(writeText).toHaveBeenCalledWith(`غلبت مقمق\n${url}`);
  });
});

describe("the invite's team", () => {
  const TEAMS = [
    { id: "3f2a91bc-0c57-4c9e-8a53-0f6f6f0a1b2c", name: "أسود الشمال" },
    { id: "b70d44e1-93aa-4f0e-b1f7-5a0f3f8f9e10", name: "صقور الرياض" },
  ];
  const linkTo = (id?: string) => new URL(buildJoinInvite("YQ6WBTN", id).url);

  it("names no team unless asked to", () => {
    expect(linkTo().pathname).toBe("/join/live-session/YQ6WBTN");
    expect(linkTo().search).toBe("");
  });

  it("carries the team, and never its name", () => {
    for (const team of TEAMS) {
      const link = linkTo(team.id);
      expect(link.pathname).toBe("/join/live-session/YQ6WBTN");
      expect(teamInLink(link.searchParams.get("t"), TEAMS)).toBe(team);
      expect(decodeURIComponent(link.href)).not.toContain(team.name);
    }
  });

  it("still opens the same team after a rename", () => {
    const mark = linkTo(TEAMS[1].id).searchParams.get("t");
    const renamed = TEAMS.map((team) => ({ ...team, name: "اسم جديد" }));
    expect(teamInLink(mark, renamed)?.id).toBe(TEAMS[1].id);
  });

  it("stays as short as the QR of today", () => {
    // 62 bytes is the most a 33-square code holds at this correction level.
    const query = linkTo(TEAMS[0].id).search;
    expect(
      `https://playakwaan.com/join/live-session/YQ6WBTN${query}`.length,
    ).toBeLessThanOrEqual(62);
  });

  it.each([null, "", "3", "zzzzzz", "3f2a91ff"])(
    "reads no team from %j",
    (mark) => {
      expect(teamInLink(mark, TEAMS)).toBeUndefined();
    },
  );

  it("does not guess between two teams that begin alike", () => {
    const alike = [{ id: "3f2a91bc-1" }, { id: "3f2a91bc-2" }];
    expect(teamInLink("3f2a91", alike)).toBeUndefined();
  });

  it("leaves the code readable from a pasted team link", () => {
    expect(extractJoinCode(linkTo(TEAMS[0].id).href)).toBe("YQ6WBTN");
  });
});
