import { COUNTRY_NAMES, CURRENCY_NAMES } from './country-answer-names.data';

/**
 * What else a spoken answer could be the name of (عالم الدول, 2026-12-25).
 *
 * A Bomb item is told apart from the other items of its run, but the mistake a
 * player makes over a flag is a country that is not in the run: Iceland for
 * Ireland, North Korea for South Korea. An item answered with a country, or
 * with a currency, is therefore told apart from all the others of its kind. So
 * is the event of a FIFA card: TOTY, TOTS and TOTW are one letter apart.
 */
export type SpokenRivals = 'country' | 'currency' | 'fifa-event';

/**
 * The events «وش اسم الحدث؟» asks in القنبلة, each way they are said
 * (`ACCEPTED` in `ai/scripts/fifa_event_cards.py`), then the events of the
 * game that sound like one of them and are never asked there.
 */
export const FIFA_EVENT_NAMES: readonly string[] = [
  'TOTY',
  'Team of the Year',
  'توتي',
  'تي او تي واي',
  'تيم اوف ذا يير',
  'فريق السنة',
  'فريق العام',
  'تشكيلة السنة',
  'TOTS',
  'Team of the Season',
  'توتس',
  'تي او تي اس',
  'تيم اوف ذا سيزن',
  'فريق الموسم',
  'تشكيلة الموسم',
  'Team of the Week',
  'TOTW',
  'تي او تي دبليو',
  'تيم اوف ذا ويك',
  'فريق الأسبوع',
  'تشكيلة الأسبوع',
  'In Form',
  'ان فورم',
  'انفورم',
  'FUT Birthday',
  'Birthday',
  'فوت بيرثداي',
  'فوت بيرث داي',
  'بيرثداي',
  'بيرث داي',
  'عيد ميلاد فوت',
  'عيد ميلاد',
  'TOTGS',
  'Team of the Group Stage',
  'تيم اوف ذا قروب ستيج',
  'Ones to Watch',
  'وانز تو ووتش',
  'OTW',
];

const NAMES: Record<SpokenRivals, readonly string[]> = {
  country: COUNTRY_NAMES,
  currency: CURRENCY_NAMES,
  'fifa-event': FIFA_EVENT_NAMES,
};

/** Only items whose bank tagged them: every other World is judged as before. */
export function spokenRivalsOf(
  acceptedAnswers: readonly string[],
  drawTags: readonly string[] | undefined,
): SpokenRivals | undefined {
  if (!drawTags?.length) return undefined;
  return (['country', 'currency', 'fifa-event'] as const).find((kind) =>
    NAMES[kind].includes(acceptedAnswers[0]),
  );
}

export const rivalNamesOf = (
  rivals: SpokenRivals | undefined,
): readonly string[] => (rivals ? NAMES[rivals] : []);
