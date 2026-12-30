import { PresentationSurfaceRequirement } from './gameplay-mode.plugin';

/**
 * Who must be ready before a challenge starts when there is no TV (owner,
 * 2026-12-30: «أكوان مصغّر» is played on the players' phones alone).
 *
 * The TV is never asked. Where a challenge waited for the TV and nobody else,
 * every phone stands in for it, so neither player's clock starts while their
 * phone is still loading. `phones` are the players' ids; without them there is
 * a TV and the challenge's own answer stands.
 */
export function phonesPresentationSurfaces(
  required: PresentationSurfaceRequirement[] | undefined,
  phones: readonly string[] | undefined,
): PresentationSurfaceRequirement[] | undefined {
  if (!required || !phones?.length) return required;
  const players = required.filter((surface) => surface.capability !== 'shared');
  if (players.length || !required.length) return players;
  return phones.map((participantId) => ({
    capability: 'shared',
    participantId,
  }));
}

/** Whether this surface has said it is ready. A phone answers for itself only. */
export function surfaceIsReady(
  surface: PresentationSurfaceRequirement,
  ready: ReadonlyArray<{ capability: string; participantId?: string }>,
): boolean {
  return ready.some(
    (entry) =>
      entry.capability === surface.capability &&
      (surface.capability !== 'shared' ||
        surface.participantId === undefined ||
        entry.participantId === surface.participantId),
  );
}
