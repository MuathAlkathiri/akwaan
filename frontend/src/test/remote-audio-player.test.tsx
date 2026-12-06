import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { RemoteAudioPlayer } from "@/features/content-engine-review/remote-audio-player";

const WIKI =
  "https://static.wikia.nocookie.net/marvel-rivals/images/c/c5/Hela.ogg/revision/latest";

describe("RemoteAudioPlayer", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("fetches the clip without a referrer and plays it from memory", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      blob: async () => new Blob(["OggS"], { type: "application/ogg" }),
    }));
    vi.stubGlobal("fetch", fetchMock);
    Object.assign(URL, { createObjectURL: () => "blob:hela", revokeObjectURL: vi.fn() });
    render(<RemoteAudioPlayer src={WIKI} title="Hela.ogg" />);
    expect(document.querySelector("audio")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "اسمع Hela.ogg" }));
    await waitFor(() =>
      expect(screen.getByTestId("remote-audio")).toHaveAttribute("src", "blob:hela"),
    );
    expect(fetchMock).toHaveBeenCalledWith(WIKI, { referrerPolicy: "no-referrer" });
  });

  it("says so when the host answers with a picture instead of the clip", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        blob: async () => new Blob(["x"], { type: "image/jpeg" }),
      })),
    );
    render(<RemoteAudioPlayer src={WIKI} title="Hela.ogg" />);
    fireEvent.click(screen.getByRole("button", { name: "اسمع Hela.ogg" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("ما قدرنا نشغّل المقطع");
    expect(document.querySelector("audio")).toBeNull();
  });
});
