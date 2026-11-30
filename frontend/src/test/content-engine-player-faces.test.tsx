import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as api from "@/features/content-engine-review/api";
import { MediaLibraryPanel } from "@/features/content-engine-review/media-library-panel";
import type { MediaLibraryEntry, PlayerFacesCatalog } from "@/features/content-engine-review/types";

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
