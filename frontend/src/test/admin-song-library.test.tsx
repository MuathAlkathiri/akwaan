import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ get: vi.fn(), patch: vi.fn() }));
const toast = vi.hoisted(() => ({ error: vi.fn() }));
vi.mock("@/lib/api/client", () => ({ default: api }));
vi.mock("sonner", () => ({ toast }));

import { SongLibraryScreen } from "@/features/song-library/song-library-screen";

const PATH = "/admin/content-engine/song-library";
const song = (id: string, patch: Record<string, unknown> = {}) => ({
  id,
  scopeKey: "iraqi-music",
  trackId: 1,
  titleAr: `أغنية ${id}`,
  titleStore: `Song ${id}`,
  singerAr: "صباح محمود",
  year: 2014,
  fame: { source: "saudi-chart", days: 783, peak: 1 },
  status: "proposed",
  flags: [],
  previewUrl: `https://audio-ssl.itunes.apple.com/${id}.m4a`,
  ...patch,
});

const open = (songs: unknown[], singers: unknown[] = []) => {
  api.get.mockImplementation(async (path: string) =>
    path.endsWith("/singers")
      ? { data: { data: { singers, scopes: [{ scopeKey: "iraqi-music", name: "أغاني عراقية" }] } } }
      : {
    data: {
      data: {
        songs,
        scopes: [
          { scopeKey: "iraqi-music", name: "أغاني عراقية", proposed: songs.length, approved: 4, rejected: 1 },
        ],
      },
    },
  });
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <SongLibraryScreen />
    </QueryClientProvider>,
  );
};
const button = (name: string) => screen.getByRole("button", { name });

describe("مكتبة الأغاني", () => {
  beforeEach(() => {
    api.get.mockReset();
    api.patch.mockReset().mockResolvedValue({ data: {} });
    toast.error.mockReset();
  });
  afterEach(cleanup);

  it("plays the store's own preview and says what is not confirmed", async () => {
    const { container } = open([song("a", { titleAr: null, year: null })]);
    expect(await screen.findByText("Song a")).toBeInTheDocument();
    expect(screen.getByText("الاسم العربي غير مؤكد، السنة غير مؤكدة")).toBeInTheDocument();
    expect(container.querySelector("audio")).toHaveAttribute(
      "src",
      "https://audio-ssl.itunes.apple.com/a.m4a",
    );
  });

  it("takes one tap, shows the next song and counts down", async () => {
    open([song("a"), song("b")]);
    await screen.findByText("أغنية a");
    expect(screen.getByText("باقي: 2")).toBeInTheDocument();
    fireEvent.click(button("حلوة"));
    expect(screen.getByText("أغنية b")).toBeInTheDocument();
    expect(screen.getByText("باقي: 1")).toBeInTheDocument();
    expect(api.patch).toHaveBeenCalledWith(`${PATH}/a`, { status: "approved", openingGivesTitle: false });
  });

  it("sends the tick, and does not carry it to the next song", async () => {
    open([song("a"), song("b")]);
    await screen.findByText("أغنية a");
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(button("لا"));
    expect(api.patch).toHaveBeenCalledWith(`${PATH}/a`, { status: "rejected", openingGivesTitle: true });
    expect(screen.getByRole("checkbox")).not.toBeChecked();
  });

  it("brings the last song back", async () => {
    open([song("a"), song("b")]);
    await screen.findByText("أغنية a");
    fireEvent.click(button("لا"));
    fireEvent.click(button("تراجع"));
    expect(await screen.findByText("أغنية a")).toBeInTheDocument();
    expect(api.patch).toHaveBeenLastCalledWith(`${PATH}/a`, { status: "proposed", openingGivesTitle: false });
    expect(screen.getByText("باقي: 2")).toBeInTheDocument();
  });

  it("puts a song back when its choice was not saved", async () => {
    api.patch.mockRejectedValue(new Error("offline"));
    open([song("a")]);
    await screen.findByText("أغنية a");
    fireEvent.click(button("حلوة"));
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(screen.getByText("أغنية a")).toBeInTheDocument();
  });

  it("asks for one Scope, and lists the decided songs", async () => {
    open([song("a")]);
    await screen.findByText("أغنية a");
    fireEvent.change(screen.getByLabelText("النطاق"), { target: { value: "iraqi-music" } });
    await waitFor(() =>
      expect(api.get).toHaveBeenLastCalledWith(PATH, {
        params: { status: "proposed", scopeKey: "iraqi-music" },
      }),
    );
    fireEvent.change(screen.getByLabelText("القرار"), { target: { value: "approved" } });
    fireEvent.click(await screen.findByRole("button", { name: "رجّعها للانتظار" }));
    expect(api.patch).toHaveBeenCalledWith(`${PATH}/a`, { status: "proposed" });
  });

  it("shows what the engine found, and marks a song as only a trend", async () => {
    open([song("a", { status: "sourced", fame: { source: "store-rank", rank: 2 } })]);
    await screen.findByText("أغنية a");
    fireEvent.change(screen.getByLabelText("القرار"), { target: { value: "sourced" } });
    fireEvent.click(await screen.findByRole("button", { name: "ترند بس" }));
    expect(screen.getByText(/رقم 2 بين أغاني الفنان/)).toBeInTheDocument();
    expect(api.patch).toHaveBeenCalledWith(`${PATH}/a`, { status: "sourced", trendOnly: true });
    fireEvent.click(button("لا"));
    expect(api.patch).toHaveBeenLastCalledWith(`${PATH}/a`, { status: "rejected" });
  });

  it("asks once about a new singer, and never without a Scope and an Arabic name", async () => {
    open([], [
      {
        id: "s1",
        nameLatin: "New Name",
        nameAr: null,
        suggestedScopeKey: null,
        evidence: { songs: 3, days: 300, examples: ["Wahid"] },
      },
    ]);
    expect(await screen.findByText("New Name")).toBeInTheDocument();
    expect(button("أضفه")).toBeDisabled();
    fireEvent.change(screen.getByLabelText("اسم الفنان بالعربي"), { target: { value: "اسم جديد" } });
    expect(button("أضفه")).toBeDisabled();
    fireEvent.change(screen.getByLabelText("نطاق الفنان"), { target: { value: "iraqi-music" } });
    fireEvent.click(button("أضفه"));
    expect(api.patch).toHaveBeenCalledWith(`${PATH}/singers/s1`, {
      status: "confirmed",
      scopeKey: "iraqi-music",
      nameAr: "اسم جديد",
    });
    await waitFor(() => expect(screen.queryByText("New Name")).not.toBeInTheDocument());
  });

  it("says when nothing waits, and offers a retry when the list fails", async () => {
    open([]);
    expect(await screen.findByText("ما فيه أغاني تنتظرك.")).toBeInTheDocument();
    cleanup();
    api.get.mockRejectedValue(new Error("down"));
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <SongLibraryScreen />
      </QueryClientProvider>,
    );
    expect(await screen.findByText("ما قدرنا نجيب الأغاني.")).toBeInTheDocument();
  });
});
