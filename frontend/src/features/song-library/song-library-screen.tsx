"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Undo2, X } from "lucide-react";
import { toast } from "sonner";

import {
  AdminButton,
  AdminCard,
  AdminErrorBanner,
  AdminPageHeader,
  AdminSelect,
} from "@/components/admin";

import { NewSingers } from "./new-singers";
import { decideSong, getSongs, songLibraryKey, type LibrarySong, type SongStatus } from "./api";

const OPENING_GIVES_TITLE = "opening-gives-title";

const VIEWS: Array<[SongStatus, string]> = [
  ["proposed", "تنتظرك"],
  ["sourced", "لقاها المحرك"],
  ["approved", "حلوة"],
  ["rejected", "لا"],
];

/** A choice that is on its way to the server, or was just saved. */
interface Decided {
  song: LibrarySong;
  saved: Promise<unknown>;
}

/**
 * «مكتبة الأغاني»: the owner hears a song once and decides once, and every
 * Music challenge that can use it draws from it.
 */
export function SongLibraryScreen() {
  const client = useQueryClient();
  const [view, setView] = useState<SongStatus>("proposed");
  const [scopeKey, setScopeKey] = useState("");
  /** Songs decided here, hidden until the list is asked for again. */
  const [gone, setGone] = useState<ReadonlySet<string>>(() => new Set());
  const [last, setLast] = useState<Decided | null>(null);
  const [back, setBack] = useState<LibrarySong | null>(null);

  const page = useQuery({
    queryKey: songLibraryKey(view, scopeKey),
    queryFn: async () => {
      const fresh = await getSongs(view, scopeKey);
      setGone(new Set());
      return fresh;
    },
    // The list is worked through song by song: it must not move by itself.
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });

  const scopes = page.data?.scopes ?? [];
  const songs = (page.data?.songs ?? []).filter((song) => !gone.has(song.id) && song.id !== back?.id);
  const queue = back && view === "proposed" ? [back, ...songs] : songs;
  const total = scopes
    .filter((scope) => !scopeKey || scope.scopeKey === scopeKey)
    .reduce((sum, scope) => sum + scope[view], 0);
  const hidden = (page.data?.songs ?? []).filter((song) => gone.has(song.id)).length;
  const left = Math.max(queue.length, total - hidden);
  const scopeName = (key: string) => scopes.find((scope) => scope.scopeKey === key)?.name ?? "";

  const show = (id: string) =>
    setGone((ids) => {
      const next = new Set(ids);
      next.delete(id);
      return next;
    });

  const reload = () => {
    setBack(null);
    void client.invalidateQueries({ queryKey: ["admin", "song-library"] });
  };

  const decide = (song: LibrarySong, status: SongStatus, openingGivesTitle?: boolean) => {
    setGone((ids) => new Set(ids).add(song.id));
    if (back?.id === song.id) setBack(null);
    const saved = decideSong(song.id, {
      status,
      ...(openingGivesTitle === undefined ? {} : { openingGivesTitle }),
    });
    setLast(status === "proposed" || song.status !== "proposed" ? null : { song, saved });
    saved.catch(() => {
      show(song.id);
      setLast((current) => (current?.song.id === song.id ? null : current));
      toast.error(`ما انحفظ قرارك في «${titleOf(song)}». جرّب مرة ثانية.`);
    });
  };

  /** Known only as a trend: no Music question plays it. */
  const markTrend = async (song: LibrarySong) => {
    try {
      await decideSong(song.id, { status: song.status, trendOnly: !song.trendOnly });
      await page.refetch();
    } catch {
      toast.error(`ما انحفظ قرارك في «${titleOf(song)}». جرّب مرة ثانية.`);
    }
  };

  const undo = async () => {
    if (!last) return;
    const { song, saved } = last;
    setLast(null);
    try {
      // The choice first: an undo that overtakes it would be lost.
      await saved;
      await decideSong(song.id, {
        status: "proposed",
        openingGivesTitle: song.flags.includes(OPENING_GIVES_TITLE),
      });
      show(song.id);
      setBack(song);
    } catch {
      toast.error("ما قدرنا نرجّع الأغنية. جرّب مرة ثانية.");
    }
  };

  const change = (apply: () => void) => {
    apply();
    setLast(null);
    setBack(null);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <AdminPageHeader
        title="مكتبة الأغاني"
        subtitle="اسمع الأغنية واختر مرة وحدة."
        className="mb-4"
      />
      <NewSingers />
      <div className="mb-3 grid grid-cols-2 gap-2">
        <AdminSelect
          aria-label="النطاق"
          className="min-h-12"
          value={scopeKey}
          onChange={(event) => change(() => setScopeKey(event.target.value))}
        >
          <option value="">كل النطاقات</option>
          {scopes.map((scope) => (
            <option key={scope.scopeKey} value={scope.scopeKey}>
              {`${scope.name} (${scope[view]})`}
            </option>
          ))}
        </AdminSelect>
        <AdminSelect
          aria-label="القرار"
          className="min-h-12"
          value={view}
          onChange={(event) => change(() => setView(event.target.value as SongStatus))}
        >
          {VIEWS.map(([status, label]) => (
            <option key={status} value={status}>
              {label}
            </option>
          ))}
        </AdminSelect>
      </div>

      <div className="mb-3 flex min-h-11 items-center justify-between gap-3">
        <p className="text-lead font-black text-brand-navy" aria-live="polite">
          {page.isSuccess ? `${view === "proposed" ? "باقي" : "العدد"}: ${left}` : "…"}
        </p>
        {last && view === "proposed" && (
          <AdminButton size="sm" onClick={() => void undo()}>
            <Undo2 aria-hidden className="size-4" />
            تراجع
          </AdminButton>
        )}
      </div>

      {page.isError ? (
        <AdminErrorBanner message="ما قدرنا نجيب الأغاني." onRetry={() => void page.refetch()} />
      ) : page.isPending ? (
        <AdminCard className="py-10 text-center text-body text-brand-slate">جاري التحميل…</AdminCard>
      ) : !queue.length ? (
        <AdminCard className="py-10 text-center text-body">
          <p>{left > 0 || view !== "proposed" ? "خلصت هذي القائمة." : "ما فيه أغاني تنتظرك."}</p>
          <AdminButton className="mt-4" onClick={reload}>
            حدّث القائمة
          </AdminButton>
        </AdminCard>
      ) : view === "proposed" ? (
        <SongCard
          key={queue[0].id}
          song={queue[0]}
          place={scopeName(queue[0].scopeKey)}
          onDecide={(status, tick) => decide(queue[0], status, tick)}
        />
      ) : (
        <ul className="flex flex-col gap-2" data-testid="decided-songs">
          {queue.map((song) => (
            <li key={song.id}>
              <AdminCard className="flex flex-wrap items-center justify-between gap-3 py-3">
                <SongFacts song={song} place={scopeName(song.scopeKey)} />
                <div className="flex flex-wrap gap-2">
                  {view === "sourced" ? (
                    <>
                      <AdminButton size="sm" onClick={() => decide(song, "approved")}>
                        حلوة
                      </AdminButton>
                      <AdminButton size="sm" onClick={() => decide(song, "rejected")}>
                        لا
                      </AdminButton>
                    </>
                  ) : (
                    <AdminButton size="sm" onClick={() => decide(song, "proposed")}>
                      رجّعها للانتظار
                    </AdminButton>
                  )}
                  {view !== "rejected" && (
                    <AdminButton
                      size="sm"
                      aria-pressed={Boolean(song.trendOnly)}
                      onClick={() => void markTrend(song)}
                    >
                      {song.trendOnly ? "ترند بس ✓" : "ترند بس"}
                    </AdminButton>
                  )}
                </div>
              </AdminCard>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const titleOf = (song: LibrarySong) => song.titleAr ?? song.titleStore;

function fameText(fame: LibrarySong["fame"]): string {
  switch (fame.source) {
    case "saudi-chart":
      return `${fame.days} يوم في القائمة السعودية`;
    case "store-rank":
      return `رقم ${fame.rank} بين أغاني الفنان في المتجر`;
    case "youtube-views":
      return `${Math.round(fame.views / 1_000_000)} مليون مشاهدة في يوتيوب`;
    default:
      return "من قائمتك";
  }
}

function SongFacts({ song, place }: { song: LibrarySong; place: string }) {
  const missing = [
    !song.titleAr && "الاسم العربي غير مؤكد",
    !song.year && "السنة غير مؤكدة",
  ].filter(Boolean);
  return (
    <div className="min-w-0">
      <h2 className="text-h3 font-black text-brand-navy [overflow-wrap:anywhere]">
        <bdi>{titleOf(song)}</bdi>
      </h2>
      <p className="text-body text-brand-slate">
        {[
          song.singerAr,
          song.year,
          place,
          fameText(song.fame),
        ]
          .filter(Boolean)
          .join("، ")}
      </p>
      {missing.length > 0 && (
        <p className="text-small font-bold text-brand-bronze">{missing.join("، ")}</p>
      )}
    </div>
  );
}

function SongCard({
  song,
  place,
  onDecide,
}: {
  song: LibrarySong;
  place: string;
  onDecide: (status: SongStatus, openingGivesTitle: boolean) => void;
}) {
  const [tick, setTick] = useState(song.flags.includes(OPENING_GIVES_TITLE));
  const [silent, setSilent] = useState(false);

  return (
    <AdminCard className="flex flex-col gap-4" data-testid="song-card">
      <SongFacts song={song} place={place} />
      {song.previewUrl ? (
        <audio
          controls
          preload="metadata"
          src={song.previewUrl}
          className="w-full"
          aria-label={`مقطع ${titleOf(song)}`}
          onError={() => setSilent(true)}
        />
      ) : (
        <p className="text-body text-brand-slate">ما فيه مقطع لهذي الأغنية.</p>
      )}
      {silent && (
        <p role="alert" className="text-small font-bold text-brand-bronze">
          المقطع ما اشتغل.
        </p>
      )}
      <label className="flex min-h-12 cursor-pointer items-center gap-3 text-body">
        <input
          type="checkbox"
          className="size-5 accent-brand-navy"
          checked={tick}
          onChange={(event) => setTick(event.target.checked)}
        />
        البداية تقول اسم الأغنية
      </label>
      <div className="flex gap-2">
        <AdminButton
          variant="primary"
          className="min-h-14 flex-1 text-lead"
          onClick={() => onDecide("approved", tick)}
        >
          <Check aria-hidden className="size-5" />
          حلوة
        </AdminButton>
        <AdminButton className="min-h-14 flex-1 text-lead" onClick={() => onDecide("rejected", tick)}>
          <X aria-hidden className="size-5" />
          لا
        </AdminButton>
      </div>
    </AdminCard>
  );
}
