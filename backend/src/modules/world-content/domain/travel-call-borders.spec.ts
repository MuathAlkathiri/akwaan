import { countryKm } from './travel-call-borders';
import {
  TRAVEL_CALL_COUNTRIES,
  TRAVEL_CALL_MAP_KEYS,
} from './travel-call-maps';
import {
  TRAVEL_CALL_OUTLINES,
  TRAVEL_CALL_SMALL_COUNTRIES,
} from './travel-call-outlines.data';

/** Each country is on one map only, and that map sets the finger's allowance. */
const km = (code: string, lat: number, lng: number): number =>
  countryKm(
    TRAVEL_CALL_MAP_KEYS.find((key) =>
      TRAVEL_CALL_COUNTRIES[key].includes(code),
    )!,
    code,
    { lat, lng },
  );

type Spot = [place: string, code: string, lat: number, lng: number];

/** An outline's corners, ring by ring, in degrees. */
const ringsOf = (code: string): [number, number][][] =>
  TRAVEL_CALL_OUTLINES[code].split(';').map((ring) => {
    let [x, y] = [0, 0];
    return ring.split(' ').map((step) => {
      const [dx, dy] = step.split(',').map(Number);
      return [(x += dx) / 1000, (y += dy) / 1000];
    });
  });

describe('how far a pin is from a country', () => {
  it('has an outline for every country a map draws, and for no other', () => {
    expect(Object.keys(TRAVEL_CALL_OUTLINES).sort()).toEqual(
      TRAVEL_CALL_MAP_KEYS.flatMap((key) => TRAVEL_CALL_COUNTRIES[key]).sort(),
    );
  });

  it.each<Spot>([
    ['Baghdad', 'IRQ', 33.31, 44.36],
    ['Muscat', 'OMN', 23.55, 58.35],
    ['Khasab, behind the Emirates', 'OMN', 26.15, 56.25],
    ['Jakarta', 'IDN', -6.25, 106.85],
    ['Jayapura, on the last island', 'IDN', -2.65, 140.6],
    ['Banda Aceh, on the first one', 'IDN', 5.5, 95.35],
    ['Crete', 'GRC', 35.24, 24.9],
    ['Kaliningrad, away from the rest', 'RUS', 54.71, 20.6],
    ['Hawaii', 'USA', 19.6, -155.5],
  ])('%s is inside %s', (_place, code, lat, lng) => {
    expect(km(code, lat, lng)).toBe(0);
  });

  it('calls a pin on the line itself inside, on both sides of it', () => {
    const chile = new Set(ringsOf('CHL').flat().map(String));
    const shared = ringsOf('ARG')
      .flat()
      .filter((corner) => chile.has(String(corner)));
    expect(shared.length).toBeGreaterThan(50);
    for (const [lng, lat] of shared) {
      expect(km('ARG', lat, lng)).toBe(0);
      expect(km('CHL', lat, lng)).toBe(0);
    }
  });

  it.each(TRAVEL_CALL_MAP_KEYS)(
    '%s: puts each middle in one country',
    (key) => {
      const codes = TRAVEL_CALL_COUNTRIES[key];
      /** Half way along its widest stretch of land, seen from the west. */
      const middleOf = (code: string) => {
        const rings = ringsOf(code);
        const lats = rings[0].map(([, y]) => y);
        const lat = (Math.min(...lats) + Math.max(...lats)) / 2 + 0.0001;
        const cuts = rings
          .flatMap((ring) =>
            ring.flatMap(([bx, by], i) => {
              const [ax, ay] = ring[(i || ring.length) - 1];
              return ay > lat === by > lat
                ? []
                : [ax + ((bx - ax) * (lat - ay)) / (by - ay)];
            }),
          )
          .sort((a, b) => a - b);
        const [from, to] = cuts
          .flatMap((x, i) => (i % 2 ? [[cuts[i - 1], x]] : []))
          .sort(([a, b], [c, d]) => d - c - (b - a))[0];
        return { lat, lng: (from + to) / 2 };
      };
      const wrong = codes.flatMap((code) => {
        const { lat, lng } = middleOf(code);
        const holders = codes.filter(
          // A country too small to hit takes in its surroundings.
          (other) =>
            (other === code || !TRAVEL_CALL_SMALL_COUNTRIES.includes(other)) &&
            km(other, lat, lng) === 0,
        );
        return holders.join() === code ? [] : [`${code}: ${holders.join()}`];
      });
      expect(wrong).toEqual([]);
    },
  );

  it.each<[...Spot, number]>([
    ['Badajoz, over the river', 'PRT', 38.88, -6.93, 9],
    ['London', 'FRA', 51.5074, -0.1278, 139],
    ['Rafha, in the Kingdom', 'IRQ', 29.63, 43.49, 45],
    ['Vienna', 'CHE', 48.21, 16.37, 506],
  ])('%s is in another land, that far from %s', (_p, code, lat, lng, about) => {
    expect(km(code, lat, lng)).toBeGreaterThan(about * 0.9 - 2);
    expect(km(code, lat, lng)).toBeLessThan(about * 1.1 + 2);
  });

  it('does not count a country closed inside another as part of it', () => {
    expect(km('ZAF', -29.6, 28.3)).toBeGreaterThan(50); // Lesotho
    expect(km('LSO', -29.6, 28.3)).toBe(0);
  });

  describe('in the sea', () => {
    /** Due west of Cabo da Roca, Portugal's last point. */
    const west = (away: number) =>
      km('PRT', 38.78, -9.5 - away / (111.195 * Math.cos(0.6768)));

    it('is inside while the shore is within half the first distance', () => {
      // 150 km pays first on this map, so a finger may be 75 km out.
      expect([10, 40, 70].map(west)).toEqual([0, 0, 0]);
      expect(west(80)).toBeGreaterThan(75);
      expect(west(80)).toBeLessThan(85);
      expect(west(300)).toBeGreaterThan(290);
    });

    it('is inside a country of islands, between them', () => {
      expect(km('IDN', -5.7, 108.5)).toBe(0); // the Java Sea
      expect(km('IDN', -4.8, 110.5)).toBeGreaterThan(150); // the middle of it
      expect(km('PHL', 9.0, 123.9)).toBe(0); // the Bohol Sea
    });

    it('may be nearer to a neighbour’s shore', () => {
      // Off Kuwait City, with Iraq's only shore 50 km to the north.
      expect(km('IRQ', 29.5, 48.4)).toBe(0);
    });

    it.each<[...Spot, number, number]>([
      ['Vietnam, at Da Nang', 'LAO', 16, 108.15, 16.3, 108.4],
      ['Vietnam, at Vinh', 'LAO', 18.68, 105.68, 18.8, 106],
      ['Palestine', 'JOR', 32, 34.9, 32, 34.5],
    ])('is no nearer behind %s, than that land is to %s', (_p, code, ...at) => {
      const [lat, lng, seaLat, seaLng] = at;
      expect(km(code, lat, lng)).toBeGreaterThan(50);
      expect(km(code, seaLat, seaLng)).toBeGreaterThan(km(code, lat, lng));
    });
  });

  it.each<Spot>([
    ['Kuching, in Malaysia', 'IDN', 1.5, 110.35],
    ['Dili, in Timor-Leste', 'IDN', -8.65, 125.6],
    ['Vanimo, on land no map asks about', 'IDN', -2.75, 141.35],
    ['Tijuana, in Mexico', 'USA', 32.45, -116.9],
    ['Manama, in Bahrain', 'SAU', 26.15, 50.53],
  ])('%s is near, and never inside %s', (_place, code, lat, lng) => {
    expect(km(code, lat, lng)).toBeGreaterThan(0);
    expect(km(code, lat, lng)).toBeLessThan(150);
  });

  describe('of a country too small for a finger', () => {
    it('knows which they are', () => {
      expect(TRAVEL_CALL_SMALL_COUNTRIES).toEqual(
        expect.arrayContaining(['BHR', 'MLT', 'SGP', 'MCO', 'LUX', 'MDV']),
      );
      for (const code of ['PRT', 'JOR', 'KOR', 'IDN', 'GRC', 'NPL'])
        expect(TRAVEL_CALL_SMALL_COUNTRIES).not.toContain(code);
    });

    it.each<Spot>([
      ['Khobar, over the bridge', 'BHR', 26.28, 50.2],
      ['Johor Bahru, over the strait', 'SGP', 1.6, 103.65],
      ['Trier, in Germany', 'LUX', 49.75, 6.65],
      ['Nice, in France', 'MCO', 43.75, 7.2],
    ])('takes %s as inside %s', (_place, code, lat, lng) => {
      expect(km(code, lat, lng)).toBe(0);
    });

    it('does not go on past that distance', () => {
      // Doha: past 100 km from Bahrain, on the Arab map.
      expect(km('BHR', 25.2, 51.6)).toBeGreaterThan(100);
      expect(km('MLT', 37.5, 14.4)).toBeGreaterThan(75); // Sicily
    });
  });

  describe('on land two countries call their own', () => {
    it.each<[string, number, number]>([
      ['Srinagar', 34.1, 74.8],
      ['Jammu', 32.73, 74.86],
      ['Leh', 34.15, 77.58],
      ['Kargil', 34.55, 76.13],
      ['Kishtwar', 33.31, 75.77],
      ['Muzaffarabad', 34.37, 73.47],
      ['Mirpur', 33.15, 73.75],
      ['Gilgit', 35.92, 74.31],
      ['Skardu', 35.29, 75.63],
      ['Hunza', 36.32, 74.66],
    ])('%s is inside Pakistan and inside India', (_place, lat, lng) => {
      expect(km('PAK', lat, lng)).toBe(0);
      expect(km('IND', lat, lng)).toBe(0);
    });

    it.each<Spot>([
      ['Rawalpindi', 'IND', 33.6, 73.0],
      ['Abbottabad', 'IND', 34.12, 73.15],
      ['Sialkot', 'IND', 32.45, 74.45],
      ['Dharamshala', 'PAK', 32.2, 76.4],
      ['Manali', 'PAK', 32.2, 77.2],
      ['Kashgar', 'PAK', 39.47, 75.99],
    ])('%s is not, and stays outside %s', (_place, code, lat, lng) => {
      expect(km(code, lat, lng)).toBeGreaterThan(0);
    });

    it('takes Crimea as Russia’s and Ukraine’s, and no more of either', () => {
      for (const [lat, lng] of [
        [44.95, 34.1],
        [44.62, 33.6],
        [45.35, 36.4],
      ]) {
        expect(km('RUS', lat, lng)).toBe(0);
        expect(km('UKR', lat, lng)).toBe(0);
      }
      expect(km('RUS', 46.65, 32.6)).toBeGreaterThan(0); // Kherson
      expect(km('UKR', 45.05, 38.95)).toBeGreaterThan(0); // Krasnodar
    });

    it.each<[...Spot, string]>([
      ['Majdal Shams', 'SYR', 33.24, 35.79, 'PSE'],
      ['Laayoune', 'MAR', 27.1, -13.0, 'MRT'],
      ['Hargeisa', 'SOM', 9.56, 44.06, 'ETH'],
      ['Kyrenia', 'CYP', 35.31, 33.32, 'TUR'],
      ['Haifa', 'PSE', 32.75, 35.05, 'SYR'],
    ])('%s is inside %s alone', (_place, code, lat, lng, other) => {
      expect(km(code, lat, lng)).toBe(0);
      if (!TRAVEL_CALL_SMALL_COUNTRIES.includes(other))
        expect(km(other, lat, lng)).toBeGreaterThan(0);
    });
  });

  describe('across the 180° line', () => {
    it('is one Russia on both sides', () => {
      expect(km('RUS', 66.5, 178.5)).toBe(0);
      expect(km('RUS', 66.5, -174.5)).toBe(0);
      expect(km('RUS', 68.5, 180)).toBe(0);
      expect(km('RUS', 68.5, -180)).toBe(0);
    });

    it('measures over the line, not round the world', () => {
      // East of the line, with the nearest shore west of it.
      expect(km('RUS', 61.5, -178.8)).toBeGreaterThan(100);
      expect(km('RUS', 61.5, -178.8)).toBeLessThan(200);
      // Attu, the last island of the United States, is west of it.
      expect(km('USA', 52.9, 172.9)).toBe(0);
    });
  });

  it('gives a pin at the pole a distance, not an error', () => {
    expect(km('CAN', 90, 0)).toBeGreaterThan(500);
    expect(km('NOR', -90, 0)).toBeGreaterThan(15_000);
  });
});
