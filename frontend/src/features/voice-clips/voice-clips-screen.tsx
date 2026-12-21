"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import {
  AdminButton,
  AdminCard,
  AdminErrorBanner,
  AdminPageHeader,
} from "@/components/admin";
import { AdminTable, ConfirmationDialog } from "@/components/shared";
import { whenLabel } from "@/features/activity/model";
import { useWorlds } from "@/features/world-management/hooks/use-world-content";

import {
  useDeleteVoiceClip,
  useVoiceClips,
  voiceClipUrl,
  type VoiceClip,
} from "./api";
import { clipFileName, clipSeconds } from "./model";

/**
 * «تقليد الصوت» takes whose player agreed to keep and publish them. No player
 * name is stored with a voice, so none is shown.
 */
export function VoiceClipsScreen() {
  const clips = useVoiceClips();
  const { data: worlds } = useWorlds();
  const rows = clips.data?.pages.flat() ?? [];
  const placeOf = (clip: VoiceClip) =>
    [worlds?.find((world) => world.id === clip.worldId)?.name, clip.scopeName]
      .filter(Boolean)
      .join(" · ");

  return (
    <>
      <AdminPageHeader
        title="أصوات اللاعبين"
        subtitle="تقليدات وافق أصحابها على حفظها ونشرها. إذا طلب أحد حذف صوته، احذفه من هنا."
      />
      {clips.isError ? (
        <AdminErrorBanner
          message="ما قدرنا نجيب الأصوات."
          onRetry={() => void clips.refetch()}
        />
      ) : (
        <AdminCard className="flex flex-col gap-3" data-testid="voice-clips">
          {clips.isPending ? (
            <p className="py-8 text-center text-brand-slate">جاري التحميل…</p>
          ) : (
            <>
              <AdminTable
                rows={rows}
                getRowKey={(clip) => clip.id}
                caption="أصوات اللاعبين"
                empty="ما فيه أصوات محفوظة. يظهر الصوت هنا أول ما يوافق لاعب على حفظه."
                columns={[
                  {
                    key: "question",
                    header: "السؤال",
                    className: "min-w-[14rem]",
                    cell: (clip) => (
                      <div data-testid="voice-clip-question">
                        <p className="line-clamp-2 font-semibold leading-prose">
                          {clip.prompt || "سؤال بدون نص"}
                        </p>
                        <p className="text-caption text-brand-slate">
                          {placeOf(clip)}
                        </p>
                      </div>
                    ),
                  },
                  {
                    key: "score",
                    header: "النتيجة",
                    className: "whitespace-nowrap",
                    cell: (clip) =>
                      clip.score === null ? (
                        "بدون نتيجة"
                      ) : (
                        <bdi>{`${Math.round(clip.score)}%`}</bdi>
                      ),
                  },
                  {
                    key: "duration",
                    header: "المدة",
                    className: "whitespace-nowrap",
                    cell: (clip) => clipSeconds(clip.durationMs),
                  },
                  {
                    key: "when",
                    header: "وقت الموافقة",
                    className: "whitespace-nowrap",
                    cell: (clip) => whenLabel(clip.consentAt),
                  },
                  {
                    key: "actions",
                    header: "الصوت",
                    className: "min-w-[17rem]",
                    cell: (clip) => <ClipActions clip={clip} />,
                  },
                ]}
              />
              {clips.hasNextPage && (
                <AdminButton
                  size="sm"
                  className="self-center"
                  disabled={clips.isFetchingNextPage}
                  onClick={() => void clips.fetchNextPage()}
                >
                  اعرض الأقدم
                </AdminButton>
              )}
            </>
          )}
        </AdminCard>
      )}
    </>
  );
}

function ClipActions({ clip }: { clip: VoiceClip }) {
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const remove = useDeleteVoiceClip();

  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  /** The voice is fetched once, on the first play or download. */
  const load = async () => {
    if (url) return url;
    setBusy(true);
    try {
      const fetched = await voiceClipUrl(clip.id);
      setUrl(fetched);
      return fetched;
    } catch {
      toast.error("ما قدرنا نجيب الصوت. جرّب مرة ثانية.");
      return null;
    } finally {
      setBusy(false);
    }
  };
  const download = async () => {
    const file = await load();
    if (!file) return;
    const link = document.createElement("a");
    link.href = file;
    link.download = clipFileName(clip);
    link.click();
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {url ? (
        <audio controls autoPlay src={url} className="h-9 w-56" />
      ) : (
        <AdminButton size="sm" disabled={busy} onClick={() => void load()}>
          شغّل
        </AdminButton>
      )}
      <AdminButton size="sm" disabled={busy} onClick={() => void download()}>
        نزّل
      </AdminButton>
      <ConfirmationDialog
        trigger={
          <AdminButton size="sm" variant="destructive" disabled={remove.isPending}>
            احذف
          </AdminButton>
        }
        title="تحذف هذا الصوت؟"
        description="ينحذف الملف وبياناته نهائيًا، وما تقدر ترجّعه. وإذا نشرته من قبل، احذفه من الحسابات بنفسك."
        confirmLabel="احذف نهائيًا"
        destructive
        onConfirm={() =>
          remove.mutate(clip.id, {
            onSuccess: () => toast.success("انحذف الصوت."),
            onError: () => toast.error("ما قدرنا نحذف الصوت. جرّب مرة ثانية."),
          })
        }
      />
    </div>
  );
}
