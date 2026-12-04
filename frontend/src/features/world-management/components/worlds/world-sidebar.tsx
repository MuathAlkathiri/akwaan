"use client";

import { useMemo, useState } from "react";

import { AdminButton, AdminCard } from "@/components/admin";

import { EntityFormDialog, RowSkeleton, SearchToolbar } from "../shared";
import { WorldCard } from "./world-card";
import { WorldForm } from "./world-form";
import type { World } from "../../types";

interface WorldSidebarProps {
  worlds: World[];
  isLoading: boolean;
  selectedWorldId?: string;
  onSelect: (worldId: string) => void;
}

export function WorldSidebar({
  worlds,
  isLoading,
  selectedWorldId,
  onSelect,
}: WorldSidebarProps) {
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);

  const filteredWorlds = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return worlds;
    return worlds.filter((world) => world.name.toLowerCase().includes(query));
  }, [worlds, search]);

  return (
    <AdminCard className="flex flex-col gap-2.5 p-3.5 sm:px-3.5">
      <SearchToolbar
        placeholder="ابحث عن عالم"
        value={search}
        onChange={setSearch}
        action={
          <AdminButton variant="primary" onClick={() => setAddOpen(true)}>
            + عالم
          </AdminButton>
        }
      />

      {isLoading ? (
        <RowSkeleton rows={3} />
      ) : (
        <ul className="flex flex-col gap-0.5">
          {filteredWorlds.map((world) => (
            <li key={world.id}>
              <WorldCard
                world={world}
                selected={world.id === selectedWorldId}
                onSelect={() => onSelect(world.id)}
              />
            </li>
          ))}
          {!filteredWorlds.length && (
            <li className="p-3 text-center text-small text-brand-slate">
              ما فيه عالم بهالاسم.
            </li>
          )}
        </ul>
      )}

      <EntityFormDialog open={addOpen} onOpenChange={setAddOpen} title="إضافة عالم">
        <WorldForm onSuccess={() => setAddOpen(false)} />
      </EntityFormDialog>
    </AdminCard>
  );
}
