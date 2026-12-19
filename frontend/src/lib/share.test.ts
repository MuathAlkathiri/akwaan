import { afterEach, describe, expect, it, vi } from "vitest";
import { shareImageOrDownload } from "./share";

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
