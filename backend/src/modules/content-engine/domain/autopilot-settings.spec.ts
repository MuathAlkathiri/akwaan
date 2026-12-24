import type { AutopilotSettingsPatch } from './autopilot.types';
import {
  DEFAULT_AUTOPILOT_SETTINGS,
  autopilotKeyOn,
  settingsProblem,
} from './autopilot-settings';

describe('automatic generation settings', () => {
  const problem = (patch: AutopilotSettingsPatch) =>
    settingsProblem(patch, ['food', 'cars']);

  it('starts off, on the values the owner approved', () => {
    expect(DEFAULT_AUTOPILOT_SETTINGS).toEqual({
      enabled: false,
      dailyMoneySar: 5,
      dailySearches: 200,
      maxWaiting: 100,
      stockTarget: 30,
      mechanicKeys: ['read-your-opponent', 'closest'],
      excludedWorldKeys: ['cars'],
    });
  });

  it('accepts the starting values', () => {
    expect(problem(DEFAULT_AUTOPILOT_SETTINGS)).toBeNull();
  });

  it.each([
    [{ dailyMoneySar: 51 }, 'السقف اليومي للموديل لازم يكون بين 1 و50'],
    [{ dailySearches: 9 }, 'السقف اليومي للبحث لازم يكون بين 10 و2000'],
    [{ maxWaiting: 0 }, 'أقصى عدد ينتظر المراجعة لازم يكون بين 10 و500'],
    [{ stockTarget: 7.5 }, 'هدف المخزون لازم يكون رقم صحيح'],
    [{ mechanicKeys: [] }, 'اختر تحدي واحد على الأقل'],
    [
      { mechanicKeys: ['first-note'] },
      'هذا التحدي ما يدخل في التوليد التلقائي',
    ],
    [{ excludedWorldKeys: ['nope'] }, 'فيه عالم غير معروف'],
  ])('refuses %j', (patch, message) => {
    expect(problem(patch)).toBe(message);
  });
});

describe('the server key', () => {
  const key = (value?: string) =>
    autopilotKeyOn({ get: <T>() => value as T | undefined });

  it('is on only when it says so', () => {
    expect(['true', '1', 'yes', ' ON '].map(key)).toEqual([
      true,
      true,
      true,
      true,
    ]);
    expect(['false', '0', '', 'enabled', undefined].map(key)).toEqual([
      false,
      false,
      false,
      false,
      false,
    ]);
    expect(autopilotKeyOn()).toBe(false);
  });
});
