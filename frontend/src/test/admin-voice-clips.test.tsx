import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ get: vi.fn(), delete: vi.fn() }));
vi.mock("@/lib/api/client", () => ({ default: api }));
vi.mock("@/features/world-management/hooks/use-world-content", () => ({
  useWorlds: () => ({ data: [{ id: "w1", name: "كرة القدم" }] }),
}));

import { clipFileName, clipSeconds } from "@/features/voice-clips/model";
import { VoiceClipsScreen } from "@/features/voice-clips/voice-clips-screen";

const clip = (patch: Record<string, unknown> = {}) => ({
  id: "clip-1",
  sessionId: "session-1",
  itemId: "item-1",
  prompt: "قلّد صوت المعلّق",
  worldId: "w1",
  scopeId: "s1",
  scopeName: "كأس العالم",
  score: 83,
  durationMs: 3400,
  mimeType: "audio/wav",
  consentAt: "2026-12-22T10:00:00.000Z",
  consentVersion: "2026-12-22",
  ...patch,
});

const screenWith = (clips: unknown[]) => {
  api.get.mockImplementation(async (url: string) =>
    url === "/admin/voice-clips"
      ? { data: { data: clips } }
      : { data: new Blob(["voice"], { type: "audio/wav" }) },
  );
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <VoiceClipsScreen />
    </QueryClientProvider>,
  );
};

describe("saved player voices", () => {
  const { createObjectURL, revokeObjectURL } = URL;

  beforeEach(() => {
    api.get.mockReset();
    api.delete.mockReset().mockResolvedValue({ data: {} });
    URL.createObjectURL = vi.fn(() => "blob:voice");
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
  });

  it("names a file after the question and its real format", () => {
    expect(clipFileName(clip())).toBe("akwaan-voice-2026-12-22-clip-1.wav");
    expect(clipFileName(clip({ mimeType: "audio/mp4" }))).toMatch(/\.m4a$/);
    expect(clipFileName(clip({ mimeType: "audio/webm;codecs=opus" }))).toMatch(/\.webm$/);
    expect(clipSeconds(3400)).toBe("3.4 ث");
    expect(clipSeconds(null)).toBe("—");
  });

  it("lists what was played, where, and the score", async () => {
    screenWith([clip(), clip({ id: "clip-2", score: null })]);
    const rows = await screen.findAllByTestId("voice-clip-question");
    expect(rows[0].textContent).toContain("قلّد صوت المعلّق");
    expect(rows[0].textContent).toContain("كرة القدم · كأس العالم");
    expect(screen.getByText("83%")).toBeInTheDocument();
    expect(screen.getByText("بدون نتيجة")).toBeInTheDocument();
  });

  it("fetches a voice only when asked to play it, as the signed-in admin", async () => {
    const { container } = screenWith([clip()]);
    const play = await screen.findByRole("button", { name: "شغّل" });
    expect(api.get).toHaveBeenCalledTimes(1);
    fireEvent.click(play);
    await waitFor(() =>
      expect(container.querySelector("audio")).toHaveAttribute("src", "blob:voice"),
    );
    expect(api.get).toHaveBeenLastCalledWith("/admin/voice-clips/clip-1/audio", {
      responseType: "blob",
    });
  });

  it("deletes only after the confirmation", async () => {
    screenWith([clip()]);
    fireEvent.click(await screen.findByRole("button", { name: "احذف" }));
    expect(api.delete).not.toHaveBeenCalled();
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "احذف نهائيًا" }));
    await waitFor(() =>
      expect(api.delete).toHaveBeenCalledWith("/admin/voice-clips/clip-1"),
    );
  });

  it("says when nobody has agreed yet, and when the list did not load", async () => {
    const { unmount } = screenWith([]);
    expect(await screen.findByText(/ما فيه أصوات محفوظة/)).toBeInTheDocument();
    unmount();
    api.get.mockRejectedValue(new Error("down"));
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <VoiceClipsScreen />
      </QueryClientProvider>,
    );
    expect(await screen.findByText("ما قدرنا نجيب الأصوات.")).toBeInTheDocument();
  });
});
