"use client";

import { useRef } from "react";
import { Music, Upload, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { showToast } from "@/components/ui/toast";
import { getMediaUrl } from "@/lib/api/media-url";

const ACCEPTED_EXTENSIONS = [".mp3", ".m4a", ".wav", ".ogg", ".webm"];
const MAX_SIZE_BYTES = 10 * 1024 * 1024;

interface AudioUploadFieldProps {
  label: string;
  existingUrl?: string;
  onUpload: (file: File) => Promise<void>;
  onClear?: () => void;
  /** The clip's length in seconds, once the browser has read it. */
  onDuration?: (seconds: number) => void;
  disabled?: boolean;
}

/**
 * Upload a short audio clip (e.g. the reference voice for «تقليد الصوت») and
 * preview what is stored. The file is uploaded as soon as it is chosen; the
 * returned URL is what the form saves.
 */
export function AudioUploadField({
  label,
  existingUrl,
  onUpload,
  onClear,
  onDuration,
  disabled = false,
}: AudioUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const src = existingUrl?.trim() ? getMediaUrl(existingUrl.trim()) : undefined;

  const validate = (file: File) => {
    const name = file.name.toLowerCase();
    if (!ACCEPTED_EXTENSIONS.some((extension) => name.endsWith(extension))) {
      showToast({
        type: "error",
        message: "الصيغ المدعومة فقط: MP3، M4A، WAV، OGG، WEBM.",
      });
      return false;
    }
    if (file.size > MAX_SIZE_BYTES) {
      showToast({ type: "error", message: "الحد الأقصى لحجم الصوت 10 ميجابايت." });
      return false;
    }
    return true;
  };

  return (
    <div>
      <label className="mb-1.5 block text-small font-medium">{label}</label>
      <div className="flex flex-col gap-3 rounded-xl border p-3">
        {src ? (
          <audio
            controls
            preload="metadata"
            src={src}
            className="w-full"
            onLoadedMetadata={(event) => {
              const seconds = event.currentTarget.duration;
              if (Number.isFinite(seconds) && seconds > 0) {
                onDuration?.(Math.round(seconds * 10) / 10);
              }
            }}
          />
        ) : (
          <div className="flex items-center gap-2 text-small text-muted-foreground">
            <Music className="size-4" aria-hidden />
            <span>لا يوجد ملف صوتي بعد.</span>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
          >
            <Upload className="me-1.5 size-3.5" aria-hidden />
            {src ? "استبدال الصوت" : "رفع ملف صوت"}
          </Button>
          {src && onClear && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={onClear}
            >
              <X className="me-1.5 size-3.5" aria-hidden />
              إزالة
            </Button>
          )}
        </div>
        <p className="text-caption text-muted-foreground">
          MP3 أو M4A أو WAV أو OGG، حتى 10 ميجابايت. يُفضّل مقطع قصير (3–10 ثوانٍ).
        </p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="audio/*,.mp3,.m4a,.wav,.ogg,.webm"
        className="hidden"
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file || !validate(file)) return;
          try {
            await onUpload(file);
          } catch {
            showToast({ type: "error", message: "تعذّر رفع الملف الصوتي." });
          }
        }}
      />
    </div>
  );
}
