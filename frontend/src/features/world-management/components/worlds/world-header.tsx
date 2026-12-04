"use client";

import { useState } from "react";

import { AdminButton } from "@/components/admin";

import {
  EntityFormDialog,
  EntityStatusBadge,
  PermanentDeletionDialog,
  ReadinessBadge,
} from "../shared";
import { WorldReadinessGuide } from "../readiness";
import { WorldAvatar } from "./world-avatar";
import { WorldForm } from "./world-form";
import { WorldStats } from "./world-stats";
import type { World } from "../../types";

/**
 * The top of the World's detail card: who it is, the two actions on it
 * (delete in coral, here rather than on every list row), and its readiness.
 */
export function WorldHeader({
  world,
  onNavigate,
}: {
  world: World;
  onNavigate?: (target: "board" | "content" | "scopes" | "mechanics") => void;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-4">
        <WorldAvatar world={world} size="lg" />
        <div className="min-w-[14rem] flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-[26px] font-extrabold leading-snug">
              {world.name}
            </h2>
            <EntityStatusBadge status={world.status} />
            <ReadinessBadge readiness={world.readiness?.readiness} />
          </div>
          <WorldStats world={world} variant="detailed" className="text-sm" />
        </div>
        <div className="flex items-center gap-2">
          <AdminButton variant="primary" onClick={() => setEditOpen(true)}>
            تعديل
          </AdminButton>
          <AdminButton
            variant="destructive"
            aria-label={`حذف ${world.name}`}
            onClick={() => setDeleting(true)}
          >
            حذف
          </AdminButton>
        </div>
      </div>

      <WorldReadinessGuide world={world} onNavigate={onNavigate} />

      <EntityFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        title="تعديل العالم"
        subject={world.name}
      >
        <WorldForm world={world} onSuccess={() => setEditOpen(false)} />
      </EntityFormDialog>

      <PermanentDeletionDialog
        target={deleting ? { kind: "world", id: world.id, name: world.name } : null}
        onClose={() => setDeleting(false)}
      />
    </div>
  );
}
