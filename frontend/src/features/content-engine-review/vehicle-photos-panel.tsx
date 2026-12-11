"use client";

import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { getMediaUrl } from "@/lib/api/media-url";
import * as api from "./api";
import type {
  MediaLibraryEntry,
  VehiclePhotoImportSummary,
  VehiclePhotoView,
} from "./types";

const LIBRARY_KEY = ["content-engine-media-library"];
const VEHICLE_PHOTO_KIND = "vehicle-photo";

export const VEHICLE_VIEW_LABELS: Record<VehiclePhotoView, string> = {
  "exterior-front": "من الأمام",
  "exterior-rear": "من الخلف",
  "exterior-side": "من الجنب",
  "interior-cockpit": "من الداخل",
};

export const VEHICLE_PART_LABELS: Record<string, string> = {
  "front-grille": "الشبك الأمامي",
  "headlights-pair": "الشمعات الأمامية",
  "taillights-pair": "الإسطبات الخلفية",
  "wheel-rim": "الجنط",
  "steering-wheel": "الدركسون",
  "infotainment-screen": "الشاشة الوسطية",
  "gear-selector": "عصا القير",
  "rear-diffuser": "الدفيوزر الخلفي",
};

function importErrorMessage(err: unknown): string {
  const data = (
    err as { response?: { data?: { code?: string; message?: string } } }
  )?.response?.data;
  switch (data?.code) {
    case "VEHICLE_ZIP_TOO_LARGE":
      return "حجم ملف الـ ZIP يتجاوز الحد الأقصى (40 ميجابايت).";
    case "VEHICLE_ZIP_TOO_MANY_IMAGES":
      return "ملف الـ ZIP يحتوي على أكثر من 40 صورة. قسّمه إلى ملفات أصغر.";
    case "VEHICLE_ZIP_PATH_TRAVERSAL":
      return "ملف الـ ZIP يحتوي على مسارات غير آمنة وتم رفضه.";
    case "VEHICLE_ZIP_INVALID":
    case "VEHICLE_ZIP_EMPTY":
    case "VEHICLE_ZIP_REQUIRED":
      return "الملف غير صالح أو فارغ. اختر ملف ZIP صحيح يحتوي على صور.";
    case "VEHICLE_PHOTO_TAGGING_UNAVAILABLE":
      return "خدمة التصنيف التلقائي للصور غير مفعّلة حاليًا على الخادم.";
    default:
      return data?.message ?? "تعذّر استيراد ملف صور السيارات. جرّب مرة ثانية.";
  }
}

export function formatRejectionReasonAr(raw: string): string {
  const text = (raw ?? "").trim();
  if (!text) return "مرفوضة لأسباب غير محددة";
  const lower = text.toLowerCase();
  if (lower.includes("unsupported file format")) {
    return "صيغة الملف غير مدعومة (المسموح فقط: jpg وjpeg وpng وwebp)";
  }
  if (lower.includes("budget cap exceeded") || lower.includes("budget exceeded")) {
    return "تم الوصول إلى حد الميزانية المسموح به";
  }
  if (lower.includes("time limit")) {
    return "انتهى الوقت المحدد لعملية الاستيراد";
  }
  if (
    lower.includes("image_format_unsupported") ||
    lower.includes("image_truncated") ||
    lower.includes("image_malformed") ||
    lower.includes("invalid image")
  ) {
    return "ملف صورة غير صالح أو تالف";
  }

  const mapped: string[] = [];
  if (lower.includes("not a single car main subject")) {
    mapped.push("ليست صورة حقيقية لسيارة واحدة كعنصر رئيسي");
  }
  if (lower.includes("revealing text")) {
    mapped.push("تحتوي على نص أو علامة مائية كاشفة");
  }
  if (lower.includes("car could not be identified")) {
    mapped.push("لم يمكن التعرّف على نوع أو موديل السيارة");
  }
  if (lower.includes("camera view could not be classified")) {
    mapped.push("لم يمكن تحديد زاوية التصوير");
  }
  if (mapped.length > 0) {
    return mapped.join("، ");
  }
  return text;
}

export function VehiclePhotosPanel() {
  const client = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusFilter, setStatusFilter] = useState<"all" | "tagged" | "rejected">("all");
  const [summary, setSummary] = useState<VehiclePhotoImportSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  const library = useQuery({
    queryKey: LIBRARY_KEY,
    queryFn: api.listMediaLibrary,
  });

  const importZip = useMutation({
    mutationFn: (file: File) => api.importVehiclePhotosZip(file),
    onMutate: () => {
      setError(null);
      setSummary(null);
    },
    onSuccess: (result) => {
      setSummary(result);
      void client.invalidateQueries({ queryKey: LIBRARY_KEY });
    },
    onError: (err) => setError(importErrorMessage(err)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.removeMediaLibraryEntry(id),
    onSuccess: () => void client.invalidateQueries({ queryKey: LIBRARY_KEY }),
    onError: (err) => setError(importErrorMessage(err)),
  });

  const vehicleEntries = useMemo(() => {
    const all = (library.data ?? []).filter(
      (entry) => entry.kind === VEHICLE_PHOTO_KIND,
    );
    if (statusFilter === "all") return all;
    return all.filter((entry) => entry.vehicle?.tagStatus === statusFilter);
  }, [library.data, statusFilter]);

  const counts = useMemo(() => {
    const all = (library.data ?? []).filter(
      (entry) => entry.kind === VEHICLE_PHOTO_KIND,
    );
    const tagged = all.filter((e) => e.vehicle?.tagStatus === "tagged").length;
    const rejected = all.filter((e) => e.vehicle?.tagStatus === "rejected").length;
    return { total: all.length, tagged, rejected };
  }, [library.data]);

  return (
    <section
      className="space-y-4 rounded-2xl border bg-card p-4"
      data-testid="vehicle-photos-panel"
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lead font-bold">صور السيارات</h2>
          <p className="text-small text-muted-foreground">
            استورد ملف ZIP فيه صور سيارات حقيقية (حتى 40 صورة و40 ميجابايت)،
            والمحرك يصنّفها تلقائيًا ويستخدمها أولًا في القطعة الدخيلة قبل البحث.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".zip,application/zip,application/x-zip-compressed"
            aria-label="ملف ZIP لصور السيارات"
            className="sr-only"
            disabled={importZip.isPending}
            onChange={(event) => {
              const selected = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (selected && !importZip.isPending) {
                importZip.mutate(selected);
              }
            }}
          />
          <Button
            type="button"
            disabled={importZip.isPending}
            onClick={() => fileInputRef.current?.click()}
          >
            {importZip.isPending ? "جارٍ الاستيراد والتصنيف…" : "استيراد صور سيارات"}
          </Button>
        </div>
      </header>

      {importZip.isPending && (
        <div
          className="rounded-xl border bg-muted/40 p-3 text-small"
          role="status"
          data-testid="vehicle-import-progress"
        >
          جارٍ رفع ملف الصور وتصنيف السيارات تلقائيًا… قد يستغرق هذا بضع دقائق.
        </div>
      )}

      {error && (
        <p
          className="text-small text-brand-navy"
          role="alert"
          data-testid="vehicle-import-error"
        >
          {error}
        </p>
      )}

      {summary && (
        <div
          className="space-y-2 rounded-xl border bg-background p-3 text-small"
          role="status"
          data-testid="vehicle-import-summary"
        >
          <p className="font-bold">نتيجة الاستيراد</p>
          <div className="flex flex-wrap gap-4">
            <span>
              تم استيراد{" "}
              <strong className="akwaan-numeral">{summary.imported}</strong> صورة
            </span>
            <span>
              مكررة:{" "}
              <strong className="akwaan-numeral">{summary.duplicates}</strong>
            </span>
            <span>
              مرفوضة:{" "}
              <strong className="akwaan-numeral">{summary.rejected.length}</strong>
            </span>
          </div>
          {summary.rejected.length > 0 && (
            <ul
              className="list-disc space-y-1 pr-5 text-caption text-muted-foreground"
              data-testid="vehicle-import-rejected-list"
            >
              {summary.rejected.map((item, idx) => (
                <li key={`${item.file}-${idx}`}>
                  <span dir="ltr" className="font-medium text-foreground">
                    {item.file}
                  </span>
                  : {formatRejectionReasonAr(item.reason)}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant={statusFilter === "all" ? "default" : "outline"}
          onClick={() => setStatusFilter("all")}
        >
          الكل ({counts.total})
        </Button>
        <Button
          type="button"
          size="sm"
          variant={statusFilter === "tagged" ? "default" : "outline"}
          onClick={() => setStatusFilter("tagged")}
        >
          معتمدة ({counts.tagged})
        </Button>
        <Button
          type="button"
          size="sm"
          variant={statusFilter === "rejected" ? "default" : "outline"}
          onClick={() => setStatusFilter("rejected")}
        >
          مرفوضة ({counts.rejected})
        </Button>
      </div>

      {library.isLoading ? (
        <p className="text-small text-muted-foreground">جارٍ التحميل…</p>
      ) : vehicleEntries.length === 0 ? (
        <p
          className="text-small text-muted-foreground"
          data-testid="vehicle-photos-empty"
        >
          ما فيه صور سيارات مطابقة هنا. اضغط «استيراد صور سيارات» لرفع ملف ZIP.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {vehicleEntries.map((entry: MediaLibraryEntry) => {
            const vehicle = entry.vehicle;
            const isRejected = vehicle?.tagStatus === "rejected";
            const title =
              vehicle && (vehicle.make || vehicle.model)
                ? [vehicle.make, vehicle.model].filter(Boolean).join(" ")
                : "سيارة غير محددة";
            const years =
              vehicle?.yearFrom && vehicle?.yearTo
                ? `${vehicle.yearFrom}–${vehicle.yearTo}`
                : vehicle?.yearFrom
                  ? `${vehicle.yearFrom}`
                  : vehicle?.yearTo
                    ? `${vehicle.yearTo}`
                    : null;
            const viewLabel = vehicle?.view
              ? (VEHICLE_VIEW_LABELS[vehicle.view] ?? vehicle.view)
              : null;

            return (
              <li
                key={entry.id}
                className={`space-y-2 rounded-xl border bg-background p-3 ${
                  isRejected ? "border-dashed opacity-60" : ""
                }`}
                data-testid="vehicle-photo-entry"
                data-rejected={isRejected ? "true" : "false"}
              >
                {/* Backend-hosted upload; next/image cannot optimize arbitrary origins. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getMediaUrl(entry.asset.url)}
                  alt={title}
                  className="h-32 w-full rounded-lg object-cover"
                />
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className="truncate text-small font-semibold"
                      dir={vehicle?.make ? "ltr" : "rtl"}
                      title={title}
                    >
                      {title}
                    </p>
                    {isRejected && (
                      <span className="shrink-0 rounded-md border px-1.5 py-0.5 text-caption font-semibold">
                        مرفوضة
                      </span>
                    )}
                  </div>
                  {(vehicle?.generation || years) && (
                    <p
                      className="truncate text-caption text-muted-foreground"
                      dir="ltr"
                    >
                      {[vehicle?.generation, years].filter(Boolean).join(" · ")}
                    </p>
                  )}
                  {viewLabel && (
                    <p className="text-caption font-medium text-muted-foreground">
                      الزاوية: {viewLabel}
                    </p>
                  )}
                  {vehicle?.visibleParts && vehicle.visibleParts.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {vehicle.visibleParts.map((part) => (
                        <span
                          key={part}
                          className="rounded-md bg-muted px-1.5 py-0.5 text-caption"
                        >
                          {VEHICLE_PART_LABELS[part] ?? part}
                        </span>
                      ))}
                    </div>
                  )}
                  {isRejected && vehicle?.tagReason && (
                    <p
                      className="text-caption text-brand-navy"
                      data-testid="vehicle-photo-reject-reason"
                    >
                      السبب: {formatRejectionReasonAr(vehicle.tagReason)}
                    </p>
                  )}
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={remove.isPending}
                  onClick={() => {
                    if (window.confirm(`تحذف «${title}» من المكتبة؟`)) {
                      remove.mutate(entry.id);
                    }
                  }}
                >
                  حذف
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
