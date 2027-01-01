"use client";

import { useRef, useState } from "react";
import { Upload, Video, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { showToast } from "@/components/ui/toast";
import { getMediaUrl } from "@/lib/api/media-url";
import { uploadContentItemVideo } from "../../api/world-content.api";

/** The server's own limits, checked here first so a big file never uploads. */
const MAX_SIZE_BYTES = 10 * 1024 * 1024;
const TOO_LARGE = "الحد الأقصى لحجم المقطع 10 ميجابايت.";

/** Why the server refused a clip, from what it read in the file itself. */
const REFUSALS: Record<string, string> = {
  CLIP_TOO_LARGE: TOO_LARGE,
  CLIP_NOT_MP4: "الملف مو MP4 سليم. صدّره MP4 وحاول مرة ثانية.",
  CLIP_VIDEO_REQUIRED: "الملف ما فيه صورة. ارفع مقطع فيديو.",
  CLIP_VIDEO_CODEC: "ترميز الفيديو غير مدعوم. صدّره بترميز H.264.",
  CLIP_AUDIO_REQUIRED: "المقطع بدون صوت. ارفع نسخة فيها الصوت.",
  CLIP_AUDIO_CODEC: "ترميز الصوت غير مدعوم. صدّره بترميز AAC.",
  CLIP_TOO_LONG: "المقطع أطول من 15 ثانية. قصّه وارفعه من جديد.",
};

function refusalText(error: unknown): string {
  const response = (
    error as { response?: { status?: number; data?: { code?: unknown } } }
  )?.response;
  if (response?.status === 413) return TOO_LARGE;
  return REFUSALS[String(response?.data?.code)] ?? "تعذّر رفع المقطع.";
}

export interface VideoClipValue {
  url: string | undefined;
  durationMs: number | undefined;
  sourceUrl: string;
}

/**
 * The clip an «اقرأ خصمك» question opens with, and where it came from.
 *
 * Its length is the server's reading of the uploaded file, saved with the
 * address: the game opens the question by it, so nobody types it.
 */
export function VideoClipFields({
  value,
  onChange,
  disabled = false,
  onBusy,
}: {
  value: VideoClipValue;
  onChange: (next: Partial<VideoClipValue>) => void;
  disabled?: boolean;
  onBusy?: (busy: boolean) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const src = value.url?.trim() ? getMediaUrl(value.url.trim()) : undefined;
  const busy = disabled || uploading;

  const upload = async (file: File) => {
    if (file.size > MAX_SIZE_BYTES) {
      showToast({ type: "error", message: TOO_LARGE });
      return;
    }
    setUploading(true);
    onBusy?.(true);
    try {
      const clip = await uploadContentItemVideo(file);
      onChange({ url: clip.url, durationMs: clip.durationMs });
    } catch (error) {
      showToast({ type: "error", message: refusalText(error) });
    } finally {
      setUploading(false);
      onBusy?.(false);
    }
  };

  return (
    <div className="flex flex-col gap-3" data-testid="video-clip-fields">
      <div>
        <span className="mb-1.5 block text-small font-medium">
          مقطع الفيديو
        </span>
        <div className="flex flex-col gap-3 rounded-xl border p-3">
          {src ? (
            <div className="flex flex-col items-center gap-2">
              <video
                controls
                playsInline
                preload="metadata"
                src={src}
                data-testid="video-clip-preview"
                className="max-h-80 max-w-full rounded-lg bg-black"
              />
              {value.durationMs !== undefined && (
                <span className="text-caption text-muted-foreground">
                  {`المدة ${(value.durationMs / 1000).toFixed(1)} ثانية`}
                </span>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-small text-muted-foreground">
              <Video className="size-4" aria-hidden />
              <span>لا يوجد مقطع بعد.</span>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
            >
              <Upload className="me-1.5 size-3.5" aria-hidden />
              {uploading ? "نرفع المقطع…" : src ? "استبدال المقطع" : "رفع مقطع"}
            </Button>
            {src && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() =>
                  onChange({ url: undefined, durationMs: undefined })
                }
              >
                <X className="me-1.5 size-3.5" aria-hidden />
                إزالة
              </Button>
            )}
          </div>
          <p className="text-caption text-muted-foreground">
            MP4 مع صوت، حتى 15 ثانية و10 ميجابايت. الأفضل 6–10 ثوانٍ. يشتغل في
            «اقرأ خصمك» على الشاشة الكبيرة قبل السؤال.
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="video/mp4,.mp4"
          aria-label="اختيار مقطع الفيديو"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void upload(file);
          }}
        />
      </div>
      <label className="block">
        <span className="mb-1.5 block text-small font-medium">
          رابط المصدر (اختياري، للإدارة فقط)
        </span>
        <Input
          type="url"
          dir="ltr"
          inputMode="url"
          placeholder="https://"
          value={value.sourceUrl}
          onChange={(event) => onChange({ sourceUrl: event.target.value })}
        />
      </label>
    </div>
  );
}
