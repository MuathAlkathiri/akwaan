import apiClient from "@/lib/api/client";

/** The server's limit for one note. */
export const MAX_NOTE_LENGTH = 1200;

export interface TasteNote {
  /** «all» is the note for every World. */
  worldKey: string;
  text: string;
  /** False while the first note is in use, which nobody has saved. */
  saved: boolean;
  updatedAt: string | null;
  /** Newest first, five at most. */
  previous: Array<{ text: string; updatedAt: string | null }>;
}

export interface WorldTaste extends TasteNote {
  name: string;
  accepted: number;
  rejected: number;
  favourites: number;
  mostlyRejected: Array<{ mechanicKey: string; name: string; rejected: number; decided: number }>;
  recentFavourites: Array<{ candidateId: string; question: string; familyName: string }>;
}

const PATH = "/admin/content-engine/taste";

export const tasteKey = ["admin", "owner-taste"] as const;

export const getTaste = async (): Promise<{ every: TasteNote; worlds: WorldTaste[] }> =>
  (await apiClient.get<{ data: { every: TasteNote; worlds: WorldTaste[] } }>(PATH)).data.data;

/** `updatedAt` is the note that was edited: a newer one is never written over. */
export const saveNote = (worldKey: string, note: { text: string; updatedAt: string | null }) =>
  apiClient.put(`${PATH}/${worldKey}`, note);

export const removeFavourite = (candidateId: string) =>
  apiClient.patch(`/admin/content-engine/candidates/${candidateId}/favourite`, { favourite: false });
