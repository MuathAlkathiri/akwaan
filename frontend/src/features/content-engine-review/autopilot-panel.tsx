"use client";

import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { AdminButton, AdminCard } from "@/components/admin";
import { cn } from "@/lib/utils";

import {
  getAutopilot,
  resumeAutopilot,
  updateAutopilot,
  type AutopilotHold,
  type AutopilotSettings,
  type AutopilotView,
} from "./api";
import { autopilotStatus, needsFamiliesByWorld, needsLook } from "./autopilot";
import { ARABIC, shortfallWords } from "./engine-blockers";
import { MISSING_DISPLAY_NAME, useEngineNames, type EngineNames } from "./engine-names";
import { extractApiError } from "./job-status-helpers";
import { FIELD } from "./production-list";

const QUERY_KEY = ["content-engine-autopilot"];

const NUMBERS = [
  ["dailyMoneySar", "السقف اليومي للموديل (ر.س)"],
  ["dailySearches", "السقف اليومي للبحث"],
  ["maxWaiting", "أقصى عدد ينتظر المراجعة"],
  ["stockTarget", "هدف المخزون"],
] as const;

/** Why a cell has nothing to ask from. */
const NO_FAMILY_LEFT: Record<string, string> = {
  NO_FAMILIES: "ما لها عوائل",
  ALL_FAMILIES_USED_UP: "خلصت أسئلة عوائلها",
  ALL_FAMILIES_FULL: "عوائلها امتلت",
  ALL_FAMILIES_PAUSED: "عوائلها موقوفة",
};

const NOT_SAVED = "ما انحفظ التغيير. جرّب مرة ثانية.";

/**
 * A change whose answer is the whole view, which then replaces the one on the
 * page. Changes go one after the other, so the last answer holds them all.
 */
function useChange<Input>(send: (input: Input) => Promise<AutopilotView>) {
  const client = useQueryClient();
  const change = useMutation({
    mutationFn: (input: Input) => send(input),
    scope: { id: "content-engine-autopilot" },
    onSuccess: async (view) => {
      // A read that began before the change would put the old view back.
      await client.cancelQueries({ queryKey: QUERY_KEY });
      client.setQueryData(QUERY_KEY, view);
    },
  });
  const { message } = extractApiError(change.error, NOT_SAVED);
  return { ...change, refusal: change.isError ? (ARABIC.test(message) ? message : NOT_SAVED) : null };
}

function Refusal({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="text-small font-semibold text-brand-bronze">
      {children}
    </p>
  );
}

/**
 * The hourly automatic generation: its switch, one line on what it is doing or
 * why it stands still, what only the owner can bring back, and its settings.
 */
export function AutopilotPanel() {
  const names = useEngineNames();
  const query = useQuery({
    queryKey: QUERY_KEY,
    queryFn: getAutopilot,
    staleTime: 30_000,
    refetchInterval: 60_000,
    // The interval rests behind another tab, and «قبل 5 دقايق» would be old.
    refetchOnWindowFocus: true,
  });
  const power = useChange(updateAutopilot);
  const view = query.data;

  // The page can be newer than the server for a few minutes.
  if (query.isError && extractApiError(query.error, "").status === 404) return null;

  return (
    <AdminCard aria-labelledby="autopilot-heading" data-testid="autopilot-panel" className="mb-6 space-y-4 text-brand-navy">
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-3">
          <h2 id="autopilot-heading" className="font-display text-h3 font-black">
            التوليد التلقائي
          </h2>
          {view && (
            <button
              type="button"
              role="switch"
              aria-checked={view.settings.enabled}
              aria-labelledby="autopilot-heading"
              disabled={!view.serverKey || power.isPending}
              onClick={() => power.mutate({ enabled: !view.settings.enabled })}
              className={cn(
                "flex h-11 w-20 shrink-0 items-center rounded-full border-2 border-brand-navy p-1 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple disabled:cursor-not-allowed disabled:opacity-50",
                view.settings.enabled ? "justify-end bg-brand-mint" : "bg-brand-wash",
              )}
            >
              <span aria-hidden className="size-8 rounded-full border-2 border-brand-navy bg-white" />
            </button>
          )}
        </div>
        {query.isPending && <div className="h-6 animate-pulse rounded-xl bg-brand-wash" />}
        {/* Judged at the moment it was read: by the clock now, a round read halfway would look lost. */}
        {view && <p className="text-body">{autopilotStatus(view, names, new Date(query.dataUpdatedAt))}</p>}
        {power.refusal && <Refusal>{power.refusal}</Refusal>}
        {query.isError && <Refusal>ما قدرنا نقرأ حالة التوليد التلقائي</Refusal>}
      </div>
      {view && names.worlds.length > 0 && (
        <>
          <NeedsLook holds={needsLook(view)} names={names} />
          <NeedsFamilies groups={needsFamiliesByWorld(view, names)} names={names} />
          <Settings view={view} names={names} />
        </>
      )}
    </AdminCard>
  );
}

const cellNames = (hold: AutopilotHold, names: EngineNames) => ({
  world: names.world(hold.worldKey) ?? MISSING_DISPLAY_NAME,
  scope: names.scope(hold.scopeKey, hold.worldKey) ?? MISSING_DISPLAY_NAME,
  mechanic: names.mechanic(hold.mechanicKey) ?? MISSING_DISPLAY_NAME,
});

/** «طلع 2 من 15، مرتين ورا بعض: …», or how many of a family's were accepted. */
function whyStopped({ detail, familyName, reasonCode, problem }: AutopilotHold, scope: string): string | null {
  if (!detail) return problem?.message ?? null;
  if ("decided" in detail)
    return `${familyName ?? MISSING_DISPLAY_NAME}: قبلت ${detail.approved} من آخر ${detail.decided}`;
  const words: Record<string, string> = shortfallWords(scope);
  const reason = words[reasonCode ?? ""] ?? problem?.message;
  return `طلع ${detail.produced} من ${detail.asked}، مرتين ورا بعض${reason ? `: ${reason}` : ""}`;
}

function NeedsLook({ holds, names }: { holds: AutopilotHold[]; names: EngineNames }) {
  if (!holds.length) return null;
  return (
    <section aria-labelledby="autopilot-look">
      <h3 id="autopilot-look" className="text-body font-bold">
        تحتاج نظرتك ({holds.length})
      </h3>
      <ul className="mt-2 divide-y divide-brand-mist border-y border-brand-mist">
        {holds.map((hold) => {
          const { world, scope, mechanic } = cellNames(hold, names);
          const title = [world, scope, mechanic].join(" · ");
          return (
            <HoldLine key={holdKey(hold)} hold={hold} title={hold.familyName ? `${title} · ${hold.familyName}` : title}>
              <p className="text-body font-bold">{title}</p>
              <p className="text-small">{whyStopped(hold, scope)}</p>
            </HoldLine>
          );
        })}
      </ul>
    </section>
  );
}

function NeedsFamilies({
  groups,
  names,
}: {
  groups: ReturnType<typeof needsFamiliesByWorld>;
  names: EngineNames;
}) {
  if (!groups.length) return null;
  return (
    <details className="text-small">
      <summary className="cursor-pointer font-bold">
        تحتاج عوائل ({groups.reduce((sum, { holds }) => sum + holds.length, 0)})
      </summary>
      <div className="mt-3 space-y-4">
        {groups.map(({ worldKey, name, holds }) => (
          <div key={worldKey} role="group" aria-label={name}>
            <h3 className="font-bold">{name}</h3>
            <ul className="divide-y divide-brand-mist">
              {holds.map((hold) => {
                const { scope, mechanic } = cellNames(hold, names);
                const title = `${scope} · ${mechanic}`;
                return (
                  <HoldLine key={holdKey(hold)} hold={hold} title={`${name} · ${title}`}>
                    <p>{`${title}: ${NO_FAMILY_LEFT[hold.reasonCode ?? ""] ?? NO_FAMILY_LEFT.NO_FAMILIES}`}</p>
                  </HoldLine>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </details>
  );
}

const holdKey = ({ worldKey, scopeKey, mechanicKey, familyKey }: AutopilotHold) =>
  [worldKey, scopeKey, mechanicKey, familyKey].join("/");

/** One cell or family, and «رجّعها»: back in the rounds, counted from now. */
function HoldLine({ hold, title, children }: { hold: AutopilotHold; title: string; children: ReactNode }) {
  const resume = useChange(resumeAutopilot);
  const { worldKey, scopeKey, mechanicKey, familyKey } = hold;
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3" data-testid="autopilot-hold">
      <div className="min-w-0 flex-1 basis-48">
        {children}
        {resume.refusal && <Refusal>{resume.refusal}</Refusal>}
      </div>
      <AdminButton
        size="sm"
        aria-label={`رجّعها: ${title}`}
        disabled={resume.isPending}
        onClick={() => resume.mutate({ worldKey, scopeKey, mechanicKey, ...(familyKey ? { familyKey } : {}) })}
      >
        رجّعها
      </AdminButton>
    </li>
  );
}

function Settings({ view, names }: { view: AutopilotView; names: EngineNames }) {
  const { mechanicKeys, excludedWorldKeys } = view.settings;
  const worldKeys = names.worlds.map(({ key }) => key);
  return (
    <details className="text-small">
      <summary className="cursor-pointer font-bold">الإعدادات</summary>
      <div className="mt-3 space-y-5">
        <div className="flex flex-wrap gap-4">
          {NUMBERS.map(([setting, label]) => (
            <NumberField key={setting} setting={setting} label={label} view={view} />
          ))}
        </div>
        <TickBoxes
          legend="التحديات"
          choices={view.mechanicChoices.map((key) => ({ key, name: names.mechanic(key) ?? MISSING_DISPLAY_NAME }))}
          ticked={mechanicKeys}
          patch={(ticked) => ({ mechanicKeys: ticked })}
        />
        <TickBoxes
          legend="العوالم"
          choices={names.worlds}
          ticked={worldKeys.filter((key) => !excludedWorldKeys.includes(key))}
          patch={(ticked) => ({ excludedWorldKeys: worldKeys.filter((key) => !ticked.includes(key)) })}
        />
      </div>
    </details>
  );
}

/** Saved when it is left. A refused number says why, and the old one is back. */
function NumberField({
  setting,
  label,
  view,
}: {
  setting: (typeof NUMBERS)[number][0];
  label: string;
  view: AutopilotView;
}) {
  const save = useChange(updateAutopilot);
  /** What is being typed; null shows the saved number. */
  const [typed, setTyped] = useState<string | null>(null);
  const saved = view.settings[setting];
  const [min, max] = view.limits[setting];
  const leave = () => {
    if (typed === null) return;
    if (Number(typed) === saved) return setTyped(null);
    save.mutate(
      { [setting]: Number(typed) },
      { onSettled: () => setTyped((now) => (now === typed ? null : now)) },
    );
  };
  return (
    <div className="space-y-1">
      <label className="flex flex-col gap-1 text-caption font-bold">
        {label}
        <input
          type="number"
          min={min}
          max={max}
          className={cn(FIELD, "w-32")}
          value={typed ?? saved}
          onChange={(event) => setTyped(event.target.value)}
          onBlur={leave}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
        />
      </label>
      {save.refusal && <Refusal>{save.refusal}</Refusal>}
    </div>
  );
}

/** Ticked is included. A tick shows at once and is saved by itself. */
function TickBoxes({
  legend,
  choices,
  ticked,
  patch,
}: {
  legend: string;
  choices: Array<{ key: string; name: string }>;
  ticked: string[];
  patch: (ticked: string[]) => Partial<AutopilotSettings>;
}) {
  const save = useChange((next: string[]) => updateAutopilot(patch(next)));
  const shown = save.isPending ? save.variables : ticked;
  return (
    <fieldset>
      <legend className="text-caption font-bold">{legend}</legend>
      <div className="grid gap-x-4 sm:grid-cols-2 lg:grid-cols-3">
        {choices.map(({ key, name }) => (
          <label key={key} className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              className="size-5 shrink-0 accent-brand-navy"
              checked={shown.includes(key)}
              onChange={(event) =>
                save.mutate(event.target.checked ? [...shown, key] : shown.filter((one) => one !== key))
              }
            />
            {name}
          </label>
        ))}
      </div>
      {save.refusal && <Refusal>{save.refusal}</Refusal>}
    </fieldset>
  );
}
