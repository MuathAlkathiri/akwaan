import {
  FIRST_NOTE_SLUG,
  TRAVEL_CALL_SLUG,
} from '../../world-content/domain/world-content.constants';
import { usedEntityIds } from './used-entities';

const rec = (entityId: string, extra = {}) => ({
  draft: { metadata: { entityId } },
  mechanicKeys: ['closest'],
  ...extra,
});

describe('usedEntityIds', () => {
  it('counts every question this challenge made, whatever became of it', () => {
    const records = [
      rec('a'),
      rec('b', { ownerRejected: true }),
      rec('c', { mechanicKeys: ['bomb'] }),
      { draft: {} },
    ];
    expect(usedEntityIds('closest', records)).toEqual(['a', 'b']);
  });

  it('gives back what an outage dropped, to an automatic batch only', () => {
    const records = [rec('a', { serviceDropped: true })];
    expect(usedEntityIds('closest', records)).toEqual(['a']);
    expect(usedEntityIds('closest', records, { automatic: true })).toEqual([]);
  });

  it('gives back a song that had no clip, and a place an outage dropped', () => {
    const song = {
      mechanicKeys: [FIRST_NOTE_SLUG],
      rejectedWithoutMedia: true,
    };
    const place = { mechanicKeys: [TRAVEL_CALL_SLUG], serviceDropped: true };
    expect(usedEntityIds(FIRST_NOTE_SLUG, [rec('song', song)])).toEqual([]);
    expect(usedEntityIds(TRAVEL_CALL_SLUG, [rec('place', place)])).toEqual([]);
    expect(
      usedEntityIds('closest', [rec('number', { rejectedWithoutMedia: true })]),
    ).toEqual(['number']);
  });
});
