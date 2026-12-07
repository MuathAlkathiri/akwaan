import {
  oddPieceDiscoveryQueries,
  prioritizeOddPieceDiscoveryCandidates,
} from './odd-piece-discovery-queries';

describe('oddPieceDiscoveryQueries', () => {
  it('drops photo words, then appends identity + view synonyms for interior-cockpit', () => {
    expect(
      oddPieceDiscoveryQueries({
        targetSearchQuery: 'Chevrolet Corvette C7 interior cockpit photograph',
        targetVehicleIdentity: 'chevrolet-corvette-c7-2014',
        viewType: 'interior-cockpit',
      }),
    ).toEqual([
      'Chevrolet Corvette C7 interior cockpit photograph',
      'Chevrolet Corvette C7 interior cockpit',
      'chevrolet corvette c7 interior',
      'chevrolet corvette c7 dashboard',
      'chevrolet corvette c7 cockpit',
    ]);
  });

  it('appends rear and back synonyms for exterior-rear without year', () => {
    expect(
      oddPieceDiscoveryQueries({
        targetSearchQuery: 'Dodge Challenger 2019 rear three-quarter photograph',
        targetVehicleIdentity: 'dodge-challenger-2019',
        viewType: 'exterior-rear',
      }),
    ).toEqual([
      'Dodge Challenger 2019 rear three-quarter photograph',
      'Dodge Challenger 2019 rear',
      'dodge challenger rear',
      'dodge challenger back',
    ]);
  });

  it('never drops the angle, and skips forms identical to an earlier one', () => {
    expect(
      oddPieceDiscoveryQueries({
        targetSearchQuery: 'Ford Mustang S550 side',
        targetVehicleIdentity: 'ford-mustang-s550-2015',
        viewType: 'exterior-side',
      }),
    ).toEqual(['Ford Mustang S550 side']);
  });

  it('removes "three-quarter" and "close-up" as whole words only', () => {
    expect(
      oddPieceDiscoveryQueries({
        targetSearchQuery: 'Jeep Wrangler JL 2019 front three-quarter photograph',
        targetVehicleIdentity: 'jeep-wrangler-jl-2019',
        viewType: 'exterior-front',
      }),
    ).toEqual([
      'Jeep Wrangler JL 2019 front three-quarter photograph',
      'Jeep Wrangler JL 2019 front',
      'jeep wrangler jl front',
    ]);
  });
});

describe('prioritizeOddPieceDiscoveryCandidates', () => {
  const item = (title: string) => ({ title });

  it('puts matching rear titles first, preserves order within tiers, keeps three-quarter side titles, and drops front/interior titles', () => {
    const input = [
      item('File:2020_Corvette_C8.jpg'),
      item('File:2020_Corvette_C8_front_view.jpg'),
      item('File:2020_Corvette_C8_interior.jpg'),
      item('File:2020_Corvette_C8_rear_3-4.jpg'),
      item('File:2020_Corvette_C8_rear_interior.jpg'),
      item('File:2020_Corvette_C8_side_profile.jpg'),
      item('File:2020_Corvette_C8_back.JPG'),
      item('File:2020_Corvette_C8_showroom.png'),
      item('File:1969_Chevrolet_Camaro_SS_350,_blue,_rear_right_side.jpg'),
    ];

    expect(
      prioritizeOddPieceDiscoveryCandidates(input, 'exterior-rear').map(
        (c) => c.title,
      ),
    ).toEqual([
      'File:2020_Corvette_C8_rear_3-4.jpg',
      'File:2020_Corvette_C8_back.JPG',
      'File:1969_Chevrolet_Camaro_SS_350,_blue,_rear_right_side.jpg',
      'File:2020_Corvette_C8.jpg',
      'File:2020_Corvette_C8_side_profile.jpg',
      'File:2020_Corvette_C8_showroom.png',
    ]);
  });

  it('for interior-cockpit, puts interior/dashboard/cockpit titles first and drops exterior views', () => {
    const input = [
      item('File:Ford_F-150_Lariat_fender_badge.jpg'),
      item('File:2021_Ford_F-150.jpg'),
      item('File:2021_Ford_F-150_front.jpg'),
      item('File:2021_Ford_F-150_rear.jpg'),
      item('File:2021_Ford_F-150_side.jpg'),
      item('File:2021_Ford_F-150_dashboard.jpg'),
      item('File:2021_Ford_F-150_front_interior.jpg'),
      item('File:2021_Ford_F-150_cockpit.png'),
    ];

    expect(
      prioritizeOddPieceDiscoveryCandidates(input, 'interior-cockpit').map(
        (c) => c.title,
      ),
    ).toEqual([
      'File:2021_Ford_F-150_dashboard.jpg',
      'File:2021_Ford_F-150_front_interior.jpg',
      'File:2021_Ford_F-150_cockpit.png',
      'File:2021_Ford_F-150.jpg',
    ]);
  });

  it('handles exterior-front and exterior-side sorting and dropping', () => {
    const input = [
      item('File:BMW_M4_G82_plain.jpg'),
      item('File:BMW_M4_G82_rear.jpg'),
      item('File:BMW_M4_G82_front_grille.jpg'),
      item('File:BMW_M4_G82_side.jpg'),
      item('File:BMW_M4_G82_cockpit.jpg'),
    ];

    expect(
      prioritizeOddPieceDiscoveryCandidates(input, 'exterior-front').map(
        (c) => c.title,
      ),
    ).toEqual([
      'File:BMW_M4_G82_front_grille.jpg',
      'File:BMW_M4_G82_plain.jpg',
      'File:BMW_M4_G82_side.jpg',
    ]);

    expect(
      prioritizeOddPieceDiscoveryCandidates(input, 'exterior-side').map(
        (c) => c.title,
      ),
    ).toEqual([
      'File:BMW_M4_G82_side.jpg',
      'File:BMW_M4_G82_plain.jpg',
      'File:BMW_M4_G82_rear.jpg',
      'File:BMW_M4_G82_front_grille.jpg',
    ]);
  });

  it('matches whole words only so model names like Hatchback or Outback are not mistaken for "back"', () => {
    const input = [
      item('File:2020_Honda_Civic_Hatchback.jpg'),
      item('File:2020_Subaru_Outback.jpg'),
      item('File:2020_Ford_Mustang_Fastback_front.jpg'),
    ];

    expect(
      prioritizeOddPieceDiscoveryCandidates(input, 'exterior-front').map(
        (c) => c.title,
      ),
    ).toEqual([
      'File:2020_Ford_Mustang_Fastback_front.jpg',
      'File:2020_Honda_Civic_Hatchback.jpg',
      'File:2020_Subaru_Outback.jpg',
    ]);

    expect(
      prioritizeOddPieceDiscoveryCandidates(input, 'exterior-rear').map(
        (c) => c.title,
      ),
    ).toEqual([
      'File:2020_Honda_Civic_Hatchback.jpg',
      'File:2020_Subaru_Outback.jpg',
    ]);
  });

  it('returns empty array when every candidate title names a conflicting view', () => {
    const input = [
      item('File:Car_front.jpg'),
      item('File:Car_rear.jpg'),
      item('File:Car_side.jpg'),
    ];
    expect(
      prioritizeOddPieceDiscoveryCandidates(input, 'interior-cockpit'),
    ).toEqual([]);
  });
});
