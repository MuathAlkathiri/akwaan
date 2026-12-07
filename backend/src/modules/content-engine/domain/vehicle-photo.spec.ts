import { zipSync } from 'fflate';
import {
  buildVehicleIdentityKey,
  compatibleVehicleViews,
  EngineMediaLibraryVehicle,
  rankVehiclePhotoEntries,
  scoreVehiclePhotoMatch,
  vehiclePhotoEntryName,
} from './vehicle-photo';
import {
  extractVehiclePhotoZip,
  VehiclePhotoZipError,
} from './vehicle-photo-zip';

const makeVehicle = (
  over: Partial<EngineMediaLibraryVehicle> = {},
): EngineMediaLibraryVehicle => ({
  make: 'Ford',
  model: 'F-150',
  generation: '13th gen',
  yearFrom: 2015,
  yearTo: 2020,
  identityKey: 'ford-f-150-13th-gen',
  view: 'exterior-front',
  visibleParts: ['front-grille', 'headlights-pair'],
  tagStatus: 'tagged',
  tagReason: 'Clear front three-quarter photo of 13th-gen Ford F-150.',
  taggedBy: 'vision',
  taggedAt: '2026-12-07T12:00:00.000Z',
  ...over,
});

const makeEntry = (
  id: string,
  vehicle: EngineMediaLibraryVehicle,
  url = `/uploads/world-content/content-items/engine-${id}.jpg`,
) => ({
  id,
  asset: { url },
  vehicle,
});

describe('vehicle-photo domain', () => {
  it('builds canonical kebab identity keys without duplicating generation', () => {
    expect(buildVehicleIdentityKey('Ford', 'F-150', '13th gen')).toBe(
      'ford-f-150-13th-gen',
    );
    expect(buildVehicleIdentityKey('Chevrolet', 'Corvette', 'C7')).toBe(
      'chevrolet-corvette-c7',
    );
    expect(buildVehicleIdentityKey('BMW', 'M4', null)).toBe('bmw-m4');
    expect(buildVehicleIdentityKey('BMW', 'M4 G82', 'G82')).toBe('bmw-m4-g82');
    expect(vehiclePhotoEntryName('ABCDEF1234567890fedcba')).toBe(
      'vehicle-photo:abcdef1234567890',
    );
  });

  it('defines compatible views with exact view first and interior strictly isolated', () => {
    expect(compatibleVehicleViews('exterior-front')).toEqual([
      'exterior-front',
      'exterior-side',
    ]);
    expect(compatibleVehicleViews('exterior-rear')).toEqual([
      'exterior-rear',
      'exterior-side',
    ]);
    expect(compatibleVehicleViews('exterior-side')).toEqual([
      'exterior-side',
      'exterior-front',
      'exterior-rear',
    ]);
    expect(compatibleVehicleViews('interior-cockpit')).toEqual([
      'interior-cockpit',
    ]);
  });

  it('matches make strictly and model words loosely, including hyphen splits and trims', () => {
    const f150 = makeVehicle();
    expect(
      scoreVehiclePhotoMatch(f150, {
        targetVehicleIdentity: 'ford-f150-13th-gen-2018',
        viewType: 'exterior-front',
        intruderPartIdentity: 'front-grille',
      }),
    ).not.toBeNull();

    // Wrong make must never match
    expect(
      scoreVehiclePhotoMatch(f150, {
        targetVehicleIdentity: 'chevrolet-f-150-2018',
        viewType: 'exterior-front',
        intruderPartIdentity: 'front-grille',
      }),
    ).toBeNull();

    // Numeric model codes must not cross-match (M3 vs M4, 3 Series vs 5 Series)
    const m3 = makeVehicle({
      make: 'BMW',
      model: 'M3',
      generation: 'G80',
      identityKey: 'bmw-m3-g80',
    });
    expect(
      scoreVehiclePhotoMatch(m3, {
        targetVehicleIdentity: 'bmw-m4-g82-2021',
        viewType: 'exterior-front',
        intruderPartIdentity: 'front-grille',
      }),
    ).toBeNull();

    const series3 = makeVehicle({
      make: 'BMW',
      model: '3 Series',
      generation: 'G20',
      identityKey: 'bmw-3-series-g20',
    });
    expect(
      scoreVehiclePhotoMatch(series3, {
        targetVehicleIdentity: 'bmw-5-series-g30-2020',
        viewType: 'exterior-front',
        intruderPartIdentity: 'front-grille',
      }),
    ).toBeNull();

    // Extra trim word ("Stingray") still loosely matches "chevrolet-corvette-c7"
    const corvette = makeVehicle({
      make: 'Chevrolet',
      model: 'Corvette Stingray',
      generation: 'C7',
      yearFrom: 2014,
      yearTo: 2019,
      identityKey: 'chevrolet-corvette-stingray-c7',
    });
    expect(
      scoreVehiclePhotoMatch(corvette, {
        targetVehicleIdentity: 'chevrolet-corvette-c7-2016',
        viewType: 'exterior-front',
        intruderPartIdentity: 'front-grille',
      }),
    ).not.toBeNull();

    // Mercedes-Benz entry matches mercedes-amg identity when model matches
    const c63 = makeVehicle({
      make: 'Mercedes-Benz',
      model: 'AMG C63',
      generation: 'W205',
      yearFrom: 2015,
      yearTo: 2021,
      identityKey: 'mercedes-benz-amg-c63-w205',
    });
    expect(
      scoreVehiclePhotoMatch(c63, {
        targetVehicleIdentity: 'mercedes-amg-c63-w205-2019',
        viewType: 'exterior-front',
        intruderPartIdentity: 'front-grille',
      }),
    ).not.toBeNull();
  });

  it('rejects entries with wrong part, incompatible view, or rejected tagStatus', () => {
    const base = makeVehicle();
    expect(
      scoreVehiclePhotoMatch(base, {
        targetVehicleIdentity: 'ford-f-150-13th-gen',
        viewType: 'exterior-front',
        intruderPartIdentity: 'taillights-pair',
      }),
    ).toBeNull();

    expect(
      scoreVehiclePhotoMatch(base, {
        targetVehicleIdentity: 'ford-f-150-13th-gen',
        viewType: 'interior-cockpit',
        intruderPartIdentity: 'front-grille',
      }),
    ).toBeNull();

    expect(
      scoreVehiclePhotoMatch(makeVehicle({ tagStatus: 'rejected' }), {
        targetVehicleIdentity: 'ford-f-150-13th-gen',
        viewType: 'exterior-front',
        intruderPartIdentity: 'front-grille',
      }),
    ).toBeNull();
  });

  it('ranks exact view, generation/year match, and unused photos ahead of alternatives', () => {
    const query = {
      targetVehicleIdentity: 'chevrolet-corvette-c7-2016',
      viewType: 'exterior-side' as const,
      intruderPartIdentity: 'wheel-rim',
    };

    const usedExactGen = makeEntry(
      'used-exact-gen',
      makeVehicle({
        make: 'Chevrolet',
        model: 'Corvette',
        generation: 'C7',
        yearFrom: 2014,
        yearTo: 2019,
        view: 'exterior-side',
        visibleParts: ['wheel-rim'],
      }),
    );
    const unusedExactGen = makeEntry(
      'unused-exact-gen',
      makeVehicle({
        make: 'Chevrolet',
        model: 'Corvette',
        generation: 'C7',
        yearFrom: 2014,
        yearTo: 2019,
        view: 'exterior-side',
        visibleParts: ['wheel-rim'],
      }),
    );
    const wrongGenExactView = makeEntry(
      'wrong-gen-exact-view',
      makeVehicle({
        make: 'Chevrolet',
        model: 'Corvette',
        generation: 'C6',
        yearFrom: 2005,
        yearTo: 2013,
        view: 'exterior-side',
        visibleParts: ['wheel-rim'],
      }),
    );
    const threeQuarterCompatible = makeEntry(
      'front-three-quarter',
      makeVehicle({
        make: 'Chevrolet',
        model: 'Corvette',
        generation: 'C7',
        yearFrom: 2014,
        yearTo: 2019,
        view: 'exterior-front',
        visibleParts: ['front-grille', 'wheel-rim'],
      }),
    );

    const ranked = rankVehiclePhotoEntries(
      [
        threeQuarterCompatible,
        wrongGenExactView,
        usedExactGen,
        unusedExactGen,
      ],
      query,
      new Set([usedExactGen.asset.url]),
    );

    expect(ranked.map((e) => e.id)).toEqual([
      'unused-exact-gen',
      'used-exact-gen',
      'wrong-gen-exact-view',
      'front-three-quarter',
    ]);
  });
});

describe('extractVehiclePhotoZip', () => {
  const bytes = (s: string) => new Uint8Array(Buffer.from(s));

  it('extracts allowed images, ignores folders/__MACOSX/dotfiles, and reports non-images as skipped', () => {
    const zip = Buffer.from(
      zipSync({
        'cars/': new Uint8Array(),
        'cars/mustang.jpg': bytes('img-1'),
        'cars/corvette.WEBP': bytes('img-2'),
        '__MACOSX/cars/._mustang.jpg': bytes('mac-meta'),
        '.DS_Store': bytes('ds'),
        'cars/.hidden.png': bytes('hidden'),
        'cars/notes.txt': bytes('hello'),
      }),
    );

    const result = extractVehiclePhotoZip(zip);
    expect(result.images.map((i) => i.filename).sort()).toEqual([
      'cars/corvette.WEBP',
      'cars/mustang.jpg',
    ]);
    expect(result.skipped).toEqual([
      {
        file: 'cars/notes.txt',
        reason: 'Unsupported file format (only jpg, jpeg, png, webp allowed)',
      },
    ]);
  });

  it.each([
    ['relative traversal', '../evil.jpg'],
    ['nested traversal', 'cars/../../evil.jpg'],
    ['absolute unix path', '/etc/passwd.jpg'],
    ['windows drive path', 'C:\\cars\\evil.jpg'],
  ])('rejects %s in ZIP entries', (_label, badName) => {
    const zip = Buffer.from(zipSync({ [badName]: bytes('img') }));
    expect(() => extractVehiclePhotoZip(zip)).toThrow(VehiclePhotoZipError);
    try {
      extractVehiclePhotoZip(zip);
    } catch (err) {
      expect((err as VehiclePhotoZipError).code).toBe(
        'VEHICLE_ZIP_PATH_TRAVERSAL',
      );
    }
  });

  it('enforces max archive byte size and max image count limits', () => {
    const smallZip = Buffer.from(
      zipSync({
        'a.jpg': bytes('1'),
        'b.jpg': bytes('2'),
        'c.jpg': bytes('3'),
      }),
    );

    expect(() =>
      extractVehiclePhotoZip(smallZip, { maxZipBytes: smallZip.length - 1 }),
    ).toThrow(/exceeds/i);

    try {
      extractVehiclePhotoZip(smallZip, { maxImages: 2 });
      fail('expected too many images error');
    } catch (err) {
      expect(err).toBeInstanceOf(VehiclePhotoZipError);
      expect((err as VehiclePhotoZipError).code).toBe(
        'VEHICLE_ZIP_TOO_MANY_IMAGES',
      );
    }
  });

  it('rejects empty or invalid ZIP archives', () => {
    expect(() => extractVehiclePhotoZip(Buffer.alloc(0))).toThrow(
      VehiclePhotoZipError,
    );
    expect(() => extractVehiclePhotoZip(Buffer.from('not-a-zip'))).toThrow(
      VehiclePhotoZipError,
    );
  });
});

describe('formatVehiclePhotoLibrary', () => {
  const { formatVehiclePhotoLibrary } =
    jest.requireActual<typeof import('./vehicle-photo')>('./vehicle-photo');

  it('returns null when there is nothing usable', () => {
    expect(formatVehiclePhotoLibrary([])).toBeNull();
    expect(formatVehiclePhotoLibrary(undefined)).toBeNull();
    expect(
      formatVehiclePhotoLibrary([
        { make: 'Ford', model: 'F-150', generation: null, yearFrom: null, yearTo: null, views: [], parts: [], photoCount: 1 },
      ]),
    ).toBeNull();
  });

  it('lists each car with years, views and parts, then the host rules', () => {
    const text = formatVehiclePhotoLibrary([
      { make: 'Ford', model: 'F-150', generation: null, yearFrom: 2015, yearTo: null, views: ['exterior-rear'], parts: ['taillights-pair'], photoCount: 2 },
      { make: 'Kia', model: 'Stinger', generation: null, yearFrom: null, yearTo: null, views: ['exterior-front'], parts: [], photoCount: 1 },
    ]) as string;
    expect(text).toContain('- Ford F-150 (2015–?): views exterior-rear; parts taillights-pair');
    expect(text).toContain('- Kia Stinger: views exterior-front; parts none');
    expect(text).toMatch(/Choose the HOST vehicle from this list/);
  });
});
