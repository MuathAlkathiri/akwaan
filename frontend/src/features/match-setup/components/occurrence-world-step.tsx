"use client";

import Image from "next/image";
import { Check, Layers, Puzzle } from "lucide-react";
import { LookButton } from "@/components/look/look-button";
import { getMediaUrl } from "@/lib/api/media-url";
import { cn } from "@/lib/utils";
import { ARABIC_NOUNS, arabicNoun } from "@/lib/arabic-plural";
import { WorldArtworkPending } from "@/features/worlds/components/world-cover";
import { JourneyError } from "@/features/worlds/components/journey-error";
import { usePlayableWorlds } from "@/features/worlds/hooks/use-player-catalog";
import { playableWorlds } from "@/features/worlds/utils/featured-worlds";
import type { PlayableWorld } from "@/features/worlds/types";
import {
  SCOPES_PER_OCCURRENCE,
  occurrenceLabel,
} from "../state/match-setup-draft";
import { useScopeAvailability } from "../api/setup-content-check";
import { SetupEmpty, SetupLoading, SetupSection } from "./setup-section";

/**
 * Choosing the World of one occurrence.
 *
 * A World may be chosen for more than one occurrence, so nothing is deduplicated
 * and nothing is disabled because it was already used: the second Anime is a
 * separate occurrence with its own Scopes and its own four board positions. The
 * step names which occurrence is being configured so a repeat never looks like a
 * mistake.
 *
 * A World this account has fewer than four unused Scopes left in cannot be
 * picked: four Scopes is what an occurrence is made of.
 */
export function OccurrenceWorldStep({
  occurrenceIndex,
  selectedWorldId,
  alreadyChosenWorldIds,
  onChoose,
}: {
  occurrenceIndex: number;
  selectedWorldId: string | null;
  /** Worlds already used at earlier occurrences, labelled rather than blocked. */
  alreadyChosenWorldIds: string[];
  onChoose: (worldId: string) => void;
}) {
  const query = usePlayableWorlds();
  const worlds = query.isSuccess ? playableWorlds(query.data) : [];
  const availability = useScopeAvailability(worlds.map((world) => world.id));
  // Unknown (still loading, or the read failed) never blocks: Match creation
  // checks the same thing on the server.
  const usedUp = (worldId: string) => {
    const open = availability.data?.get(worldId)?.openScopeCount;
    return open !== undefined && open < SCOPES_PER_OCCURRENCE;
  };

  return (
    <SetupSection
      title={`اختر ${occurrenceLabel(occurrenceIndex)}`}
      // From the second World on, when repeating one becomes possible.
      {...(occurrenceIndex > 0
        ? { description: "تقدر تكرّر نفس العالم في محطة ثانية." }
        : {})}
    >
      {query.isLoading ? (
        <SetupLoading />
      ) : query.isError ? (
        <JourneyError
          title="ما قدرنا نحمّل العوالم"
          description="تأكد من اتصالك وجرّب مرة ثانية."
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : worlds.length ? (
        <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {worlds.map((world) => (
            <li key={world.id}>
              <WorldChoiceCard
                world={world}
                selected={world.id === selectedWorldId}
                repeated={alreadyChosenWorldIds.includes(world.id)}
                usedUp={usedUp(world.id)}
                onChoose={onChoose}
              />
            </li>
          ))}
        </ul>
      ) : (
        <SetupEmpty>لا توجد عوالم جاهزة للعب بعد.</SetupEmpty>
      )}
    </SetupSection>
  );
}

function WorldChoiceCard({
  world,
  selected,
  repeated,
  usedUp = false,
  onChoose,
}: {
  world: PlayableWorld;
  selected: boolean;
  repeated: boolean;
  /** Fewer than four unused Scopes left for this account. */
  usedUp?: boolean;
  onChoose: (worldId: string) => void;
}) {
  const cover = getMediaUrl(world.banner?.url ?? world.icon?.url);
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={world.name}
      disabled={usedUp}
      data-used-up={usedUp ? "true" : undefined}
      onClick={() => onChoose(world.id)}
      className={cn(
        "group relative flex h-full w-full flex-col overflow-hidden rounded-[28px] bg-[var(--look-surface-3)] text-right text-white transition-transform duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--look-gold)] motion-reduce:transition-none",
        usedUp
          ? "cursor-not-allowed opacity-60"
          : selected
            ? "ring-4 ring-[var(--look-gold-deep)]"
            : "hover:-translate-y-1 motion-reduce:hover:translate-y-0",
      )}
    >
      {/* The same pending plate the home grid uses. A World waiting for artwork
          must not look like two different problems on two screens. */}
      <span
        className="relative mb-3 block h-32 w-full overflow-hidden bg-[var(--look-edge)]"
        data-has-artwork={cover ? "true" : "false"}
      >
        {cover ? (
          <Image
            src={cover}
            alt=""
            fill
            unoptimized
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover"
          />
        ) : (
          <WorldArtworkPending />
        )}
        {selected && (
          <span className="absolute left-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-[var(--look-gold)] text-[color:var(--look-ink)]">
            <Check className="h-5 w-5" aria-hidden />
          </span>
        )}
      </span>
      <span className="flex flex-1 flex-col gap-2 px-5 pb-5">
        <span className="flex items-center gap-2">
          <span className="block text-[23px] leading-[34px] [font-family:var(--look-title-font)]">
            {world.name}
          </span>
          {repeated && (
            <span className="rounded-full bg-[var(--look-edge)] px-3 py-0.5 text-small font-bold text-[color:var(--look-lavender-soft)]">
              مُختار في محطة أخرى
            </span>
          )}
        </span>
        {usedUp && (
          <span
            data-testid="world-used-up"
            className="text-small font-bold text-[color:var(--look-gold)]"
          >
            ما بقى فيه 4 نطاقات جديدة لكم.
          </span>
        )}
        {world.description && (
          <span className="line-clamp-2 text-small leading-ui text-[color:var(--look-on-soft)]">
            {world.description}
          </span>
        )}
        <span className="mt-auto flex flex-wrap gap-3 pt-1 text-small font-bold text-[color:var(--look-on-soft)]">
          <span className="inline-flex items-center gap-1.5">
            <Layers className="h-4 w-4" aria-hidden />
            <span className="akwaan-numeral">{world.scopeCount}</span>{" "}
            {arabicNoun(world.scopeCount, ARABIC_NOUNS.scope)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Puzzle className="h-4 w-4" aria-hidden />
            <span className="akwaan-numeral">
              {world.challengeConfigurationCount}
            </span>{" "}
            {arabicNoun(
              world.challengeConfigurationCount,
              ARABIC_NOUNS.challenge,
            )}
          </span>
        </span>
      </span>
    </button>
  );
}

/** Back out of a World step without losing the other occurrences. */
export function StepFooter({
  onBack,
  backDisabled,
  children,
}: {
  onBack: () => void;
  backDisabled?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[28px] bg-[var(--look-surface-3)] px-6 py-4">
      {/* One step above the bar it lies on. */}
      <LookButton
        tone="quiet"
        disabled={backDisabled}
        onClick={onBack}
        className="bg-[var(--look-edge)] hover:bg-[var(--look-track)]"
      >
        رجوع
      </LookButton>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}
