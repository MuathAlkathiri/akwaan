import { isRetiredMechanic } from "@/features/live-game-session/match/challenge-identity";
import type {
  ChallengePresentation,
  ChallengeType,
  World,
  WorldChallengeConfiguration,
} from "../types";

/**
 * Payload builders. Forms collect values; these turn them into the exact request
 * bodies the API expects, so no component assembles a payload inline.
 */

export const EMPTY_PRESENTATION: ChallengePresentation = {
  inputType: "phone-multiple-choice",
  timerSeconds: null,
  soundPack: null,
  revealStyle: null,
};

function optionalText(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export interface WorldFormValues {
  name: string;
  slug: string;
  description?: string;
  status: World["status"];
  soundPack?: string;
  timerProfile?: string;
  toneProfile?: string;
}

export function buildWorldPayload(values: WorldFormValues) {
  return {
    name: values.name.trim(),
    slug: values.slug,
    description: optionalText(values.description),
    status: values.status,
    soundPack: optionalText(values.soundPack),
    timerProfile: optionalText(values.timerProfile),
    toneProfile: optionalText(values.toneProfile),
  };
}

export interface ScopeFormValues {
  name: string;
  slug: string;
  description?: string;
  status: World["status"];
  excludedChallengeTypeIds: string[];
}

export function buildScopePayload(values: ScopeFormValues) {
  return {
    name: values.name.trim(),
    slug: values.slug,
    description: optionalText(values.description),
    status: values.status,
    excludedChallengeTypeIds: values.excludedChallengeTypeIds,
  };
}

export interface ChallengeTypeFormValues {
  name: string;
  slug: string;
  description?: string;
  family: ChallengeType["family"];
  itemStructure: ChallengeType["itemStructure"];
  answerMode: ChallengeType["answerMode"];
  scoringRuleId: string;
  status: ChallengeType["status"];
  defaultPresentation: ChallengePresentation;
}

export function buildChallengeTypePayload(values: ChallengeTypeFormValues) {
  return {
    name: values.name.trim(),
    slug: values.slug,
    description: optionalText(values.description),
    family: values.family,
    itemStructure: values.itemStructure,
    answerMode: values.answerMode,
    scoringRuleId: values.scoringRuleId,
    status: values.status,
    defaultPresentation: values.defaultPresentation,
  };
}

export interface WorldChallengeConfigurationFormValues {
  challengeTypeId: string;
  slotKey: WorldChallengeConfiguration["slotKey"];
  sortOrder: number;
  isEnabled: boolean;
  displayName?: string;
  description?: string;
}

/**
 * Runtime fields remain global. Only player-facing copy may vary by World.
 */
export function buildConfigurationPayload(
  values: WorldChallengeConfigurationFormValues,
  _isUpdate = false,
) {
  return {
    challengeTypeId: values.challengeTypeId,
    slotKey: values.slotKey,
    displayName: optionalText(values.displayName),
    description: optionalText(values.description),
    sortOrder: values.sortOrder,
    isEnabled: values.isEnabled,
  };
}

/**
 * Whether an author may pick this mechanic — for a board slot or a ContentItem.
 *
 * A retired mechanic is not offered for anything new. Whatever an existing
 * record already holds (`keptIds`) stays offered, so the record still reads
 * truthfully and its author can untick it.
 */
export function offeredToAuthors(
  challengeType: Pick<ChallengeType, "id" | "slug">,
  keptIds: readonly string[] = [],
): boolean {
  return (
    !isRetiredMechanic(challengeType.slug) || keptIds.includes(challengeType.id)
  );
}
