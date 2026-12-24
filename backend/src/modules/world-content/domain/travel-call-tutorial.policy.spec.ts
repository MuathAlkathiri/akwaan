import {
  tutorialKind,
  validateMechanicTutorialScenario,
} from './mechanic-tutorial.policy';
import { validateScopedTutorialFlow } from './scoped-mechanic-tutorial.policy';
import {
  deriveTravelCallTutorialOutcome,
  findTravelCallTutorialOverlap,
  TravelCallTutorialScenarioInput,
  validateTravelCallTutorialScenario,
} from './travel-call-tutorial.policy';

const scenario = (): TravelCallTutorialScenarioInput => ({
  kind: 'travel-call',
  version: 1,
  place: {
    mapKey: 'western-europe',
    name: 'برج إيفل',
    country: 'فرنسا',
    lat: 48.8584,
    lng: 2.2945,
    photoUrl: '/tutorial-media/travel-call/eiffel.svg',
    forbidden: [
      { label: 'برج', forms: ['برج'] },
      { label: 'إيفل', forms: ['إيفل'] },
      { label: 'باريس', forms: ['باريس'] },
      { label: 'فرنسا', forms: ['فرنسا'] },
    ],
  },
  travellers: [
    {
      team: 'team-a',
      messages: ['شي طويل كله حديد', 'عاصمة يحبونها العرسان'],
      pin: { lat: 48.4, lng: 2.7 },
    },
    {
      team: 'team-b',
      messages: ['بالليل كله أنوار'],
      blocked: 'أنا في باريس',
      pin: { lat: 50.85, lng: 4.35 },
    },
  ],
});

const codes = (change: (value: TravelCallTutorialScenarioInput) => void) => {
  const value = scenario();
  change(value);
  return validateTravelCallTutorialScenario(value).map((issue) => issue.code);
};

describe('travel-call tutorial contract', () => {
  it('accepts the good message, the blocked one and the closer pin', () => {
    expect(tutorialKind(scenario())).toBe('travel-call');
    expect(validateTravelCallTutorialScenario(scenario())).toEqual([]);
    expect(validateMechanicTutorialScenario('travel-call', scenario())).toEqual(
      [],
    );
    expect(
      validateMechanicTutorialScenario('closest', scenario()).map(
        (issue) => issue.code,
      ),
    ).toEqual(['TUTORIAL_MECHANIC_KIND_MISMATCH']);
  });

  it('takes distance, points and the penalty from the rules a round uses', () => {
    const outcome = deriveTravelCallTutorialOutcome(scenario());
    expect(outcome).toMatchObject({
      winnerTeam: 'team-a',
      reason: 'travel-call.closest-pin',
      teams: [
        {
          team: 'team-a',
          basePoints: 3,
          penalty: 0,
          points: 3,
          blockedWord: null,
        },
        {
          team: 'team-b',
          basePoints: 2,
          penalty: 1,
          points: 1,
          blockedWord: 'باريس',
        },
      ],
    });
    expect(Math.round(outcome.teams[0].km)).toBe(59);
    expect(Math.round(outcome.teams[1].km)).toBe(266);
  });

  it('refuses a place no round could play', () => {
    expect(codes((v) => (v.place.mapKey = 'atlantis'))).toContain(
      'TUTORIAL_TRAVEL_CALL_PLACE_INVALID',
    );
    expect(codes((v) => (v.place.lat = 91))).toContain(
      'TUTORIAL_TRAVEL_CALL_PLACE_INVALID',
    );
    expect(codes((v) => (v.place.name = ' '))).toContain(
      'TUTORIAL_TRAVEL_CALL_PLACE_INVALID',
    );
    expect(codes((v) => (v.place.photoUrl = 'eiffel.svg'))).toContain(
      'TUTORIAL_TRAVEL_CALL_PHOTO_INVALID',
    );
    expect(codes((v) => v.place.forbidden.splice(2))).toContain(
      'TUTORIAL_TRAVEL_CALL_FORBIDDEN_INVALID',
    );
    expect(codes((v) => (v.place.country = 'إسرائيل'))).toContain(
      'MENTIONS_ISRAEL',
    );
    expect(codes((v) => (v.version = 2 as 1))).toContain(
      'TUTORIAL_VERSION_UNSUPPORTED',
    );
  });

  it('refuses messages the real check would not treat the same way', () => {
    expect(codes((v) => (v.travellers[0].messages = []))).toContain(
      'TUTORIAL_TRAVEL_CALL_MESSAGES_INVALID',
    );
    expect(
      codes((v) => (v.travellers[0].messages = ['حرف'.repeat(21)])),
    ).toContain('TUTORIAL_TRAVEL_CALL_MESSAGES_INVALID');
    expect(
      codes((v) => (v.travellers[0].messages = ['أنا في فرنسا'])),
    ).toContain('TUTORIAL_TRAVEL_CALL_MESSAGES_INVALID');
    expect(codes((v) => (v.travellers[1].blocked = 'مدينة حلوة'))).toContain(
      'TUTORIAL_TRAVEL_CALL_BLOCKED_REQUIRED',
    );
    expect(codes((v) => delete v.travellers[1].blocked)).toContain(
      'TUTORIAL_TRAVEL_CALL_BLOCKED_REQUIRED',
    );
    expect(codes((v) => (v.travellers[0].blocked = 'أنا في باريس'))).toContain(
      'TUTORIAL_TRAVEL_CALL_BLOCKED_REQUIRED',
    );
  });

  it('refuses the wrong teams, a bad pin and a round nobody wins', () => {
    expect(codes((v) => v.travellers.reverse())).toContain(
      'TUTORIAL_TRAVEL_CALL_TEAMS_INVALID',
    );
    expect(codes((v) => (v.travellers[0].pin.lng = 200))).toContain(
      'TUTORIAL_TRAVEL_CALL_PIN_INVALID',
    );
    // As near as the other team less its penalty: one point each.
    expect(
      codes((v) => (v.travellers[0].pin = { lat: 57, lng: 2.3 })),
    ).toContain('TUTORIAL_TRAVEL_CALL_WINNER_REQUIRED');
    // A penalty nobody could see was taken from nothing.
    expect(codes((v) => (v.travellers[1].pin = { lat: 0, lng: 0 }))).toContain(
      'TUTORIAL_TRAVEL_CALL_PENALTY_HIDDEN',
    );
  });

  it('survives a scenario with parts missing', () => {
    expect(() =>
      validateTravelCallTutorialScenario({
        kind: 'travel-call',
        version: 1,
      } as TravelCallTutorialScenarioInput),
    ).not.toThrow();
  });

  it('lets a World choose its place and keeps who writes what', () => {
    expect(validateScopedTutorialFlow('travel-call', scenario())).toEqual([]);
    expect(
      validateScopedTutorialFlow('travel-call', {
        ...scenario(),
        version: 2 as 1,
      }).map((issue) => issue.details?.field),
    ).toEqual(['version']);
  });

  it('finds the same place among the places a Match can still ask', () => {
    const places = [
      { contentItemId: 'far', names: ['بيغ بن'], lat: 51.5007, lng: -0.1246 },
      { contentItemId: 'spot', names: ['ساحة'], lat: 48.8585, lng: 2.2946 },
      { contentItemId: 'name', names: ['برج ايفل'], lat: 1, lng: 1 },
      // A whole country has no spot, and its photo shows one sight in it.
      { contentItemId: 'whole', names: ['بلجيكا', 'أتوميوم'] },
      { contentItemId: 'photo', names: ['فرنسا', 'برج إيفل'] },
    ];
    expect(
      findTravelCallTutorialOverlap(scenario(), places).map(
        (match) => match.contentItemId,
      ),
    ).toEqual(['spot', 'name', 'photo']);
  });
});
