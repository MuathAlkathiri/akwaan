import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as api from "@/features/content-engine-review/api";
import { MediaLibraryPanel } from "@/features/content-engine-review/media-library-panel";
import type {
  MediaLibraryEntry,
  MediaLibrarySuggestion,
  PlayerFacesCatalog,
} from "@/features/content-engine-review/types";

const catalog = (ronaldoHasFace = false): PlayerFacesCatalog => ({
  total: 3,
  withFace: ronaldoHasFace ? 2 : 1,
  players: [
    {
      latin: "Ronaldo",
      ar: "رونالدو",
      teams: ["البرازيل"],
      neededFor: ["2002-final"],
      hasFace: ronaldoHasFace,
      assetUrl: ronaldoHasFace ? "/uploads/ronaldo.png" : null,
    },
    {
      latin: null,
      ar: "زيدان",
      teams: ["فرنسا"],
      neededFor: ["2006-final"],
      hasFace: false,
      assetUrl: null,
    },
    {
      latin: "Kaká",
      ar: "كاكا",
      teams: ["البرازيل"],
      neededFor: ["world-cup-squads"],
      hasFace: true,
      assetUrl: "/uploads/kaka.png",
    },
  ],
});

const uploadedEntry: MediaLibraryEntry = {
  id: "face-1",
  name: "رونالدو",
  nameAr: "رونالدو",
  aliases: [],
  kind: "person",
  asset: { url: "/uploads/ronaldo.png", mimetype: "image/png", width: 200, height: 200, sha256: "a" },
  createdByEmail: "admin@example.test",
  createdAt: null,
};


/** The row for one player, so a button press cannot land on another's. */
const rowOf = (name: string) =>
  screen
    .getAllByTestId("player-face-row")
    .find((row) => row.textContent?.includes(name))!;

function renderPanel() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MediaLibraryPanel />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "وجوه اللاعبين" }));
}

describe("player faces in the media library", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(api, "listMediaLibrary").mockResolvedValue([]);
  });

  it("shows coverage with Western numerals and missing players by default", async () => {
    vi.spyOn(api, "listPlayerFaces").mockResolvedValue(catalog());
    renderPanel();

    expect(await screen.findByTestId("player-faces-progress")).toHaveTextContent("1 من 3");
    expect(screen.getByRole("checkbox", { name: "اعرض الناقص فقط" })).toBeChecked();
    expect(screen.getByText("رونالدو")).toBeInTheDocument();
    expect(screen.getByText("Ronaldo")).toBeInTheDocument();
    expect(screen.getByText("زيدان")).toBeInTheDocument();
    expect(screen.queryByText("كاكا")).toBeNull();
  });

  it("filters by team and can reveal players who already have a face", async () => {
    vi.spyOn(api, "listPlayerFaces").mockResolvedValue(catalog());
    renderPanel();
    await screen.findByText("رونالدو");

    fireEvent.change(screen.getByRole("combobox", { name: "المنتخب أو النادي" }), {
      target: { value: "البرازيل" },
    });
    expect(screen.queryByText("زيدان")).toBeNull();
    fireEvent.click(screen.getByRole("checkbox", { name: "اعرض الناقص فقط" }));
    expect(screen.getByText("كاكا")).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "البرازيل" })).getAllByTestId("player-face-row")).toHaveLength(2);
  });

  it("uploads one selected face under the exact Arabic key and updates the row", async () => {
    vi.spyOn(api, "listPlayerFaces")
      .mockResolvedValueOnce(catalog())
      .mockResolvedValue(catalog(true));
    const add = vi.spyOn(api, "addMediaLibraryEntry").mockResolvedValue(uploadedEntry);
    renderPanel();
    await screen.findByText("رونالدو");

    const file = new File(["image"], "ronaldo.png", { type: "image/png" });
    fireEvent.change(screen.getByLabelText("ارفع صورة لـ رونالدو"), { target: { files: [file] } });
    await waitFor(() => expect(add).toHaveBeenCalledWith(
      { name: "رونالدو", nameAr: "رونالدو", kind: "person" },
      file,
      { preserveNames: true },
    ));
    expect(await screen.findByTestId("player-faces-progress")).toHaveTextContent("2 من 3");
    expect(screen.queryByText("رونالدو")).toBeNull();
  });

  it("shows the server's reason when a face upload is rejected", async () => {
    vi.spyOn(api, "listPlayerFaces").mockResolvedValue(catalog());
    vi.spyOn(api, "addMediaLibraryEntry").mockRejectedValue({
      response: { status: 413, data: { message: "الصورة أكبر من 5 ميجا" } },
    });
    renderPanel();
    await screen.findByText("رونالدو");

    fireEvent.change(screen.getByLabelText("ارفع صورة لـ رونالدو"), {
      target: { files: [new File(["too large"], "face.png", { type: "image/png" })] },
    });
    expect(await screen.findByRole("alert")).toHaveTextContent("الصورة أكبر من 5 ميجا");
    expect(screen.getByText("رونالدو")).toBeInTheDocument();
  });
});

/**
 * Suggesting a face instead of hunting for one.
 *
 * Thirty-three faces finish every lineup we hold. The engine already searched
 * the licensed providers for its القنبلة pictures; this panel is where that
 * same search reaches the library, and the licence has to be on screen before
 * anything is stored.
 */
describe("suggesting a player's face from the licensed providers", () => {
  const suggestion: MediaLibrarySuggestion = {
    provider: "wikimedia-commons",
    title: "Ronaldo in 2002",
    downloadUrl: "https://upload.example.test/ronaldo-800.jpg",
    pageUrl: "https://commons.example.test/File:Ronaldo.jpg",
    width: 800,
    height: 1000,
    licenceNote: "CC BY-SA 4.0 — by A Photographer — via wikimedia-commons",
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(api, "listMediaLibrary").mockResolvedValue([]);
  });

  it("offers what the providers hold, with the licence shown before the choice", async () => {
    vi.spyOn(api, "listPlayerFaces").mockResolvedValue(catalog());
    const ask = vi
      .spyOn(api, "suggestMediaLibraryPictures")
      .mockResolvedValue({ phrase: "Ronaldo", available: true, suggestions: [suggestion] });
    renderPanel();
    await screen.findByText("رونالدو");

    fireEvent.click(within(rowOf("رونالدو")).getByRole("button", { name: "اقترح صورة" }));

    // The Arabic name identifies the player; the server picks the phrase.
    await waitFor(() => expect(ask).toHaveBeenCalledWith("رونالدو", "person"));
    const offered = await screen.findByTestId("face-suggestions");
    expect(offered).toHaveTextContent("CC BY-SA 4.0");
    expect(within(offered).getByRole("link", { name: "المصدر" })).toHaveAttribute(
      "href",
      "https://commons.example.test/File:Ronaldo.jpg",
    );
  });

  it("stores the chosen picture with its provider and licence, and ticks the row", async () => {
    vi.spyOn(api, "listPlayerFaces")
      .mockResolvedValueOnce(catalog())
      .mockResolvedValue(catalog(true));
    vi.spyOn(api, "suggestMediaLibraryPictures").mockResolvedValue({
      phrase: "Ronaldo",
      available: true,
      suggestions: [suggestion],
    });
    const adopt = vi
      .spyOn(api, "adoptMediaLibraryPicture")
      .mockResolvedValue(uploadedEntry);
    renderPanel();
    await screen.findByText("رونالدو");

    fireEvent.click(within(rowOf("رونالدو")).getByRole("button", { name: "اقترح صورة" }));
    fireEvent.click(within(await screen.findByTestId("face-suggestions")).getByRole("button", { name: "اختر" }));

    await waitFor(() =>
      expect(adopt).toHaveBeenCalledWith({
        name: "رونالدو",
        nameAr: "رونالدو",
        kind: "person",
        url: "https://upload.example.test/ronaldo-800.jpg",
        provider: "wikimedia-commons",
        licenceNote: "CC BY-SA 4.0 — by A Photographer — via wikimedia-commons",
      }),
    );
    expect(await screen.findByTestId("player-faces-progress")).toHaveTextContent("2 من 3");
  });

  it("says the search is switched off rather than letting it read as «no pictures exist»", async () => {
    vi.spyOn(api, "listPlayerFaces").mockResolvedValue(catalog());
    vi.spyOn(api, "suggestMediaLibraryPictures").mockResolvedValue({
      phrase: "Ronaldo",
      available: false,
      suggestions: [],
    });
    renderPanel();
    await screen.findByText("رونالدو");

    fireEvent.click(within(rowOf("رونالدو")).getByRole("button", { name: "اقترح صورة" }));
    expect(await screen.findByTestId("face-suggestions")).toHaveTextContent("مو مفعّل");
    // The manual way stays open: that is the whole point of saying which it is.
    expect(screen.getByLabelText("ارفع صورة لـ رونالدو")).toBeInTheDocument();
  });

  it("tells the reviewer when the providers hold nothing for this name", async () => {
    vi.spyOn(api, "listPlayerFaces").mockResolvedValue(catalog());
    vi.spyOn(api, "suggestMediaLibraryPictures").mockResolvedValue({
      phrase: "زيدان",
      available: true,
      suggestions: [],
    });
    renderPanel();
    await screen.findByText("زيدان");

    fireEvent.click(within(rowOf("زيدان")).getByRole("button", { name: "اقترح صورة" }));
    expect(await screen.findByTestId("face-suggestions")).toHaveTextContent("ما لقينا صورة");
  });

  it("shows the server's reason when adopting is refused", async () => {
    vi.spyOn(api, "listPlayerFaces").mockResolvedValue(catalog());
    vi.spyOn(api, "suggestMediaLibraryPictures").mockResolvedValue({
      phrase: "Ronaldo",
      available: true,
      suggestions: [suggestion],
    });
    vi.spyOn(api, "adoptMediaLibraryPicture").mockRejectedValue({
      response: { status: 422, data: { message: "المصدر رجّع HTTP 404" } },
    });
    renderPanel();
    await screen.findByText("رونالدو");

    fireEvent.click(within(rowOf("رونالدو")).getByRole("button", { name: "اقترح صورة" }));
    fireEvent.click(within(await screen.findByTestId("face-suggestions")).getByRole("button", { name: "اختر" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("المصدر رجّع HTTP 404");
    expect(screen.getByText("رونالدو")).toBeInTheDocument();
  });
});
