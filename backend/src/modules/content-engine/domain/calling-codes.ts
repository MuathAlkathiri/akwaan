import { createHash } from 'crypto';
import { countryName } from './country-names';

/**
 * «مين يتصل؟»: the country calling codes of the ITU's list (E.164), for the
 * countries people here call or are called from (owner, 2026-12-28). A code
 * two countries share (+1, +7) is left out: the answer would be both.
 * Each group is countries believable in one another's place.
 */
export const CALLING_CODES_SOURCE = {
  name: 'ITU-T E.164',
  url: 'https://www.itu.int/pub/T-SP-E.164D',
} as const;

// prettier-ignore
export const CALLING_CODE_GROUPS: readonly Readonly<Record<string, string>>[] = [
  { ae: '971', kw: '965', qa: '974', bh: '973', om: '968', ye: '967', jo: '962', lb: '961', sy: '963' },
  { eg: '20', ma: '212', dz: '213', tn: '216', ly: '218', sd: '249' },
  { gb: '44', fr: '33', de: '49', it: '39', es: '34', nl: '31', ch: '41', se: '46', gr: '30', tr: '90' },
  { in: '91', pk: '92', bd: '880', id: '62', ph: '63', my: '60', th: '66', cn: '86', jp: '81', kr: '82' },
  { ke: '254', et: '251', ng: '234', za: '27', br: '55', mx: '52', au: '61' },
];

export interface CallingCodeFact {
  key: string;
  variant: 'who-calls' | 'which-code';
  name: string;
  value: string;
  valueKey: string;
  difficulty: 'easy' | 'medium';
  quote: string;
}

/** «+90» stays in that order inside an Arabic sentence. */
const shown = (code: string): string => `\u200e+${code}`;

const EASY = ['ae', 'kw', 'qa', 'bh', 'eg', 'gb', 'tr', 'in'];

export function callingCodeFacts(): CallingCodeFact[] {
  return CALLING_CODE_GROUPS.flatMap((group) =>
    Object.entries(group).flatMap(([iso2, code]) => {
      const country = countryName(iso2)!;
      const both = {
        difficulty: EASY.includes(iso2)
          ? ('easy' as const)
          : ('medium' as const),
        quote: `${country}: +${code}`,
      };
      return [
        {
          ...both,
          key: `${iso2}-who-calls`,
          variant: 'who-calls' as const,
          name: shown(code),
          value: country,
          valueKey: iso2,
        },
        {
          ...both,
          key: `${iso2}-which-code`,
          variant: 'which-code' as const,
          name: country,
          value: shown(code),
          valueKey: code,
        },
      ];
    }),
  );
}

/** The answers of the country's own group, in an order of this fact's own. */
export function wrongCallers(key: string): { value: string; reason: string }[] {
  const [iso2] = key.split('-');
  const asksCode = key.endsWith('-which-code');
  const group = CALLING_CODE_GROUPS.find((one) => one[iso2])!;
  return Object.entries(group)
    .filter(([other]) => other !== iso2)
    .map(([other, code]) => ({
      value: asksCode ? shown(code) : countryName(other)!,
      reason: `${shown(code)} مفتاح ${countryName(other)}.`,
      rank: createHash('sha256').update(`${key}|${other}`).digest('hex'),
    }))
    .sort((a, b) => (a.rank < b.rank ? -1 : 1))
    .map(({ value, reason }) => ({ value, reason }));
}
