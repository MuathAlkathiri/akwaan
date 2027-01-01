import apiClient from "@/lib/api/client";

/** `sourced`: the engine found it, and uses it without a decision. */
export type SongStatus = "proposed" | "sourced" | "approved" | "rejected";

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
  fame:
    | { source: "saudi-chart"; days: number; peak: number }
    | { source: "owner-list" }
    | { source: "store-rank"; rank: number }
    | { source: "youtube-views"; views: number };
  status: SongStatus;
  flags: string[];
  /** The store's own preview; null for a song nobody attached one to. */
  previewUrl: string | null;
  /** Known only by the part that went viral: in no Music question. */
  trendOnly?: boolean;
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
  choice: { status: SongStatus; openingGivesTitle?: boolean; trendOnly?: boolean },
) => apiClient.patch(`${PATH}/${id}`, choice);

/** A singer the engine met in the chart, on no Scope's list yet. */
export interface NewSinger {
  id: string;
  nameLatin: string;
  nameAr: string | null;
  suggestedScopeKey: string | null;
  evidence: { songs: number; days: number; examples: string[] };
}

export interface NewSingersPage {
  singers: NewSinger[];
  scopes: Array<{ scopeKey: string; name: string }>;
}

export const newSingersKey = ["admin", "song-singers"] as const;

export const getNewSingers = async (): Promise<NewSingersPage> =>
  (await apiClient.get<{ data: NewSingersPage }>(`${PATH}/singers`)).data.data;

export const decideSinger = (
  id: string,
  choice: { status: "confirmed"; scopeKey: string; nameAr: string } | { status: "rejected" },
) => apiClient.patch(`${PATH}/singers/${id}`, choice);
