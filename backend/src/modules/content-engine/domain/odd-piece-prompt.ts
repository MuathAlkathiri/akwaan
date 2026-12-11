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
 * Odd-piece fact claims are written by the engine, never by the model: one
 * existence claim per vehicle. Players only answer *where* the odd part is;
 * generation numbers and "this part comes from car X" are not player-facing
 * and cannot be web-proven for an AI edit (staging batch 6b171072 blocked 3/5
 * items on exactly those claims).
 */
export function buildOddPieceFactualClaims(input: {
  targetVehicleLabel: string;
  intruderVehicleLabel: string;
}): string[] {
  const target = input.targetVehicleLabel.trim();
  const intruder = input.intruderVehicleLabel.trim();
  const claims = [`The ${target} is a real production car model.`];
  if (intruder && intruder.toLowerCase() !== target.toLowerCase()) {
    claims.push(`The ${intruder} is a real production car model.`);
  }
  return claims;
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
