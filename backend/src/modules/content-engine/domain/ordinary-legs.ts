import {
  QASSA_ATHAR_PAYLOAD_VARIANT,
  type QassaAtharAnimalPayload,
} from '../../live-game-sessions/domain/qassa-athar-content';
import type {
  ClaimVerificationResult,
  FactVerificationResult,
} from './fact-verification.types';

/**
 * How many legs an animal of «خمّن المخفي» has follows from its class: a bird
 * has two, a horse four. Searching for it costs a search and a paid read, and
 * the pages rarely say it in words.
 *
 * Only the ordinary number is settled here, and only for an animal nobody
 * would argue about. Anything else is searched for as before: another number,
 * a class with no fixed number (reptiles, amphibians), a mammal of the water,
 * and every mammal below. The class itself is still searched for, so a wrong
 * class never passes on the strength of its legs.
 */
export const SETTLED_BY_FIXED_RULE = 'SETTLED_BY_FIXED_RULE';

const LEGS_OF_CLASS: Readonly<Record<string, number>> = {
  bird: 2,
  mammal: 4,
  insect: 6,
  arachnid: 8,
  fish: 0,
};

/** Flippers, wings, arms or two legs to stand on: four is wrong or arguable. */
const NOT_PLAINLY_FOUR = [
  // No hind legs, or flippers
  'whale|dolphin|porpoise|orca|narwhal|beluga|vaquita|baiji|cachalot',
  'seal|sea lion|walrus|manatee|dugong|sea cow',
  'حوت|دلفين|دولفين|اوركا|خنزير البحر|كركدن البحر|فقمه|كلب البحر|عجل البحر|اسد البحر|فيل البحر|فظ|خروف البحر|بقره البحر|اطوم|ناقه البحر',
  // Hops or stands on two
  'kangaroo|wallaby|wallaroo|quokka|pademelon|potoroo|bettong|jerboa|springhare|hopping mouse|pangolin',
  'كنغر|كنغرو|كنغارو|كانغارو|كنقر|كنجر|كانجارو|ولب|والابي|كوكا|يربوع|جربوع|بنغول|بنغولين|ام قرفه',
  // Wings
  'bat|flying fox',
  'خفاش|وطواط|ثعلب طائر',
  // Arms and hands
  'human|man|ape|gorilla|chimpanzee|chimp|bonobo|orangutan|gibbon|siamang|monkey|baboon|mandrill|macaque|lemur|sifaka|indri|tarsier|loris|galago|bushbaby|marmoset|tamarin|capuchin|langur|colobus|gelada|sloth',
  'انسان|قرد|قرده|غوريلا|شمبانزي|بونوبو|اورانغوتان|اورانجوتان|اورانغوتانغ|جيبون|غيبون|سعلاه|بابون|رباح|سعدان|ميمون|ماندريل|مكاك|ليمور|ترسير|لوريس|كسلان',
].join('|');
/** Young ones of these are counted differently. */
const NOT_GROWN = 'caterpillar|larva|maggot|grub|nymph|يرقه|دوده|يسروع|حوريه';

const named = (words: string) =>
  new RegExp(`(?:^| )(?:ال)?(?:${words})(?:s|es)?(?= |$)`);
const FOUR_IN_DOUBT = named(NOT_PLAINLY_FOUR);
const YOUNG = named(NOT_GROWN);

const plain = (value: string) =>
  value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/** Whether these legs are the ordinary number for this animal, beyond doubt. */
export function legsFollowFromClass(
  values: Readonly<Record<string, unknown>>,
  names: readonly string[],
): boolean {
  const usual = LEGS_OF_CLASS[String(values.class)];
  if (usual === undefined || values.legs !== usual) return false;
  const text = names.map(plain).filter(Boolean);
  // Known by its English name too, or nothing here can be sure which it is.
  if (!text.some((name) => /[a-z]{3}/.test(name))) return false;
  if (text.some((name) => YOUNG.test(name))) return false;
  return (
    values.class !== 'mammal' ||
    (values.habitat !== 'sea' &&
      values.habitat !== 'freshwater' &&
      !text.some((name) => FOUR_IN_DOUBT.test(name)))
  );
}

/** The engine's own legs claim: `qassaAtharFactualClaims`. */
const isLegsClaim = (claim: string) =>
  /^عدد أرجل .+ البالغ \d+$/.test(claim.trim()) ||
  / ليس له أرجل$/.test(claim.trim());

/** The claims to search for, and the one its class settles, if it does. */
export function splitOrdinaryLegs(
  draft: unknown,
  claims: readonly string[],
): { web: string[]; settled: string[] } {
  const payload = (
    draft as { mechanicPayload?: Partial<QassaAtharAnimalPayload> } | null
  )?.mechanicPayload;
  const web = [...claims];
  // Another challenge's claims are not even read.
  if (payload?.variant !== QASSA_ATHAR_PAYLOAD_VARIANT || !payload.values)
    return { web, settled: [] };
  const legs = claims.filter(isLegsClaim);
  // The name stands in the claim itself, in both languages.
  if (!legsFollowFromClass(payload.values, [payload.animalId ?? '', ...legs]))
    return { web, settled: [] };
  return { web: claims.filter((claim) => !isLegsClaim(claim)), settled: legs };
}

/** What was searched for, with the settled claims beside it. */
export function withRuleSettledClaims(
  result: FactVerificationResult,
  settled: readonly string[],
): FactVerificationResult {
  if (!settled.length) return result;
  const ruled: ClaimVerificationResult[] = settled.map((claim) => ({
    claim,
    state: 'SUPPORTED',
    evidence: [],
    attempts: 0,
    reason: SETTLED_BY_FIXED_RULE,
  }));
  return { ...result, claims: [...result.claims, ...ruled] };
}
