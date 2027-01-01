"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { AdminButton, AdminCard, AdminInput, AdminSelect } from "@/components/admin";

import { decideSinger, getNewSingers, newSingersKey, type NewSinger, type NewSingersPage } from "./api";

/**
 * Singers the engine met in the Saudi chart. It never guesses where a singer
 * belongs: a person confirms once, and their songs are then found like the
 * others'.
 */
export function NewSingers() {
  const client = useQueryClient();
  const page = useQuery({ queryKey: newSingersKey, queryFn: getNewSingers, staleTime: 60_000 });
  const singers = page.data?.singers ?? [];
  if (!singers.length) return null;

  const decide = async (id: string, choice: Parameters<typeof decideSinger>[1]) => {
    try {
      await decideSinger(id, choice);
      client.setQueryData<NewSingersPage>(newSingersKey, (held) =>
        held ? { ...held, singers: held.singers.filter((singer) => singer.id !== id) } : held,
      );
    } catch {
      toast.error("ما انحفظ قرارك. جرّب مرة ثانية.");
    }
  };

  return (
    <section aria-label="فنانين جدد" className="mb-6 flex flex-col gap-2">
      <h2 className="text-lead font-black text-brand-navy">{`فنانين جدد: ${singers.length}`}</h2>
      <SingerCard
        key={singers[0].id}
        singer={singers[0]}
        scopes={page.data?.scopes ?? []}
        onDecide={(choice) => decide(singers[0].id, choice)}
      />
    </section>
  );
}

function SingerCard({
  singer,
  scopes,
  onDecide,
}: {
  singer: NewSinger;
  scopes: NewSingersPage["scopes"];
  onDecide: (choice: Parameters<typeof decideSinger>[1]) => Promise<void>;
}) {
  const [nameAr, setNameAr] = useState(singer.nameAr ?? "");
  const [scopeKey, setScopeKey] = useState(singer.suggestedScopeKey ?? "");
  const [saving, setSaving] = useState(false);
  const name = nameAr.trim();
  const ready = /[\u0600-\u06ff]/.test(name) && Boolean(scopeKey);

  const send = async (choice: Parameters<typeof decideSinger>[1]) => {
    setSaving(true);
    await onDecide(choice);
    setSaving(false);
  };

  return (
    <AdminCard className="flex flex-col gap-3" data-testid="new-singer">
      <div>
        <h3 className="text-h3 font-black text-brand-navy">
          <bdi>{singer.nameLatin}</bdi>
        </h3>
        <p className="text-body text-brand-slate">
          {`${singer.evidence.songs} أغاني طوّلت في القائمة السعودية: `}
          <bdi>{singer.evidence.examples.join("، ")}</bdi>
        </p>
      </div>
      <AdminInput
        aria-label="اسم الفنان بالعربي"
        placeholder="اسم الفنان بالعربي"
        className="min-h-12"
        maxLength={80}
        value={nameAr}
        onChange={(event) => setNameAr(event.target.value)}
      />
      <AdminSelect
        aria-label="نطاق الفنان"
        className="min-h-12"
        value={scopeKey}
        onChange={(event) => setScopeKey(event.target.value)}
      >
        <option value="">اختر النطاق</option>
        {scopes.map((scope) => (
          <option key={scope.scopeKey} value={scope.scopeKey}>
            {scope.name}
          </option>
        ))}
      </AdminSelect>
      <div className="flex gap-2">
        <AdminButton
          variant="primary"
          className="min-h-12 flex-1"
          disabled={!ready || saving}
          onClick={() => void send({ status: "confirmed", scopeKey, nameAr: name })}
        >
          أضفه
        </AdminButton>
        <AdminButton
          className="min-h-12 flex-1"
          disabled={saving}
          onClick={() => void send({ status: "rejected" })}
        >
          لا تضيفه
        </AdminButton>
      </div>
    </AdminCard>
  );
}
