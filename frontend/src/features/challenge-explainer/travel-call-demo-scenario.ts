import type { TravelCallTutorialScenario } from "./tutorial-scenario";

/**
 * The «رسالة من المسافر» tutorial in its stored shape: the editor's starting
 * draft, the dev preview and the tests.
 *
 * برج إيفل is shown to everyone here, so it may never be one of the places a
 * Match asks. The server refuses to publish this while such a place exists.
 *
 * `outcome` mirrors what the server derives; it is not a second source of the
 * rules. Distances are the server's great-circle ones from the tower to each
 * pin (59 and 266 km), and western Europe pays 3 within 150 km and 2 within 500.
 * The second team's point went to «باريس».
 */
export const SAMPLE_TRAVEL_CALL_TUTORIAL_SCENARIO: TravelCallTutorialScenario =
  {
    kind: "travel-call",
    version: 1,
    place: {
      mapKey: "western-europe",
      name: "برج إيفل",
      country: "فرنسا",
      lat: 48.8584,
      lng: 2.2945,
      photoUrl: "/tutorial-media/travel-call/eiffel.svg",
      forbidden: [
        { label: "برج", forms: ["برج"] },
        { label: "إيفل", forms: ["إيفل", "eiffel"] },
        { label: "باريس", forms: ["باريس", "paris"] },
        { label: "فرنسا", forms: ["فرنسا", "france"] },
      ],
    },
    travellers: [
      {
        team: "team-a",
        messages: ["شي طويل كله حديد في عاصمة يحبونها العرسان"],
        pin: { lat: 48.4, lng: 2.7 },
      },
      {
        team: "team-b",
        messages: ["بالليل كله أنوار"],
        blocked: "أنا في باريس",
        pin: { lat: 50.85, lng: 4.35 },
      },
    ],
    outcome: {
      teams: [
        {
          team: "team-a",
          km: 59.04400663654059,
          basePoints: 3,
          penalty: 0,
          points: 3,
          blockedWord: null,
        },
        {
          team: "team-b",
          km: 265.97984814945994,
          basePoints: 2,
          penalty: 1,
          points: 1,
          blockedWord: "باريس",
        },
      ],
      winnerTeam: "team-a",
      reason: "travel-call.closest-pin",
    },
  };
