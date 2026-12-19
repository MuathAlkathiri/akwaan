import type { TrialPack } from "./pack";
import type { ChallengeResult, TrialResult } from "./rules";

/**
 * What this phone remembers of a pack: the challenges finished so far, and the
 * first full result, which is the one that is shared however often the player
 * tries again. Anything unreadable — another version, half a file, a browser
 * that blocks storage — reads as nothing saved.
 */
export interface TrialSave {
  progress: ChallengeResult[] | null;
  first: TrialResult | null;
}

const NOTHING: TrialSave = { progress: null, first: null };

const keyOf = (pack: TrialPack) => `akwaan:trial:${pack.id}:v${pack.version}`;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

const isSide = (value: unknown) =>
  value === null || value === "player" || value === "opponent";

const isChallengeResult = (value: unknown): value is ChallengeResult =>
  isObject(value) &&
  isSide(value.winner) &&
  typeof value.points === "number" &&
  typeof value.max === "number";

const isTrialResult = (value: unknown): value is TrialResult =>
  isObject(value) &&
  isSide(value.winner) &&
  typeof value.score === "number" &&
  typeof value.max === "number" &&
  isObject(value.wins) &&
  typeof value.wins.player === "number" &&
  typeof value.wins.opponent === "number";

export function readTrialSave(pack: TrialPack): TrialSave {
  try {
    const stored: unknown = JSON.parse(
      window.localStorage.getItem(keyOf(pack)) ?? "{}",
    );
    if (!isObject(stored)) return NOTHING;
    const { progress = null, first = null } = stored;
    const progressOk =
      progress === null ||
      (Array.isArray(progress) &&
        progress.length > 0 &&
        progress.length < pack.challenges.length &&
        progress.every(isChallengeResult));
    const firstOk = first === null || isTrialResult(first);
    return progressOk && firstOk
      ? { progress: progress as ChallengeResult[] | null, first }
      : NOTHING;
  } catch {
    return NOTHING;
  }
}

function write(pack: TrialPack, save: TrialSave) {
  try {
    window.localStorage.setItem(keyOf(pack), JSON.stringify(save));
  } catch {
    // Blocked or full: the trial plays on, it just cannot be picked up later.
  }
}

export function saveProgress(
  pack: TrialPack,
  results: ChallengeResult[] | null,
) {
  write(pack, { ...readTrialSave(pack), progress: results });
}

/** Keeps the first result ever reached on this phone, and returns it. */
export function saveFirstResult(
  pack: TrialPack,
  result: TrialResult,
): TrialResult {
  const save = readTrialSave(pack);
  if (save.first) return save.first;
  write(pack, { ...save, first: result });
  return result;
}
