import { createHash } from 'crypto';

/**
 * Neutral player-facing Arabic prompts for القطعة الدخيلة (Odd Piece V2).
 *
 * Owner rule (staging job 6b16e11da5c86bd1e52599c0): the prompt only tells
 * players that there is an intruder part to find — never a location (front,
 * rear, interior, console, dashboard), a part name, a count ("pair"), or a car.
 */
export const ODD_PIECE_PROMPT_POOL = [
  'في هالصورة قطعة دخيلة من سيارة ثانية، حدّدها.',
  'فيه قطعة في الصورة ما تنتمي لهالسيارة، حدّدها.',
  'وحدة من القطع في الصورة دخيلة من سيارة ثانية، أشّر عليها.',
] as const;

export type OddPiecePrompt = (typeof ODD_PIECE_PROMPT_POOL)[number];

/**
 * Deterministically picks one neutral prompt from {@link ODD_PIECE_PROMPT_POOL}
 * from a stable identity key so batches are varied without relying on model
 * wording or randomness.
 */
export function selectOddPiecePrompt(input: {
  targetVehicleIdentity: string;
  intruderPartIdentity: string;
}): OddPiecePrompt {
  const key = `${input.targetVehicleIdentity.trim().toLowerCase()}|${input.intruderPartIdentity.trim().toLowerCase()}`;
  const digest = createHash('sha256').update(key).digest();
  const index = digest.readUInt32BE(0) % ODD_PIECE_PROMPT_POOL.length;
  return ODD_PIECE_PROMPT_POOL[index];
}

/**
 * Safety-net filter for odd-piece factual claims: drops any claim that talks
 * about the edited image / photo state (which cannot be web-verified before
 * the image exists and is already guaranteed by the pixel-lock compositor).
 */
export const ODD_PIECE_EDIT_STATE_CLAIM_PATTERN =
  /\b(only|unchanged|changed|rest of|remain(s|ing)?|edit(ed|ing)?|composit(e|ed|ing)?|swap(ped|ping)?|replac(ed|ing)?|photos?|images?|pictures?)\b/i;

export function buildOddPieceFallbackClaim(input: {
  targetVehicleLabel: string;
  intruderVehicleLabel: string;
}): string {
  return `The ${input.targetVehicleLabel.trim()} and the ${input.intruderVehicleLabel.trim()} are different vehicle models.`;
}

/**
 * Keeps only real-world car/part claims and drops edit/photo-state claims.
 * Falls back to a single deterministic car-only claim if every model claim was
 * dropped.
 */
export function filterOddPieceFactualClaims(
  claims: readonly string[],
  input: {
    targetVehicleLabel: string;
    intruderVehicleLabel: string;
  },
): string[] {
  const kept = claims
    .map((claim) => claim.trim())
    .filter(
      (claim) =>
        Boolean(claim) && !ODD_PIECE_EDIT_STATE_CLAIM_PATTERN.test(claim),
    );
  return kept.length ? kept : [buildOddPieceFallbackClaim(input)];
}

/**
 * Stable library signature for an odd-piece draft, keyed on vehicle + part
 * identities rather than the shared neutral prompt text.
 *
 * Returns `null` for non-odd-piece drafts or drafts missing identity fields.
 */
export function oddPieceLibrarySignature(
  draft: Record<string, unknown> | null | undefined,
): string | null {
  if (!draft) return null;
  const mode = (draft.answerPayload as { mode?: unknown } | undefined)?.mode;
  if (mode !== 'odd_piece') return null;
  const mp = draft.mechanicPayload as
    | {
        targetVehicleIdentity?: unknown;
        intruderVehicleIdentity?: unknown;
        intruderPartIdentity?: unknown;
      }
    | undefined;
  const target =
    typeof mp?.targetVehicleIdentity === 'string'
      ? mp.targetVehicleIdentity.trim()
      : '';
  const intruder =
    typeof mp?.intruderVehicleIdentity === 'string'
      ? mp.intruderVehicleIdentity.trim()
      : '';
  const part =
    typeof mp?.intruderPartIdentity === 'string'
      ? mp.intruderPartIdentity.trim()
      : '';
  if (!target || !intruder || !part) return null;
  return `odd-piece: ${target} + ${intruder} (${part})`;
}
