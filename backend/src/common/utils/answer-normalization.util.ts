/**
 * Arabic-Indic and Persian digits, folded to the Latin ones.
 *
 * NFKD leaves ٧ as ٧, so «٧» and «7» graded as different answers and a player
 * typing the numeral his keyboard gives him was marked wrong. The engine's
 * answer-authoring guidance had worked around it by declaring that a numeric
 * answer belongs to another mechanic; the owner allowed numeric answers on
 * 2026-11-30, and the honest way to allow them is to grade the two scripts as
 * one number. Folding can only merge answers that are the same number written
 * in two scripts, never two different answers.
 */
const DIGIT_FOLD: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
};

export function normalizeAnswer(value: string): string {
  return value
    .replace(/\p{Cf}/gu, '')
    .replace(/[٠-٩۰-۹]/g, (digit) => DIGIT_FOLD[digit] ?? digit)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[\p{P}\p{S}]/gu, ' ')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/^the\s+/i, '')
    .replace(/^ال(?=[\u0600-\u06ff])/u, '')
    .trim();
}
