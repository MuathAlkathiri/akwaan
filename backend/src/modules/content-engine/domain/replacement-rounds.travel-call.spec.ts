import { dropReasonOf } from './replacement-rounds';

const dropped = (code: string) => ({
  status: 'screened_reject',
  findings: [{ code, severity: 'blocking' }],
});

describe('dropReasonOf a رسالة من المسافر place', () => {
  it('nobody could check the clues: the service was down, not the place', () => {
    expect(dropReasonOf(dropped('TRAVEL_CALL_SOURCE_CHECK_FAILED'))).toBe(
      'service_down',
    );
  });

  it('a clue the article does not say is the place’s own failure', () => {
    expect(dropReasonOf(dropped('TRAVEL_CALL_CLUE_NOT_IN_SOURCE'))).toBe(
      'failed_check',
    );
  });
});
