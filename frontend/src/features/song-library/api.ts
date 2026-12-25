import apiClient from "@/lib/api/client";

export type SongStatus = "proposed" | "approved" | "rejected";

/** One row of the server's `GET /admin/content-engine/song-library`. */
export interface LibrarySong {
  id: string;
  scopeKey: string;
  trackId: number;
  /** Null until the Arabic title is confirmed. */
  titleAr: string | null;
  titleStore: string;
  singerAr: string;
  year: number | null;
  fame: { source: "saudi-chart"; days: number; peak: number } | { source: "owner-list" };
  status: SongStatus;
  flags: string[];
  /** The store's own preview; null for a song nobody attached one to. */
  previewUrl: string | null;
}

export interface SongLibraryPage {
  songs: LibrarySong[];
  scopes: Array<{ scopeKey: string; name: string } & Record<SongStatus, number>>;
}

const PATH = "/admin/content-engine/song-library";

export const songLibraryKey = (status: SongStatus, scopeKey: string) =>
  ["admin", "song-library", status, scopeKey] as const;

export const getSongs = async (status: SongStatus, scopeKey: string): Promise<SongLibraryPage> =>
  (
    await apiClient.get<{ data: SongLibraryPage }>(PATH, {
      params: { status, ...(scopeKey ? { scopeKey } : {}) },
    })
  ).data.data;

export const decideSong = (
  id: string,
  choice: { status: SongStatus; openingGivesTitle?: boolean },
) => apiClient.patch(`${PATH}/${id}`, choice);
