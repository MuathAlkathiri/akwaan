"use client";

import { useId, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  AdminButton,
  AdminCard,
  AdminErrorBanner,
  AdminPageHeader,
  AdminTextarea,
} from "@/components/admin";
import { useEngineNames } from "@/features/content-engine-review/engine-names";
import { messageOf } from "@/features/content-engine-review/publish-candidate";

import {
  getTaste,
  MAX_NOTE_LENGTH,
  removeFavourite,
  saveNote,
  tasteKey,
  type TasteNote,
  type WorldTaste,
} from "./api";

/** The server's words; without an answer the browser's own are English. */
const notSaved = (error: unknown): string =>
  (error as { response?: unknown }).response
    ? messageOf(error)
    : "ما انحفظ. تأكد من النت وجرّب مرة ثانية.";

/**
 * «ذوقي»: what the engine is told about the owner's taste. One note for every
 * World and one a World, with what the owner's own decisions say beside it.
 */
export function OwnerTasteScreen() {
  const page = useQuery({ queryKey: tasteKey, queryFn: getTaste });

  return (
    <div className="mx-auto max-w-2xl">
      <AdminPageHeader
        title="ذوقي"
        subtitle="المحرك يقرأ هذي الملاحظات قبل كل دفعة أسئلة."
        className="mb-4"
      />
      {page.isError ? (
        <AdminErrorBanner message="ما قدرنا نجيب ذوقك." onRetry={() => void page.refetch()} />
      ) : page.isPending ? (
        <AdminCard className="py-10 text-center text-body text-brand-slate">جاري التحميل…</AdminCard>
      ) : (
        <div className="space-y-3">
          <NoteCard name="كل العوالم" note={page.data.every} />
          {page.data.worlds.map((world) => (
            <NoteCard
              key={world.worldKey}
              name={world.name}
              note={world}
              numbers={<Numbers world={world} />}
            >
              <WorldLessons world={world} />
            </NoteCard>
          ))}
        </div>
      )}
    </div>
  );
}

function NoteCard({
  name,
  note,
  numbers,
  children,
}: {
  name: string;
  note: TasteNote;
  numbers?: ReactNode;
  children?: ReactNode;
}) {
  const client = useQueryClient();
  const titleId = useId();
  /** What is typed; null while the note is only read. */
  const [draft, setDraft] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: (text: string) => saveNote(note.worldKey, { text, updatedAt: note.updatedAt }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: tasteKey });
      setDraft(null);
    },
  });
  const edit = (text: string | null) => {
    save.reset();
    setDraft(text);
  };

  return (
    <AdminCard aria-labelledby={titleId} className="space-y-3">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h2 id={titleId} className="text-h3 font-black text-brand-navy">
          {name}
        </h2>
        {draft === null && (
          <AdminButton size="sm" onClick={() => edit(note.text)}>
            عدّل
          </AdminButton>
        )}
      </div>
      {numbers}
      {draft === null ? (
        <p className="whitespace-pre-line text-body leading-prose [overflow-wrap:anywhere]">
          {note.text || <span className="text-brand-slate">ما كتبت ملاحظة لهذا العالم.</span>}
        </p>
      ) : (
        <form
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            save.mutate(draft);
          }}
        >
          <AdminTextarea
            aria-label={`ملاحظة ${name}`}
            rows={6}
            maxLength={MAX_NOTE_LENGTH}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <p className="text-small text-brand-slate">
            {`${draft.length} من ${MAX_NOTE_LENGTH} حرف`}
          </p>
          {save.isError && (
            <p role="alert" className="text-small font-bold text-brand-bronze">
              {notSaved(save.error)}
            </p>
          )}
          <div className="flex gap-2">
            <AdminButton type="submit" variant="primary" className="flex-1" disabled={save.isPending}>
              {save.isPending ? "جاري الحفظ…" : "حفظ"}
            </AdminButton>
            <AdminButton className="flex-1" disabled={save.isPending} onClick={() => edit(null)}>
              إلغاء
            </AdminButton>
          </div>
        </form>
      )}
      {children}
      {note.previous.length > 0 && (
        <Fold title="نسخ قبل">
          {note.previous.map((version, index) => (
            <li key={index} className="flex items-start justify-between gap-3">
              <p className="whitespace-pre-line text-small [overflow-wrap:anywhere]">
                {version.text || "بدون ملاحظة"}
              </p>
              <AdminButton size="sm" onClick={() => edit(version.text)}>
                رجّعها
              </AdminButton>
            </li>
          ))}
        </Fold>
      )}
    </AdminCard>
  );
}

function Numbers({ world }: { world: WorldTaste }) {
  return (
    <dl className="grid grid-cols-3 gap-2 text-center">
      {[
        ["قبلت", world.accepted],
        ["رفضت", world.rejected],
        ["عجبك", world.favourites],
      ].map(([label, value]) => (
        <div key={label} className="flex flex-col-reverse rounded-xl bg-brand-wash px-2 py-2">
          <dt className="text-small text-brand-slate">{label}</dt>
          <dd className="text-h3 font-black text-brand-navy">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function WorldLessons({ world }: { world: WorldTaste }) {
  const names = useEngineNames();
  const client = useQueryClient();
  const remove = useMutation({
    mutationFn: removeFavourite,
    onSuccess: () => client.invalidateQueries({ queryKey: tasteKey }),
  });
  return (
    <>
      {world.mostlyRejected.length > 0 && (
        <div>
          <h3 className="text-body font-bold">أنواع ترفضها غالبًا</h3>
          <ul className="mt-1 space-y-1 text-small text-brand-slate">
            {world.mostlyRejected.map((family) => (
              <li key={`${family.mechanicKey}/${family.name}`}>
                {`${[family.name, names.mechanic(family.mechanicKey)].filter(Boolean).join("، ")}: رفضت ${family.rejected} من ${family.decided}`}
              </li>
            ))}
          </ul>
        </div>
      )}
      {world.recentFavourites.length > 0 && (
        <Fold title="آخر اللي عجبك">
          {world.recentFavourites.map(({ candidateId, question, familyName }) => (
            <li key={candidateId} className="flex items-start justify-between gap-3">
              <div className="min-w-0 text-small [overflow-wrap:anywhere]">
                <p>{question}</p>
                {familyName && <p className="text-brand-slate">{familyName}</p>}
              </div>
              <AdminButton
                size="sm"
                aria-label={`شيل «عجبني» عن: ${question}`}
                disabled={remove.isPending}
                onClick={() => remove.mutate(candidateId)}
              >
                شيلها
              </AdminButton>
            </li>
          ))}
        </Fold>
      )}
      {remove.isError && (
        <p role="alert" className="text-small font-bold text-brand-bronze">
          {notSaved(remove.error)}
        </p>
      )}
    </>
  );
}

function Fold({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details>
      <summary className="flex min-h-12 cursor-pointer items-center text-body font-bold">{title}</summary>
      <ul className="space-y-3 pb-1">{children}</ul>
    </details>
  );
}
