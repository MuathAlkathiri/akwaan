"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { getMediaUrl } from "@/lib/api/media-url";
import * as api from "./api";
import { extractApiError } from "./job-status-helpers";
import type {
  MediaLibrarySuggestion,
  PlayerFaceRow,
  PlayerFacesCatalog,
} from "./types";

const PLAYER_FACES_KEY = ["content-engine-player-faces"];
const ACCEPTED_IMAGE_TYPES = "image/jpeg,image/png,image/webp";
const WITHOUT_TEAM = "بدون فريق";

/** A working list of lineup players who still need a face in the media library. */
export function PlayerFacesPanel() {
  const client = useQueryClient();
  const [team, setTeam] = useState("");
  const [missingOnly, setMissingOnly] = useState(true);
  const [uploadError, setUploadError] = useState<{ ar: string; message: string } | null>(null);
  /** Which player's suggestions are open, and what came back for them. */
  const [offered, setOffered] = useState<{
    ar: string;
    phrase: string;
    available: boolean;
    suggestions: MediaLibrarySuggestion[];
  } | null>(null);
  const faces = useQuery({ queryKey: PLAYER_FACES_KEY, queryFn: api.listPlayerFaces });

  /** Marks a player done once a picture — uploaded or adopted — is stored. */
  const recordFace = (player: PlayerFaceRow, assetUrl: string) => {
    setUploadError(null);
    client.setQueryData<PlayerFacesCatalog>(PLAYER_FACES_KEY, (current) =>
      current
        ? {
            ...current,
            withFace: current.withFace + (player.hasFace ? 0 : 1),
            players: current.players.map((row) =>
              row.ar === player.ar ? { ...row, hasFace: true, assetUrl } : row,
            ),
          }
        : current,
    );
    void client.invalidateQueries({ queryKey: PLAYER_FACES_KEY });
    void client.invalidateQueries({ queryKey: ["content-engine-media-library"] });
  };

  const suggest = useMutation({
    mutationFn: (player: PlayerFaceRow) =>
      api.suggestMediaLibraryPictures(player.ar, "person"),
    onSuccess: (result, player) => {
      setUploadError(null);
      setOffered({ ar: player.ar, ...result });
    },
    onError: (err, player) => {
      setOffered(null);
      setUploadError({
        ar: player.ar,
        message: extractApiError(err, "ما قدرنا نبحث عن صور لهذا اللاعب.").message,
      });
    },
  });

  const adopt = useMutation({
    mutationFn: ({
      player,
      suggestion,
    }: {
      player: PlayerFaceRow;
      suggestion: MediaLibrarySuggestion;
    }) =>
      api.adoptMediaLibraryPicture({
        name: player.ar,
        nameAr: player.ar,
        kind: "person",
        url: suggestion.downloadUrl,
        provider: suggestion.provider,
        licenceNote: suggestion.licenceNote,
      }),
    onSuccess: (entry, { player }) => {
      setOffered(null);
      recordFace(player, entry.asset.url);
    },
    onError: (err, { player }) => {
      setUploadError({
        ar: player.ar,
        message: extractApiError(err, "ما قدرنا نحفظ الصورة المختارة.").message,
      });
    },
  });

  const upload = useMutation({
    mutationFn: ({ player, file }: { player: PlayerFaceRow; file: File }) =>
      api.addMediaLibraryEntry(
        { name: player.ar, nameAr: player.ar, kind: "person" },
        file,
        { preserveNames: true },
      ),
    onSuccess: (entry, { player }) => recordFace(player, entry.asset.url),
    onError: (err, { player }) => {
      setUploadError({
        ar: player.ar,
        message: extractApiError(err, "ما قدرنا نحفظ صورة اللاعب. جرّب مرة ثانية.").message,
      });
    },
  });

  const catalog = faces.data;
  const teams = useMemo(
    () =>
      [...new Set(catalog?.players.flatMap((player) => player.teams.length ? player.teams : [WITHOUT_TEAM]) ?? [])]
        .sort((a, b) => a.localeCompare(b, "ar")),
    [catalog],
  );
  const groups = useMemo(() => {
    const grouped = new Map<string, PlayerFaceRow[]>();
    for (const player of catalog?.players ?? []) {
      if (missingOnly && player.hasFace) continue;
      for (const playerTeam of player.teams.length ? player.teams : [WITHOUT_TEAM]) {
        if (team && team !== playerTeam) continue;
        const rows = grouped.get(playerTeam) ?? [];
        rows.push(player);
        grouped.set(playerTeam, rows);
      }
    }
    return [...grouped].sort(([a], [b]) => a.localeCompare(b, "ar"));
  }, [catalog, missingOnly, team]);

  return (
    <section className="space-y-5 rounded-2xl border bg-card p-4" data-testid="player-faces-panel">
      <header className="space-y-1">
        <h2 className="text-lead font-bold">وجوه اللاعبين</h2>
        <p className="text-small text-muted-foreground">
          اقترح صورة من المصادر المرخّصة أو ارفع واحدة من جهازك. التشكيلة تعرض الوجوه لما تكتمل صور لاعبيها.
        </p>
        {catalog && (
          <p className="text-small font-bold" role="status" data-testid="player-faces-progress">
            اكتمل <span className="akwaan-numeral">{catalog.withFace}</span> من{" "}
            <span className="akwaan-numeral">{catalog.total}</span> لاعب
          </p>
        )}
      </header>

      <div className="flex flex-wrap items-end gap-4">
        <label className="min-w-[12rem] space-y-1 text-small">
          <span className="block">المنتخب أو النادي</span>
          <select
            className="h-10 w-full rounded-md border bg-background px-3"
            value={team}
            onChange={(event) => setTeam(event.target.value)}
          >
            <option value="">كل الفرق</option>
            {teams.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
        <label className="flex h-10 items-center gap-2 text-small">
          <input
            type="checkbox"
            checked={missingOnly}
            onChange={(event) => setMissingOnly(event.target.checked)}
          />
          اعرض الناقص فقط
        </label>
      </div>

      {faces.isPending ? (
        <p className="text-small text-muted-foreground">جارٍ تحميل كشف اللاعبين…</p>
      ) : faces.isError ? (
        <p role="alert" className="text-small text-brand-navy">
          {extractApiError(faces.error, "ما قدرنا نحمّل كشف اللاعبين.").message}
        </p>
      ) : groups.length === 0 ? (
        <p className="text-small text-muted-foreground" data-testid="player-faces-empty">
          {missingOnly ? "ما فيه لاعبين ناقصتهم صورة هنا." : "ما فيه لاعبين في هذا الفريق."}
        </p>
      ) : (
        <div className="space-y-5">
          {groups.map(([groupName, players]) => (
            <section key={groupName} aria-label={groupName} className="space-y-2">
              <h3 className="border-b pb-1 text-body font-bold">{groupName}</h3>
              <ul className="divide-y rounded-xl border bg-background">
                {players.map((player) => (
                  <li key={player.ar} className="flex flex-wrap items-center gap-3 p-3" data-testid="player-face-row">
                    {player.hasFace && player.assetUrl ? (
                      // Backend-hosted upload; next/image cannot optimize arbitrary origins.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={getMediaUrl(player.assetUrl)} alt={`صورة ${player.ar}`} className="size-12 rounded-lg object-cover" />
                    ) : (
                      <span className="flex size-12 items-center justify-center rounded-lg border text-caption text-muted-foreground">بلا صورة</span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{player.ar}</p>
                      {player.latin && <p className="truncate text-caption text-muted-foreground" dir="ltr">{player.latin}</p>}
                    </div>
                    {!player.hasFace && (
                      <>
                        <button
                          type="button"
                          className="h-10 shrink-0 rounded-md border px-3 text-small font-semibold disabled:opacity-60"
                          disabled={suggest.isPending || adopt.isPending}
                          onClick={() => suggest.mutate(player)}
                        >
                          {suggest.isPending && suggest.variables?.ar === player.ar
                            ? "جارٍ البحث…"
                            : "اقترح صورة"}
                        </button>
                        <Input
                          type="file"
                          accept={ACCEPTED_IMAGE_TYPES}
                          aria-label={`ارفع صورة لـ ${player.ar}`}
                          className="h-auto w-full max-w-60 text-caption"
                          disabled={upload.isPending}
                          onChange={(event) => {
                            const file = event.currentTarget.files?.[0];
                            event.currentTarget.value = "";
                            if (file) {
                              setUploadError(null);
                              upload.mutate({ player, file });
                            }
                          }}
                        />
                      </>
                    )}
                    {uploadError?.ar === player.ar && (
                      <p role="alert" className="w-full text-small text-brand-navy">{uploadError.message}</p>
                    )}
                    {offered?.ar === player.ar && (
                      <div className="w-full space-y-2 rounded-lg border bg-muted/40 p-3" data-testid="face-suggestions">
                        {!offered.available ? (
                          // Not the same thing as "no pictures exist", and the
                          // reviewer must not read it as that.
                          <p className="text-small text-muted-foreground">
                            البحث عن الصور مو مفعّل على هذا السيرفر. ارفع الصورة يدويًا.
                          </p>
                        ) : offered.suggestions.length === 0 ? (
                          <p className="text-small text-muted-foreground">
                            ما لقينا صورة لـ <span dir="ltr">{offered.phrase}</span> عند المصادر المرخّصة.
                          </p>
                        ) : (
                          <>
                            <p className="text-caption text-muted-foreground">
                              نتائج البحث عن <span dir="ltr">{offered.phrase}</span> — اختر واحدة، ويُحفظ ترخيصها معها.
                            </p>
                            <ul className="flex flex-wrap gap-3">
                              {offered.suggestions.map((suggestion) => (
                                <li key={suggestion.downloadUrl} className="w-40 space-y-1">
                                  {/* Provider-hosted; next/image cannot optimize arbitrary origins. */}
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={suggestion.previewUrl ?? suggestion.downloadUrl}
                                    alt={suggestion.title}
                                    loading="lazy"
                                    referrerPolicy="no-referrer"
                                    className="h-28 w-full rounded-md border object-cover"
                                  />
                                  <p className="truncate text-caption" title={suggestion.title}>{suggestion.title}</p>
                                  <p className="text-caption leading-heading text-muted-foreground" title={suggestion.licenceNote}>
                                    {suggestion.licenceNote}
                                  </p>
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      className="h-8 flex-1 rounded-md border bg-background px-2 text-caption font-semibold disabled:opacity-60"
                                      disabled={adopt.isPending}
                                      onClick={() => adopt.mutate({ player, suggestion })}
                                    >
                                      {adopt.isPending ? "جارٍ الحفظ…" : "اختر"}
                                    </button>
                                    <a
                                      href={suggestion.pageUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-caption underline"
                                    >
                                      المصدر
                                    </a>
                                  </div>
                                </li>
                              ))}
                            </ul>
                          </>
                        )}
                        <button
                          type="button"
                          className="text-caption underline"
                          onClick={() => setOffered(null)}
                        >
                          إخفاء الاقتراحات
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </section>
  );
}
