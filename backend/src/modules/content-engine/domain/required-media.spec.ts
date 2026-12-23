import { planCandidateMedia } from './candidate-media-planning';
import type { CandidateMediaSlot } from './candidate-media-plan';
import {
  MEDIA_REQUIREMENTS,
  resolveMediaRequirements,
} from './media-requirements';
import { isWorthSecondTry, missingRequiredMedia } from './required-media';

const live = {
  enrichment: true,
  imageGeneration: false,
} as Parameters<typeof planCandidateMedia>[0]['flags'];

type Target = Parameters<typeof resolveMediaRequirements>[0];

/** The plan a target gets, every required slot left empty for `reason`. */
const left = (target: Target, reason?: string) => {
  const plan = (
    planCandidateMedia({ ...target, flags: live }).mediaPlan ?? []
  ).map((slot) => ({
    ...slot,
    ...(reason && slot.required ? { failureReason: reason } : {}),
  }));
  return missingRequiredMedia(plan, resolveMediaRequirements(target));
};

describe('a required slot left empty', () => {
  const engineFills = MEDIA_REQUIREMENTS.filter((entry) =>
    entry.slots.some(
      (slot) =>
        slot.required && slot.acquisition.some((route) => route === 'retrieve'),
    ),
  ).map((entry) => entry.mechanicKey);

  it('covers every challenge whose picture or sound the engine finds', () => {
    expect([...engineFills].sort()).toEqual([
      'bomb',
      'ekshifni',
      'first-note',
      'odd-piece',
      'travel-call',
    ]);
  });

  it.each(engineFills)('parks %s with the slot’s own reason', (mechanicKey) => {
    const reason =
      mechanicKey === 'first-note'
        ? 'AUDIO_NOT_FOUND'
        : 'MEDIA_DISCOVERY_NO_RESULT';
    expect(left({ mechanicKey, scopeKey: 's' }, reason)).toMatchObject({
      mediaType: mechanicKey === 'first-note' ? 'audio' : 'image',
      failureReason: reason,
    });
  });

  it.each(['read-your-opponent', 'closest', 'marhala', 'top-5', 'combo'])(
    'parks a picture family of %s, which declares no slot itself',
    (mechanicKey) => {
      expect(
        left(
          { mechanicKey, scopeKey: 's', familyModality: 'image' },
          'MEDIA_ANSWER_VISIBLE_IN_ALL',
        ),
      ).toMatchObject({ mediaType: 'image' });
    },
  );

  it.each(['AUDIO_NOT_FOUND', 'AUDIO_SEARCH_FAILED'])(
    'parks a sound family whose search ended in %s',
    (reason) => {
      expect(
        left(
          { mechanicKey: 'marhala', scopeKey: 's', familyModality: 'audio' },
          reason,
        ),
      ).toMatchObject({ mediaType: 'audio', failureReason: reason });
    },
  );

  it.each([
    'MEDIA_DISCOVERY_NO_RESULT',
    'MEDIA_DISCOVERY_NO_CONFIDENT_MATCH',
    'MEDIA_ENRICHMENT_NOT_ATTEMPTED',
    'MEDIA_ANSWER_VISIBLE_IN_ALL',
    'MEDIA_RETRIEVAL_FAILED',
  ])('parks a picture question for %s', (reason) => {
    expect(left({ mechanicKey: 'bomb', scopeKey: 'birds' }, reason)).toEqual({
      slotKey: 'item-image',
      mediaType: 'image',
      failureReason: reason,
    });
  });

  it('asks nothing of a text question or an optional picture', () => {
    expect(left({ mechanicKey: 'closest', scopeKey: 's' })).toBeNull();
    expect(
      left(
        { mechanicKey: 'la-tahriqha', scopeKey: 's' },
        'MEDIA_DISCOVERY_NO_RESULT',
      ),
    ).toBeNull();
  });

  it('is settled by a file', () => {
    const requirements = resolveMediaRequirements({
      mechanicKey: 'bomb',
      scopeKey: 'birds',
    });
    const slot: CandidateMediaSlot = {
      slotKey: 'item-image',
      purpose: 'gameplay',
      required: true,
      status: 'resolved',
      asset: { url: '/uploads/a.jpg' },
    };
    expect(missingRequiredMedia([slot], requirements)).toBeNull();
  });
});

describe('the questions that still reach the owner with an empty slot', () => {
  it.each(['AWAITING_LOCAL_FETCH', 'AUDIO_PICK_REQUIRED'])('%s', (reason) => {
    expect(
      left({ mechanicKey: 'first-note', scopeKey: 's' }, reason),
    ).toBeNull();
    expect(
      left(
        { mechanicKey: 'marhala', scopeKey: 's', familyModality: 'audio' },
        reason,
      ),
    ).toBeNull();
  });

  it('MEDIA_UPLOAD_REQUIRED, where the family leaves the file to the owner', () => {
    expect(
      left({
        mechanicKey: 'bomb',
        scopeKey: 's',
        familyModality: 'image',
        imageAcquisition: 'upload',
      }),
    ).toBeNull();
    expect(
      left({ mechanicKey: 'marhala', scopeKey: 's', familyModality: 'audio' }),
    ).toBeNull();
  });

  it('but never that reason where the engine was to find the file', () => {
    expect(
      left({ mechanicKey: 'bomb', scopeKey: 'birds' }, 'MEDIA_UPLOAD_REQUIRED'),
    ).not.toBeNull();
  });
});

it('tries again only where a search came back short', () => {
  expect(isWorthSecondTry('MEDIA_DISCOVERY_NO_RESULT')).toBe(true);
  expect(isWorthSecondTry('AUDIO_SEARCH_FAILED')).toBe(true);
  expect(isWorthSecondTry('MEDIA_INTENT_MISSING')).toBe(false);
  expect(isWorthSecondTry('MEDIA_ENRICHMENT_NOT_ATTEMPTED')).toBe(false);
  expect(isWorthSecondTry('STORAGE_NOT_DURABLE')).toBe(false);
});
