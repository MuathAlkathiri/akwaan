import { oddPieceDiscoveryQueries } from './odd-piece-discovery-queries';

describe('oddPieceDiscoveryQueries', () => {
  it('drops photo words, then falls back to the identity and the angle', () => {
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
