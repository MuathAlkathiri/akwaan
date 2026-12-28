import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import type { ContentItem } from "@/features/world-management/types";
import {
  buildContentItemPayload,
  emptyContentItemForm,
  toContentItemForm,
} from "@/features/world-management/services/content-item-form.service";

const mocks = vi.hoisted(() => ({ upload: vi.fn(), toast: vi.fn() }));
vi.mock("@/components/ui/toast", () => ({ showToast: mocks.toast }));
vi.mock(
  "@/features/world-management/api/world-content.api",
  async (importOriginal) => ({
    ...(await importOriginal<object>()),
    uploadContentItemVideo: mocks.upload,
  }),
);

import { VideoClipFields } from "@/features/world-management/components/content-items/video-clip-fields";

const CLIP = "/uploads/clips/clip.mp4";

const stored = (over: Partial<ContentItem> = {}): ContentItem =>
  ({
    id: "item-1",
    scopeId: "scope-1",
    worldId: "world-1",
    prompt: { ar: "وش اسم الترند؟" },
    compatibleChallengeTypeIds: ["ryo"],
    media: { type: "video", assets: [{ url: CLIP, durationMs: 8_000 }] },
    answerPayload: { mode: "multiple_choice", options: [] },
    isReusableAcrossSessions: false,
    status: "draft",
    metadata: {
      familyKey: "trends",
      tags: ["ترند"],
      notes: "قديمة",
      mediaSourceUrl: "https://example.com/v/1",
    },
    ...over,
  }) as unknown as ContentItem;

describe("a content item with a video clip", () => {
  it("saves the clip with the length the server measured", () => {
    const values = {
      ...emptyContentItemForm("scope-1"),
      mediaType: "video" as const,
      mediaUrls: [CLIP],
      mediaDurationMs: 8_000,
    };
    expect(buildContentItemPayload(values)).toMatchObject({
      media: { type: "video", assets: [{ url: CLIP, durationMs: 8_000 }] },
    });
  });

  it("gives back what it does not show when an item is edited", () => {
    const form = toContentItemForm(stored());
    expect(form.mediaSourceUrl).toBe("https://example.com/v/1");
    const payload = buildContentItemPayload({ ...form, notes: "جديدة" });
    expect(payload).toMatchObject({
      media: { type: "video", assets: [{ url: CLIP, durationMs: 8_000 }] },
      metadata: {
        familyKey: "trends",
        tags: ["ترند"],
        notes: "جديدة",
        mediaSourceUrl: "https://example.com/v/1",
      },
    });
  });

  it("can clear the source link and the notes", () => {
    const payload = buildContentItemPayload({
      ...toContentItemForm(stored()),
      notes: "",
      mediaSourceUrl: " ",
    }) as { metadata: unknown };
    expect(payload.metadata).toEqual({ familyKey: "trends", tags: ["ترند"] });
  });

  it("sends no length or link with any other kind of media", () => {
    const payload = buildContentItemPayload({
      ...toContentItemForm(stored()),
      mediaType: "audio",
      mediaUrls: ["/uploads/a.mp3"],
    });
    expect(JSON.stringify(payload)).not.toMatch(/durationMs|mediaSourceUrl/);
  });
});

describe("the notes of a content item", () => {
  const picture = stored({
    media: { type: "image", assets: [{ url: "/uploads/a.webp" }] },
    metadata: {
      source: "engine",
      familyKey: "trends",
      subject: "ترند",
      entityId: "e-1",
      tags: ["ترند"],
      notes: "قديمة",
    },
  } as Partial<ContentItem>);
  const kept = {
    source: "engine",
    familyKey: "trends",
    subject: "ترند",
    entityId: "e-1",
    tags: ["ترند"],
  };
  const metadataAfter = (notes: string, item = picture) =>
    (
      buildContentItemPayload({ ...toContentItemForm(item), notes }) as {
        metadata?: unknown;
      }
    ).metadata;

  it.each([
    ["saved as they were", "قديمة", { ...kept, notes: "قديمة" }],
    ["changed", "جديدة", { ...kept, notes: "جديدة" }],
    ["cleared", "  ", kept],
  ])("keep every other key when %s", (_name, notes, expected) => {
    expect(metadataAfter(notes)).toEqual(expected);
  });

  it("can be cleared when they were all there was", () => {
    // The server replaces metadata whole, so nothing sent is nothing cleared.
    expect(metadataAfter("", { ...picture, metadata: { notes: "س" } })).toEqual(
      {},
    );
  });

  it("send nothing for a new item without them", () => {
    expect(
      buildContentItemPayload(emptyContentItemForm("scope-1")),
    ).not.toHaveProperty("metadata");
  });
});

describe("the clip fields", () => {
  beforeEach(() => {
    mocks.upload.mockReset();
    mocks.toast.mockReset();
  });

  function Fields({ url, durationMs }: { url?: string; durationMs?: number }) {
    const [value, setValue] = useState({
      url,
      durationMs,
      sourceUrl: "",
    });
    return (
      <>
        <VideoClipFields
          value={value}
          onChange={(next) => setValue({ ...value, ...next })}
        />
        <output data-testid="value">{JSON.stringify(value)}</output>
      </>
    );
  }
  const choose = (file: File) =>
    fireEvent.change(screen.getByLabelText("اختيار مقطع الفيديو"), {
      target: { files: [file] },
    });
  const mp4 = (bytes = 10) =>
    new File([new Uint8Array(bytes)], "clip.mp4", { type: "video/mp4" });
  const value = () =>
    JSON.parse(screen.getByTestId("value").textContent!) as object;

  it("uploads a clip and previews what was stored", async () => {
    mocks.upload.mockResolvedValue({ url: CLIP, durationMs: 7_600 });
    render(<Fields />);
    choose(mp4());
    await waitFor(() =>
      expect(value()).toMatchObject({ url: CLIP, durationMs: 7_600 }),
    );
    const preview = screen.getByTestId("video-clip-preview");
    expect(preview.getAttribute("src")).toContain("clip.mp4");
    expect(screen.getByText(/7[.,]6/)).toBeTruthy();
  });

  it("does not send a file over the limit", () => {
    render(<Fields />);
    choose(mp4(10 * 1024 * 1024 + 1));
    expect(mocks.upload).not.toHaveBeenCalled();
    expect(mocks.toast).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error" }),
    );
  });

  it.each([
    ["CLIP_TOO_LONG", "15 ثانية"],
    ["CLIP_VIDEO_CODEC", "H.264"],
    ["CLIP_AUDIO_REQUIRED", "بدون صوت"],
  ])("says in Arabic why the server refused: %s", async (code, words) => {
    mocks.upload.mockRejectedValue({ response: { data: { code } } });
    render(<Fields url={CLIP} durationMs={8_000} />);
    choose(mp4());
    await waitFor(() =>
      expect(mocks.toast).toHaveBeenCalledWith({
        type: "error",
        message: expect.stringContaining(words),
      }),
    );
    // The clip that was there is still there.
    expect(value()).toMatchObject({ url: CLIP, durationMs: 8_000 });
  });

  it("removes a clip, and keeps a source link for the Admin", () => {
    render(<Fields url={CLIP} durationMs={8_000} />);
    fireEvent.change(screen.getByLabelText(/رابط المصدر/), {
      target: { value: "https://example.com/v/2" },
    });
    fireEvent.click(screen.getByRole("button", { name: "إزالة" }));
    expect(value()).toEqual({ sourceUrl: "https://example.com/v/2" });
  });
});
