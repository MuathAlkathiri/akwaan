import {
  BOMB_IMAGE_SLOT,
  resolveMediaRequirements,
} from './media-requirements';
import { evaluateCandidateMedia } from './candidate-media-plan';
import { familyModalityOf } from '../application/content-engine-review.service';

/**
 * Owner's batch, 2026-11-30: «مين في اللحظة المشهورة؟» came out with no
 * picture at all and sat there ready to approve. Its own cognitive task,
 * printed on the card, reads «الوجه أو القميص يكفي».
 *
 * Media slots are declared per mechanic. القنبلة and اكشفني declare one, so
 * every card of theirs is asked for a picture. اقرأ خصمك and مين أقرب declare
 * none — and 112 active image families are drawn through those two. Nothing
 * asked any of them for the picture their question is about.
 */
describe('an image family is asked for an image, whatever its mechanic', () => {
  it('adds a required picture where the mechanic declares none', () => {
    const without = resolveMediaRequirements({
      mechanicKey: 'read-your-opponent',
      scopeKey: 'champions-league',
    });
    expect(without).toEqual([]);

    const withFamily = resolveMediaRequirements({
      mechanicKey: 'read-your-opponent',
      scopeKey: 'champions-league',
      familyModality: 'image',
    });
    expect(withFamily).toHaveLength(1);
    expect(withFamily[0]).toMatchObject({
      slotKey: BOMB_IMAGE_SLOT,
      purpose: 'gameplay',
      required: true,
      mediaType: 'image',
    });
    // Found or supplied, never generated: the subject is a real person, club
    // or place, and a drawn likeness is not one.
    expect(withFamily[0].acquisition).toEqual(['retrieve', 'upload']);
  });

  it('leaves a text family exactly as it was', () => {
    for (const modality of [undefined, null, 'text', 'composed-visual']) {
      expect(
        resolveMediaRequirements({
          mechanicKey: 'read-your-opponent',
          scopeKey: 'champions-league',
          familyModality: modality,
        }),
      ).toEqual([]);
    }
  });

  /**
   * A composed family draws its own picture and already answers to
   * COMPOSED_VISUAL_MISSING. Asking it for an upload would ask a reviewer to
   * supply what the engine makes.
   */
  it('never asks a composed family for an upload', () => {
    expect(
      resolveMediaRequirements({
        mechanicKey: 'read-your-opponent',
        scopeKey: 'champions-league',
        familyModality: 'composed-visual',
      }),
    ).toEqual([]);
  });

  /**
   * القنبلة already demands one. A second slot would ask a reviewer for two
   * pictures of one question.
   */
  it('adds nothing where the mechanic already demands a picture', () => {
    const bombOnly = resolveMediaRequirements({
      mechanicKey: 'bomb',
      scopeKey: 'champions-league',
    });
    const bombWithFamily = resolveMediaRequirements({
      mechanicKey: 'bomb',
      scopeKey: 'champions-league',
      familyModality: 'image',
    });
    expect(bombWithFamily).toEqual(bombOnly);
    expect(
      bombWithFamily.filter(
        (slot) => slot.purpose === 'gameplay' && slot.mediaType === 'image',
      ),
    ).toHaveLength(1);
  });
});

describe('the readiness gate now sees the missing picture', () => {
  const candidate = (familyModality?: string) => ({
    mechanicKey: 'read-your-opponent',
    scopeKey: 'champions-league',
    familyModality,
    draft: { prompt: { ar: 'مين في اللحظة المشهورة؟' } },
    mediaPlan: [],
    mediaReviewRevision: 0,
  });

  it('calls a picture-less image card not ready', () => {
    const readiness = evaluateCandidateMedia(candidate('image'));
    expect(readiness.governed).toBe(true);
    expect(readiness.ready).toBe(false);
    expect(readiness.requiredSlotKeys).toContain(BOMB_IMAGE_SLOT);
    expect(readiness.blockers.length).toBeGreaterThan(0);
  });

  /** The reviewer needs somewhere to put the picture, not only a refusal. */
  it('offers the slot to upload into', () => {
    const readiness = evaluateCandidateMedia(candidate('image'));
    const slot = readiness.slots.find((s) => s.slotKey === BOMB_IMAGE_SLOT);
    expect(slot).toBeDefined();
    expect(slot!.uploadSupported).toBe(true);
  });

  it('leaves a text card ungoverned and ready, as before', () => {
    const readiness = evaluateCandidateMedia(candidate(undefined));
    expect(readiness.governed).toBe(false);
    expect(readiness.ready).toBe(true);
  });
});

/**
 * The owner's own batch, 2026-12-01: «في أي موسم لبس برشلونة هذا القميص
 * الأساسي؟» under مين أقرب — a good question with no shirt to look at and no
 * way to upload one.
 *
 * Those candidates were generated before the generator stamped a modality on
 * the assigned slot, so the stamp alone would leave every batch already paid
 * for exactly as broken. `familyModalityOf` falls back to the catalogue.
 */
describe('a candidate generated before the stamp existed', () => {
  const lookup = (familyKey: string) =>
    familyKey === 'kit-season' ? 'image' : undefined;

  it('reads the modality from the catalogue when none was stamped', () => {
    const authoring = { assignedSlot: { familyKey: 'kit-season' } };
    expect(familyModalityOf(authoring)).toBeUndefined();
    expect(familyModalityOf(authoring, lookup)).toBe('image');
  });

  it('prefers the stamp when both are there', () => {
    expect(
      familyModalityOf(
        { assignedSlot: { familyKey: 'kit-season', familyModality: 'text' } },
        lookup,
      ),
    ).toBe('text');
  });

  it('names nothing for a candidate with no assigned slot at all', () => {
    expect(familyModalityOf(null, lookup)).toBeUndefined();
    expect(familyModalityOf({}, lookup)).toBeUndefined();
    expect(familyModalityOf({ assignedSlot: {} }, lookup)).toBeUndefined();
  });
});
