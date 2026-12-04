"use client";

import { useMemo, useState } from "react";

import { AdminButton, AdminCard, AdminErrorBanner } from "@/components/admin";
import { EmptyState } from "@/components/shared";

import { useChallengeTypes } from "../../hooks/use-world-content";
import { WorkspaceSection } from "../shared/workspace-section";
import {
  EntityFormDialog,
  PermanentDeletionDialog,
  RowSkeleton,
  SearchToolbar,
} from "../shared";
import { ChallengeTypeTable } from "./challenge-type-card";
import { ChallengeTypeForm } from "./challenge-type-form";
import type { ChallengeType } from "../../types";

const EMPTY_CHALLENGE_TYPES: ChallengeType[] = [];

/**
 * Global mechanic definitions, deliberately outside any World. Assigning one to a
 * World happens in the World's board tab.
 */
export function ChallengeTypeCatalog() {
  const challengeTypesQuery = useChallengeTypes();
  const challengeTypes = challengeTypesQuery.data ?? EMPTY_CHALLENGE_TYPES;
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<ChallengeType | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ChallengeType | null>(null);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return challengeTypes;
    return challengeTypes.filter(
      (challengeType) =>
        challengeType.name.toLowerCase().includes(query) ||
        challengeType.slug.includes(query),
    );
  }, [challengeTypes, search]);

  return (
    <AdminCard className="p-5 sm:px-6">
    <WorkspaceSection
      title="المكانيكا العامة"
      description="تُعرَّف مرة واحدة وتُستخدم في أكثر من عالم — الاسم الذي يراه اللاعب يُحدد داخل كل عالم"
      actions={
        <AdminButton variant="primary" onClick={() => setAddOpen(true)}>
          + إضافة مكانيكا
        </AdminButton>
      }
    >
      {challengeTypesQuery.isLoading ? (
        <RowSkeleton rows={3} />
      ) : challengeTypesQuery.isError ? (
        <AdminErrorBanner
          message={
            <>
              <b className="block">تعذر تحميل الميكانيكا</b>
              <span className="font-normal">
                لم نتمكن من جلب بيانات الميكانيكا. تحقق من تسجيل الدخول والاتصال ثم حاول مرة أخرى.
              </span>
            </>
          }
          retryLabel={challengeTypesQuery.isFetching ? "جاري المحاولة..." : "إعادة المحاولة"}
          onRetry={() => void challengeTypesQuery.refetch()}
        />
      ) : !challengeTypes.length ? (
        <EmptyState
          title="لا توجد مكانيكا بعد"
          description="ابدأ بتعريف مكانيكا واحدة، ثم أضفها إلى لوحة أي عالم."
        />
      ) : (
        <div className="flex flex-col gap-3">
          <SearchToolbar
            placeholder="ابحث عن مكانيكا"
            value={search}
            onChange={setSearch}
          />
          <ChallengeTypeTable
            challengeTypes={filtered}
            onEdit={setEditing}
            onDelete={setPendingDelete}
          />
        </div>
      )}

      <EntityFormDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        title="إضافة مكانيكا"
      >
        <ChallengeTypeForm onSuccess={() => setAddOpen(false)} />
      </EntityFormDialog>

      <EntityFormDialog
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        title="تعديل المكانيكا"
        subject={editing?.name}
      >
        {editing && (
          <ChallengeTypeForm
            key={editing.id}
            challengeType={editing}
            onSuccess={() => setEditing(null)}
          />
        )}
      </EntityFormDialog>

      {/* Blocked deletions (live Matches, running engine jobs, …) are explained
          by the dialog's server-side blockers, not decided here. */}
      <PermanentDeletionDialog
        target={
          pendingDelete
            ? {
                kind: "challengeType",
                id: pendingDelete.id,
                name: pendingDelete.name,
              }
            : null
        }
        onClose={() => setPendingDelete(null)}
      />
    </WorkspaceSection>
    </AdminCard>
  );
}
