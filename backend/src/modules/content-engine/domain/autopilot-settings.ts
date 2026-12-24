import type {
  AutopilotSettings,
  AutopilotSettingsPatch,
} from './autopilot.types';
import { ENGINE_AUTOPILOT_ENABLED } from './content-engine.constants';

/** Whose batches the hourly round starts: `createdBy` on the job. */
export const AUTOPILOT_ACTOR_ID = 'autopilot';

/** The challenges a round may make questions for. */
export const AUTOPILOT_MECHANICS = [
  'read-your-opponent',
  'closest',
  'bomb',
  'marhala',
] as const;

/** Where the panel starts (owner, 2026-12-24). */
export const DEFAULT_AUTOPILOT_SETTINGS: AutopilotSettings = {
  enabled: false,
  dailyMoneySar: 5,
  dailySearches: 200,
  maxWaiting: 100,
  stockTarget: 30,
  mechanicKeys: ['read-your-opponent', 'closest'],
  excludedWorldKeys: ['cars'],
};

export const AUTOPILOT_LIMITS = {
  dailyMoneySar: [1, 50],
  dailySearches: [10, 2000],
  maxWaiting: [10, 500],
  stockTarget: [5, 200],
} as const;

const NUMBER_NAMES: Record<keyof typeof AUTOPILOT_LIMITS, string> = {
  dailyMoneySar: 'السقف اليومي للموديل',
  dailySearches: 'السقف اليومي للبحث',
  maxWaiting: 'أقصى عدد ينتظر المراجعة',
  stockTarget: 'هدف المخزون',
};

/** What is wrong with a change to the settings, in Arabic, or null. */
export function settingsProblem(
  patch: AutopilotSettingsPatch,
  worldKeys: readonly string[],
): string | null {
  for (const key of Object.keys(
    NUMBER_NAMES,
  ) as (keyof typeof AUTOPILOT_LIMITS)[]) {
    const value = patch[key];
    if (value === undefined) continue;
    if (!Number.isInteger(value)) {
      return `${NUMBER_NAMES[key]} لازم يكون رقم صحيح`;
    }
    const [min, max] = AUTOPILOT_LIMITS[key];
    if (value < min || value > max) {
      return `${NUMBER_NAMES[key]} لازم يكون بين ${min} و${max}`;
    }
  }
  const { mechanicKeys, excludedWorldKeys } = patch;
  if (mechanicKeys && !mechanicKeys.length) return 'اختر تحدي واحد على الأقل';
  const allowed: readonly string[] = AUTOPILOT_MECHANICS;
  if (mechanicKeys?.some((key) => !allowed.includes(key))) {
    return 'هذا التحدي ما يدخل في التوليد التلقائي';
  }
  if (excludedWorldKeys?.some((key) => !worldKeys.includes(key))) {
    return 'فيه عالم غير معروف';
  }
  return null;
}

/** The server's own switch; the owner's is `enabled` in the settings. */
export function autopilotKeyOn(config?: {
  get<T>(key: string): T | undefined;
}): boolean {
  return ['true', '1', 'yes', 'on'].includes(
    config?.get<string>(ENGINE_AUTOPILOT_ENABLED)?.trim().toLowerCase() ?? '',
  );
}
