import { arabicCount, arabicNoun, type ArabicNounForms } from "@/lib/arabic-plural";

import type { AutopilotHold, AutopilotView } from "./api";
import { MISSING_DISPLAY_NAME, type EngineNames } from "./engine-names";

/** A round still open after this long has lost its server; the server agrees. */
const ROUND_OVERDUE_MS = 10 * 60_000;
/** The server starts nothing while fewer than this fit under the waiting limit. */
const SMALLEST_BATCH = 10;

const QUESTIONS: ArabicNounForms = { one: "سؤال", two: "سؤالين", few: "أسئلة", many: "سؤال", gender: "masculine" };
const MINUTES: ArabicNounForms = { one: "دقيقة", two: "دقيقتين", few: "دقايق", many: "دقيقة", gender: "feminine" };
const HOURS: ArabicNounForms = { one: "ساعة", two: "ساعتين", few: "ساعات", many: "ساعة", gender: "feminine" };

/** «سؤال واحد», «سؤالين», «3 أسئلة», «11 سؤال». */
export const questionsLabel = (count: number): string => arabicCount(count, QUESTIONS);

const before = (count: number, unit: ArabicNounForms) =>
  `قبل ${count > 2 ? `${count} ` : ""}${arabicNoun(count, unit)}`;

/** «قبل لحظات», «قبل دقيقتين», «قبل 5 ساعات». */
export function agoLabel(from: Date, now: Date): string {
  const minutes = Math.floor((now.getTime() - from.getTime()) / 60_000);
  if (minutes < 1) return "قبل لحظات";
  if (minutes < 60) return before(minutes, MINUTES);
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? before(hours, HOURS) : "قبل أكثر من يوم";
}

const CANNOT_COUNT = "ما قدر يعد الأسئلة اللي تنتظرك، ويجرّب الساعة الجاية";

/** One line: what the automatic generation is doing, or why it stands still. */
export function autopilotStatus(
  { serverKey, settings, today, waiting, lastRound }: AutopilotView,
  names: EngineNames,
  now: Date,
): string {
  if (!serverKey) return "مقفل من إعدادات السيرفر";
  if (!settings.enabled) return "مقفل";
  if (!lastRound) return "بيبدأ خلال دقيقة";
  const startedAt = new Date(lastRound.startedAt);
  if (!lastRound.finishedAt) {
    return now.getTime() - startedAt.getTime() < ROUND_OVERDUE_MS
      ? "يشتغل الحين"
      : "الجولة الأخيرة انقطعت، ويجرّب الساعة الجاية";
  }
  const spent = `${(today.spentMicros / 1_000_000).toFixed(2)} من ${settings.dailyMoneySar} ر.س`;
  switch (lastRound.stop) {
    case "waiting_full":
      if (waiting === null) return CANNOT_COUNT;
      // Decided on since: the next round goes on.
      return settings.maxWaiting - waiting < SMALLEST_BATCH
        ? `واقف: عندك ${questionsLabel(waiting)} تنتظرك`
        : `بيكمل الساعة الجاية: باقي عندك ${questionsLabel(waiting)}`;
    case "day_money":
      return `واقف لين بكرة: وصل سقف الصرف اليومي (${spent})`;
    case "day_searches":
      return `واقف لين بكرة: وصل سقف البحث اليومي (${today.searches} من ${settings.dailySearches})`;
    case "busy":
      return "يشتغل الحين: فيه دفعة ما خلصت";
    case "engine_refused":
      return `واقف: ${lastRound.problem?.message ?? "المحرك ما يقدر يولّد الحين."}`;
    case "inbox_unreadable":
      return CANNOT_COUNT;
    case "nothing_to_ask":
      return "ما فيه شي يولّده الحين: كل الخانات مكتملة أو موقفة";
    case null: {
      const asked = lastRound.batches.reduce((sum, batch) => sum + batch.asked, 0);
      const worlds = [...new Set(lastRound.batches.map((batch) => names.world(batch.worldKey)))].filter(Boolean);
      const where = worlds.length ? ` (${worlds.join("، ")})` : "";
      return `اشتغل ${agoLabel(startedAt, now)}: ${questionsLabel(asked)}${where}. صرف اليوم ${spent}`;
    }
  }
}

/** Cells that failed twice in a row, and families the owner mostly turned down. */
export const needsLook = (view: AutopilotView): AutopilotHold[] =>
  view.holds.filter((hold) => hold.state === "stopped");

/** Cells with nothing left to ask from, under their World's name. */
export function needsFamiliesByWorld(
  view: AutopilotView,
  names: EngineNames,
): Array<{ worldKey: string; name: string; holds: AutopilotHold[] }> {
  const holds = view.holds.filter((hold) => hold.state === "needs_families");
  return [...new Set(holds.map((hold) => hold.worldKey))]
    .map((worldKey) => ({
      worldKey,
      name: names.world(worldKey) ?? MISSING_DISPLAY_NAME,
      holds: holds.filter((hold) => hold.worldKey === worldKey),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "ar"));
}
