"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";

import {
  AdminButton,
  AdminCard,
  AdminDrawer,
  AdminDrawerSection,
  AdminErrorBanner,
  AdminField,
  AdminInput,
  AdminPageHeader,
  AdminSelect,
  AdminTextarea,
} from "@/components/admin";
import { AdminTable } from "@/components/shared";
import { extractApiError } from "@/features/content-engine-review/job-status-helpers";
import { useScopes, useWorlds } from "@/features/world-management/hooks/use-world-content";

import { CharacterImportDrawer } from "./character-import-drawer";
import { useAnswerAliases, useDeleteAnswerAlias, useSaveAnswerAlias } from "./api";
import {
  ALIAS_KINDS,
  ALIAS_KIND_LABELS,
  aliasKindLabel,
  aliasSaveError,
  aliasToDraft,
  draftProblems,
  EMPTY_ALIAS_DRAFT,
  filterAliases,
  isDraftDirty,
  MAX_FORMS,
  normalizeAnswer,
  toAliasInput,
  type AliasDraft,
  type AliasFilter,
  type AnswerAlias,
} from "./model";

const WORLD_KEY = "akwaan.answerAliases.worldId";
const ar = (value: number) => String(value);

/**
 * The spellings a World accepts as one answer. A player who types «رونالدو»
 * for «كريستيانو رونالدو» should not lose the round to spelling; this is where
 * the owner says which spellings are the same answer.
 */
export function AnswerAliasesScreen() {
  const worlds = useWorlds();
  const options = useMemo(
    () => (worlds.data ?? []).filter((world) => world.status !== "archived"),
    [worlds.data],
  );
  const [worldId, setWorldId] = useState<string>("");
  useEffect(() => {
    if (worldId || options.length === 0) return;
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(WORLD_KEY);
    } catch {
      // No storage: start from the first World.
    }
    setWorldId(options.some((world) => world.id === stored) ? stored! : options[0].id);
  }, [options, worldId]);
  const chooseWorld = (id: string) => {
    setWorldId(id);
    // A Scope filter belongs to the World it was chosen in.
    setFilter((current) => ({ ...current, scopeId: "" }));
    try {
      window.localStorage.setItem(WORLD_KEY, id);
    } catch {
      // Remembering is a convenience.
    }
  };

  const [filter, setFilter] = useState<AliasFilter>({ scopeId: "", kind: "" });
  const aliases = useAnswerAliases(worldId || undefined, filter);
  const scopes = useScopes(worldId || undefined);
  const scopeName = (id: string) => scopes.data?.find((scope) => scope.id === id)?.name ?? "نطاق محذوف";
  const remove = useDeleteAnswerAlias(worldId);
  const [query, setQuery] = useState("");
  const [importing, setImporting] = useState(false);
  const [editing, setEditing] = useState<AnswerAlias | "new" | null>(null);
  const visible = useMemo(() => filterAliases(aliases.data ?? [], query), [aliases.data, query]);
  const worldName = options.find((world) => world.id === worldId)?.name ?? "";

  return (
    <>
      <AdminPageHeader
        title="الإجابات البديلة"
        subtitle="طرق كتابة ثانية لنفس الإجابة. لما يكتب اللاعب أي وحدة منها، تنحسب صح."
        actions={
          <div className="flex flex-wrap gap-2">
            <AdminButton disabled={!worldId} onClick={() => setImporting(true)}>
              استيراد شخصيات
            </AdminButton>
            <AdminButton variant="primary" disabled={!worldId} onClick={() => setEditing("new")}>
              + إجابة جديدة
            </AdminButton>
          </div>
        }
      />

      <AdminCard className="mb-4 bg-brand-wash text-small leading-prose" data-testid="aliases-scope-note">
        تشتغل في الأسئلة اللي يكتب فيها اللاعب الإجابة بنفسه (تحدي «المرحلة»). الفروق البسيطة مثل
        الهمزات والتاء المربوطة و«ال» التعريف تنحسب لحالها، فما تحتاج تكتبها هنا — هنا للأسماء
        المختلفة فعلاً: «رونالدو» و«كريستيانو» و«CR7».
        <br />
        وإذا حددت النوع والنطاقات، يصير الاسم من اقتراحات «الكومبو»: يكتب اللاعب أول حرفين ويختار الاسم
        بدل ما يكتبه كامل.
      </AdminCard>

      {worlds.isError ? (
        <AdminErrorBanner message="ما قدرنا نجيب العوالم." onRetry={() => void worlds.refetch()} />
      ) : (
        <AdminCard className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2.5">
            <AdminSelect
              aria-label="العالم"
              data-testid="aliases-world"
              value={worldId}
              onChange={(event) => chooseWorld(event.target.value)}
              className="sm:w-[240px]"
            >
              {options.map((world) => (
                <option key={world.id} value={world.id}>
                  {world.name}
                </option>
              ))}
            </AdminSelect>
            <AdminInput
              type="search"
              aria-label="ابحث في الإجابات"
              placeholder="ابحث في الإجابات"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="min-w-0 flex-1 sm:min-w-[240px]"
            />
            <AdminSelect
              aria-label="النطاق"
              data-testid="aliases-scope-filter"
              value={filter.scopeId}
              onChange={(event) => setFilter((current) => ({ ...current, scopeId: event.target.value }))}
              className="sm:w-[200px]"
            >
              <option value="">كل النطاقات</option>
              {(scopes.data ?? []).map((scope) => (
                <option key={scope.id} value={scope.id}>
                  {scope.name}
                </option>
              ))}
            </AdminSelect>
            <AdminSelect
              aria-label="النوع"
              data-testid="aliases-kind-filter"
              value={filter.kind}
              onChange={(event) => setFilter((current) => ({ ...current, kind: event.target.value }))}
              className="sm:w-[160px]"
            >
              <option value="">كل الأنواع</option>
              {ALIAS_KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {ALIAS_KIND_LABELS[kind]}
                </option>
              ))}
            </AdminSelect>
          </div>

          {aliases.isError ? (
            <AdminErrorBanner message="ما قدرنا نجيب الإجابات البديلة." onRetry={() => void aliases.refetch()} />
          ) : !worldId || aliases.isPending ? (
            <p className="py-8 text-center text-brand-slate">جاري التحميل…</p>
          ) : (
            <AdminTable
              rows={visible}
              getRowKey={(alias) => alias._id}
              caption={`الإجابات البديلة في ${worldName}`}
              empty={
                aliases.data?.length
                  ? "ما فيه إجابة تطابق البحث."
                  : `ما فيه إجابات بديلة في ${worldName} لين الحين.`
              }
              columns={[
                {
                  key: "forms",
                  header: "طرق الكتابة",
                  className: "min-w-[16rem]",
                  cell: (alias) => <Forms alias={alias} />,
                },
                {
                  key: "classification",
                  header: "النوع والنطاق",
                  className: "min-w-[9rem] text-caption",
                  cell: (alias) => (
                    <div className="flex flex-col gap-0.5" data-testid={`alias-classification-${alias._id}`}>
                      <span className="font-bold">{aliasKindLabel(alias.kind) ?? "—"}</span>
                      <span className="text-brand-slate">
                        {alias.scopeIds?.length ? alias.scopeIds.map(scopeName).join("، ") : "كل العالم"}
                      </span>
                    </div>
                  ),
                },
                {
                  key: "note",
                  header: "ملاحظة",
                  className: "min-w-[10rem] text-caption text-brand-slate",
                  cell: (alias) => alias.note || "—",
                },
                {
                  key: "actions",
                  header: <span className="sr-only">إجراءات</span>,
                  className: "whitespace-nowrap",
                  cell: (alias) => (
                    <div className="flex flex-col gap-1.5 xl:flex-row xl:justify-end xl:gap-2">
                      <AdminButton size="sm" onClick={() => setEditing(alias)}>
                        تعديل
                      </AdminButton>
                      <AdminButton
                        size="sm"
                        variant="destructive"
                        disabled={remove.isPending}
                        aria-label={`احذف ${alias.forms[0]}`}
                        onClick={() => {
                          if (!window.confirm(`تحذف «${alias.forms.join("، ")}»؟ بعدها ما تنقبل إلا الإجابة المكتوبة في السؤال.`))
                            return;
                          remove.mutate(alias._id, {
                            onSuccess: () => toast.success("انحذفت"),
                            onError: () => toast.error("ما قدرنا نحذف. جرّب مرة ثانية."),
                          });
                        }}
                      >
                        حذف
                      </AdminButton>
                    </div>
                  ),
                },
              ]}
            />
          )}
          {aliases.data && aliases.data.length > 0 && (
            <p className="text-caption text-brand-slate">{ar(aliases.data.length)} مجموعة في {worldName}</p>
          )}
        </AdminCard>
      )}

      {worldId && importing && (
        <CharacterImportDrawer worldId={worldId} worldName={worldName} onClose={() => setImporting(false)} />
      )}
      {worldId && (
        <AliasDrawer
          key={editing === null ? "closed" : editing === "new" ? "new" : editing._id}
          worldId={worldId}
          worldName={worldName}
          editing={editing}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

function Forms({ alias }: { alias: AnswerAlias }) {
  const main = alias.forms.find((form) => normalizeAnswer(form) === alias.canonicalKey) ?? alias.forms[0];
  const rest = alias.forms.filter((form) => form !== main);
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="rounded-full border-2 border-brand-navy bg-brand-lavender px-2.5 py-0.5 text-small font-bold">
        {main}
      </span>
      {rest.map((form) => (
        <span key={form} className="rounded-full border border-brand-navy bg-white px-2.5 py-0.5 text-small">
          {form}
        </span>
      ))}
    </div>
  );
}

function AliasDrawer({
  worldId,
  worldName,
  editing,
  onClose,
}: {
  worldId: string;
  worldName: string;
  editing: AnswerAlias | "new" | null;
  onClose: () => void;
}) {
  const save = useSaveAnswerAlias(worldId);
  const scopes = useScopes(worldId);
  const base = editing && editing !== "new" ? aliasToDraft(editing) : EMPTY_ALIAS_DRAFT;
  const [draft, setDraft] = useState<AliasDraft>(base);
  const [touched, setTouched] = useState(false);
  const problems = draftProblems(draft);
  const isNew = editing === "new";

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTouched(true);
    if (problems.length || save.isPending || !editing) return;
    save.mutate(
      { aliasId: isNew ? undefined : (editing as AnswerAlias)._id, input: toAliasInput(draft) },
      {
        onSuccess: () => {
          toast.success("انحفظت");
          onClose();
        },
        onError: (error) => {
          const extracted = extractApiError(error, "");
          toast.error(aliasSaveError(extracted.status, extracted.code ?? undefined));
        },
      },
    );
  };

  return (
    <AdminDrawer
      open={editing !== null}
      onOpenChange={(open) => !open && onClose()}
      title={isNew ? "إجابة جديدة" : "تعديل الإجابة"}
      subject={worldName}
      dirty={isDraftDirty(draft, base) && !save.isPending}
      onSubmit={submit}
      primaryAction={
        <AdminButton type="submit" variant="primary" disabled={save.isPending}>
          {save.isPending ? "جاري الحفظ…" : "احفظ"}
        </AdminButton>
      }
    >
      <AdminDrawerSection number={1} title="طرق الكتابة">
        <AdminField
          label="كل طريقة في سطر"
          help={`أول سطر هو الإجابة الأساسية. إلى ${ar(MAX_FORMS)} أسطر.`}
        >
          {({ id, describedBy }) => (
            <AdminTextarea
              id={id}
              aria-describedby={describedBy}
              data-testid="alias-forms"
              rows={6}
              value={draft.forms}
              onBlur={() => setTouched(true)}
              onChange={(event) => setDraft((current) => ({ ...current, forms: event.target.value }))}
              placeholder={"كريستيانو رونالدو\nرونالدو\nCR7"}
            />
          )}
        </AdminField>
        {touched && problems.length > 0 && (
          <ul className="space-y-1 rounded-xl border border-brand-navy bg-brand-coral-tint p-3 text-small font-semibold" role="alert">
            {problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        )}
      </AdminDrawerSection>
      <AdminDrawerSection number={2} title="لاقتراحات الإجابة (اختياري)">
        <AdminField
          label="النوع"
          help="حدد النوع عشان يظهر الاسم في اقتراحات «الكومبو» مع أسماء من نفس النوع."
        >
          {({ id, describedBy }) => (
            <AdminSelect
              id={id}
              aria-describedby={describedBy}
              data-testid="alias-kind"
              value={draft.kind ?? ""}
              onChange={(event) => setDraft((current) => ({ ...current, kind: event.target.value }))}
            >
              <option value="">بدون نوع</option>
              {ALIAS_KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {ALIAS_KIND_LABELS[kind]}
                </option>
              ))}
            </AdminSelect>
          )}
        </AdminField>
        <fieldset className="flex flex-col gap-1.5" data-testid="alias-scopes">
          <legend className="mb-1 text-small font-bold">النطاقات</legend>
          <p className="text-caption text-brand-slate">بدون اختيار: الاسم لكل نطاقات العالم.</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5">
            {(scopes.data ?? []).map((scope) => (
              <label key={scope.id} className="flex items-center gap-1.5 text-small">
                <input
                  type="checkbox"
                  checked={(draft.scopeIds ?? []).includes(scope.id)}
                  onChange={(event) =>
                    setDraft((current) => {
                      const others = (current.scopeIds ?? []).filter((id) => id !== scope.id);
                      return { ...current, scopeIds: event.target.checked ? [...others, scope.id] : others };
                    })
                  }
                />
                {scope.name}
              </label>
            ))}
          </div>
        </fieldset>
      </AdminDrawerSection>
      <AdminDrawerSection number={3} title="ملاحظة (اختياري)">
        <AdminField label="ليش هذي نفس الإجابة؟">
          {({ id }) => (
            <AdminInput
              id={id}
              value={draft.note}
              onChange={(event) => setDraft((current) => ({ ...current, note: event.target.value }))}
              placeholder="مثال: لقبه عند الجمهور"
            />
          )}
        </AdminField>
      </AdminDrawerSection>
    </AdminDrawer>
  );
}
