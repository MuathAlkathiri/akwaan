"use client";

import { useState } from "react";
import { isAxiosError } from "axios";
import { toast } from "sonner";

import { AdminButton, AdminDrawer, AdminDrawerSection, AdminField, AdminInput, AdminSelect } from "@/components/admin";
import { useScopes } from "@/features/world-management/hooks/use-world-content";

import { useImportAnswerAliases } from "./api";
import { readCharacterImport } from "./import-file";
import { normalizeAnswer } from "./model";

const ALL_SCOPES = "all";

export function CharacterImportDrawer({ worldId, worldName, onClose }: {
  worldId: string;
  worldName: string;
  onClose: () => void;
}) {
  const scopes = useScopes(worldId);
  const options = (scopes.data ?? []).filter((scope) => scope.status !== "archived");
  const save = useImportAnswerAliases(worldId);
  const [rows, setRows] = useState<Awaited<ReturnType<typeof readCharacterImport>>>([]);
  const [defaultScope, setDefaultScope] = useState("");
  // A Scope written in the file that names no Scope here (an English slug, a
  // typo) is chosen once for every row that wrote it.
  const [mapped, setMapped] = useState<Record<string, string>>({});
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  const matchScope = (value: string) => {
    const matches = options.filter((scope) =>
      scope.slug === value || normalizeAnswer(scope.name) === normalizeAnswer(value)
    );
    return matches.length === 1 ? matches[0] : undefined;
  };
  const unknownScopes = [...new Map(rows
    .filter((row) => row.scope && !matchScope(row.scope))
    .map((row) => [normalizeAnswer(row.scope), row.scope])).entries()];
  const preview = rows.map((row) => {
    const matched = row.scope ? matchScope(row.scope) : undefined;
    const choice = matched?.id ?? (row.scope ? mapped[normalizeAnswer(row.scope)] : defaultScope) ?? "";
    const scope = options.find((option) => option.id === choice);
    return { row, scope, valid: Boolean(scope) || choice === ALL_SCOPES };
  });
  const unresolved = preview.find(({ valid }) => !valid);
  const busy = reading || save.isPending;

  return (
    <AdminDrawer
      open
      title="استيراد أسماء الشخصيات"
      subject={worldName}
      onOpenChange={(open) => { if (!open && !save.isPending) onClose(); }}
      onSubmit={(event) => {
        event.preventDefault();
        if (!rows.length || unresolved || busy) return;
        setError("");
        save.mutate(preview.map(({ row, scope }) => ({ forms: row.forms, scopeId: scope?.id })), {
          onSuccess: ({ imported, skipped }) => {
            toast.success(`تم استيراد ${imported} شخصية. المجموعات الموجودة مسبقًا أو المكررة في الملف ${skipped}.`);
            onClose();
          },
          onError: (cause) => {
            const data = isAxiosError(cause) ? cause.response?.data : undefined;
            const location = rows[Number(data?.details?.row) - 1]?.location;
            const prefix = location ? `${location} — ` : "";
            const messages: Record<string, string> = {
              ANSWER_ALIAS_IMPORT_COLLISION: "الاسم أو إحدى طرق كتابته تتعارض مع مجموعة ثانية. راجع الملف أو عدّل المجموعة الموجودة.",
              ANSWER_ALIAS_IMPORT_ROW: "راجع الاسم وطرق كتابته والنطاق.",
              ANSWER_ALIAS_IMPORT_SCOPE: "أحد النطاقات غير متاح في هذا العالم.",
              ANSWER_ALIAS_IMPORT_CAPACITY: "الاستيراد يتجاوز حد مكتبة العالم البالغ 2000 مجموعة.",
            };
            setError(prefix + (messages[data?.code] ?? "تعذّر استيراد الملف. جرّب مرة ثانية."));
          },
        });
      }}
      primaryAction={
        <AdminButton type="submit" variant="primary" disabled={busy || !rows.length || Boolean(unresolved)}>
          {save.isPending ? "جاري الاستيراد…" : "تأكيد الاستيراد"}
        </AdminButton>
      }
    >
      <AdminDrawerSection number={1} title="ملف الشخصيات">
        <p className="text-small">
          ارفع ملف .md أو .xlsx. استخدم عمود «الاسم» وأضف «الأسماء البديلة» و«النطاق» حسب الحاجة.
          افصل طرق الكتابة بـ «؛». في خانة النطاق اكتب اسمه مثل «ناروتو»، وإذا كتبت شي ثاني تختار له النطاق تحت.
          تقدر ترفع قائمة بأسماء فقط، كل شخصية في سطر.
        </p>
        <AdminField label="اختر الملف">
          {({ id }) => (
            <AdminInput id={id} type="file" accept=".md,.xlsx" disabled={busy} onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              setRows([]);
              setMapped({});
              setError("");
              setReading(true);
              try {
                setRows(await readCharacterImport(file));
              } catch (cause) {
                setError(cause instanceof Error ? cause.message : "تعذّرت قراءة الملف.");
              } finally {
                setReading(false);
              }
            }} />
          )}
        </AdminField>
        <AdminField label="النطاق للأسماء اللي بدون نطاق في الملف">
          {({ id }) => (
            <AdminSelect id={id} disabled={busy || scopes.isPending} value={defaultScope} onChange={(event) => setDefaultScope(event.target.value)}>
              <option value="">اختر النطاق</option>
              <option value={ALL_SCOPES}>كل نطاقات العالم</option>
              {options.map((scope) => <option key={scope.id} value={scope.id}>{scope.name}</option>)}
            </AdminSelect>
          )}
        </AdminField>
        {unknownScopes.map(([key, value]) => (
          <AdminField key={key} label={`النطاق للأسماء المكتوب لها «${value}»`}>
            {({ id }) => (
              <AdminSelect id={id} disabled={busy || scopes.isPending} value={mapped[key] ?? ""} onChange={(event) => {
                const choice = event.target.value;
                setMapped((current) => ({ ...current, [key]: choice }));
              }}>
                <option value="">اختر النطاق</option>
                <option value={ALL_SCOPES}>كل نطاقات العالم</option>
                {options.map((scope) => <option key={scope.id} value={scope.id}>{scope.name}</option>)}
              </AdminSelect>
            )}
          </AdminField>
        ))}
        {scopes.isError && <p role="alert">تعذّر تحميل النطاقات. <button type="button" onClick={() => void scopes.refetch()}>أعد المحاولة</button></p>}
      </AdminDrawerSection>
      {rows.length > 0 && (
        <AdminDrawerSection number={2} title={`معاينة ${Math.min(rows.length, 20)} من ${rows.length} شخصية`}>
          <ul className="max-h-64 divide-y overflow-y-auto text-small">
            {preview.slice(0, 20).map(({ row, scope, valid }) => (
              <li className="flex justify-between gap-3 py-2" key={row.location}>
                <span>{row.forms.join("، ")}</span>
                <span>{scope?.name ?? (valid ? "كل النطاقات" : "النطاق يحتاج تحديد")}</span>
              </li>
            ))}
          </ul>
          {unresolved && <p role="alert" className="text-small">{unresolved.row.location} — {unresolved.row.scope ? `اختر النطاق للأسماء المكتوب لها «${unresolved.row.scope}».` : "اختر نطاق للأسماء اللي بدون نطاق في الملف."}</p>}
        </AdminDrawerSection>
      )}
      {error && <p role="alert" className="rounded-xl bg-brand-coral-tint p-3 text-small">{error}</p>}
    </AdminDrawer>
  );
}
