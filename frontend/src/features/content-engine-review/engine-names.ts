import { useQuery } from "@tanstack/react-query";

import { getAuthoringOptions, type EngineAuthoringOptions } from "./api";

/**
 * Arabic names for the engine's keys. Every surface of the studio shows
 * «عالم الأنمي · هجوم العمالقة», never `anime / attack-on-titan`. The names come
 * from the same authoring-options response the batch form already loads, so
 * this adds no request of its own once that is cached.
 */
export interface EngineNames {
  world: (worldKey: string | null | undefined) => string | null;
  scope: (scopeKey: string | null | undefined, worldKey?: string | null) => string | null;
  mechanic: (mechanicKey: string | null | undefined) => string | null;
  /** Named Worlds, for filter dropdowns. */
  worlds: { key: string; name: string }[];
  /** A World's named Scopes, for filter dropdowns. */
  scopesOf: (worldKey: string | null | undefined) => { key: string; name: string }[];
}

export const EMPTY_ENGINE_NAMES: EngineNames = {
  world: () => null,
  scope: () => null,
  mechanic: () => null,
  worlds: [],
  scopesOf: () => [],
};

export function buildEngineNames(options: EngineAuthoringOptions | undefined): EngineNames {
  if (!options) return EMPTY_ENGINE_NAMES;
  const worlds = new Map<string, string>();
  const scopes = new Map<string, string>();
  const scopesByKey = new Map<string, string>();
  const mechanics = new Map<string, string>();
  const scopeLists = new Map<string, Map<string, string>>();

  const addScope = (worldKey: string, scopeKey: string, name: string | null) => {
    if (!name) return;
    const list = scopeLists.get(worldKey) ?? new Map<string, string>();
    list.set(scopeKey, name);
    scopeLists.set(worldKey, list);
    scopes.set(`${worldKey}/${scopeKey}`, name);
    if (!scopesByKey.has(scopeKey)) scopesByKey.set(scopeKey, name);
  };

  for (const world of options.worlds ?? []) {
    if (world.name) worlds.set(world.worldKey, world.name);
    for (const scope of world.scopes ?? []) addScope(world.worldKey, scope.scopeKey, scope.name);
  }
  for (const scope of options.scopes ?? []) addScope(scope.worldKey, scope.scopeKey, scope.name);
  for (const mechanic of options.mechanics ?? []) {
    if (!mechanic.name) continue;
    mechanics.set(mechanic.mechanicKey, mechanic.name);
    for (const alias of mechanic.aliases ?? []) {
      if (!mechanics.has(alias)) mechanics.set(alias, mechanic.name);
    }
  }

  return {
    world: (key) => (key ? (worlds.get(key) ?? null) : null),
    scope: (key, worldKey) =>
      key
        ? ((worldKey ? scopes.get(`${worldKey}/${key}`) : undefined) ??
          scopesByKey.get(key) ??
          null)
        : null,
    mechanic: (key) => (key ? (mechanics.get(key) ?? null) : null),
    worlds: [...worlds].map(([key, name]) => ({ key, name })),
    scopesOf: (worldKey) =>
      worldKey
        ? [...(scopeLists.get(worldKey) ?? [])].map(([key, name]) => ({ key, name }))
        : [],
  };
}

export function useEngineNames(): EngineNames {
  const options = useQuery<EngineAuthoringOptions>({
    queryKey: ["content-engine-options"],
    queryFn: getAuthoringOptions,
    staleTime: 5 * 60_000,
  });
  return buildEngineNames(options.data);
}

interface BatchTarget {
  worldKey?: string | null;
  scopeKey?: string | null;
  mechanicKey?: string | null;
}

/**
 * A batch or candidate read the way a person says it: «النطاق · المكانيكا».
 * A key with no name stays out rather than leaking into the sentence; when
 * nothing is named the caller shows the technical keys in monospace instead.
 */
export function batchTitle(names: EngineNames, target: BatchTarget | null | undefined): string | null {
  if (!target) return null;
  const parts = [
    names.scope(target.scopeKey, target.worldKey),
    names.mechanic(target.mechanicKey),
  ].filter((part): part is string => Boolean(part));
  return parts.length ? parts.join(" · ") : null;
}

/** The technical form of the same target, for monospace «تفاصيل تقنية». */
export function batchKeys(target: BatchTarget | null | undefined): string {
  if (!target) return "";
  return [
    [target.worldKey, target.scopeKey].filter(Boolean).join(" / "),
    target.mechanicKey,
  ]
    .filter(Boolean)
    .join(" · ");
}
