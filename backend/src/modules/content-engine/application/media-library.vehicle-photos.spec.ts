import { createHash } from 'node:crypto';
import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { zipSync } from 'fflate';
import sharp from 'sharp';
import { encodePng, RgbaImage } from '../domain/pixel-lock-compositor';
import { VEHICLE_PHOTO_KIND } from '../domain/vehicle-photo';
import {
  MediaLibraryService,
  VEHICLE_PHOTO_IMPORT_PROVIDER,
} from './media-library.service';
import type { VehiclePhotoTagResult } from './media-visual-check.service';

const actor = { id: 'admin-1', email: 'owner@akwaan.test' } as never;

const makeSolidPng = (
  width: number,
  height: number,
  rgba: [number, number, number, number],
): Buffer => {
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i += 1) {
    data[i * 4] = rgba[0];
    data[i * 4 + 1] = rgba[1];
    data[i * 4 + 2] = rgba[2];
    data[i * 4 + 3] = rgba[3];
  }
  return encodePng({ width, height, data } as RgbaImage);
};

const chain = <T>(value: T) => {
  const query = {
    sort: () => query,
    limit: () => query,
    select: () => query,
    lean: () => query,
    exec: async () => value,
  };
  return query;
};

describe('MediaLibraryService — vehicle-photo import & lookup', () => {
  const imgA = makeSolidPng(80, 60, [20, 40, 80, 255]);
  const imgB = makeSolidPng(80, 60, [90, 120, 40, 255]);

  const buildHarness = (options: {
    existingBySha?: Set<string>;
    rejectedBySha?: Set<string>;
    tagReplies?: VehiclePhotoTagResult[];
    visualAvailable?: boolean;
    findRows?: Record<string, unknown>[];
  } = {}) => {
    const storedDocs: Record<string, unknown>[] = [];
    const existingBySha = options.existingBySha ?? new Set<string>();
    let tagIndex = 0;

    const entries = {
      find: jest.fn(() => chain(options.findRows ?? [])),
      findOne: jest.fn((filter: Record<string, unknown>) => {
        const orList = (filter.$or as Array<Record<string, unknown>>) ?? [];
        const shaQuery = orList.find((c) => typeof c['asset.sha256'] === 'string');
        const sha = shaQuery?.['asset.sha256'] as string | undefined;
        const found =
          sha && existingBySha.has(sha)
            ? {
                _id: 'existing-1',
                kind: VEHICLE_PHOTO_KIND,
                ...(options.rejectedBySha?.has(sha)
                  ? { vehicle: { tagStatus: 'rejected' } }
                  : {}),
              }
            : null;
        return chain(found);
      }),
      create: jest.fn(async (doc: Record<string, unknown>) => {
        storedDocs.push(doc);
        const sha = (doc.asset as { sha256?: string })?.sha256;
        if (sha) existingBySha.add(sha);
        return { toObject: () => ({ _id: `veh-${storedDocs.length}`, ...doc }) };
      }),
      deleteOne: jest.fn(() => chain({ deletedCount: 1 })),
    };

    const ingestion = {
      ingestBytes: jest.fn(async ({ bytes }: { bytes: Buffer }) => {
        const sha256 = createHash('sha256').update(bytes).digest('hex');
        const meta = await sharp(bytes).metadata();
        return {
          status: 'resolved' as const,
          asset: {
            url: `/uploads/world-content/content-items/engine-${sha256}.jpg`,
            mimetype: meta.format === 'jpeg' ? 'image/jpeg' : 'image/png',
            width: meta.width ?? 80,
            height: meta.height ?? 60,
            sha256,
          },
          provenance: { acquisition: 'upload', provider: VEHICLE_PHOTO_IMPORT_PROVIDER },
          rights: { status: 'UNKNOWN', source: 'unrecorded' },
        };
      }),
    };

    const defaultTagged: VehiclePhotoTagResult = {
      status: 'tagged',
      make: 'Ford',
      model: 'F-150',
      generation: '13th gen',
      yearFrom: 2015,
      yearTo: 2020,
      identityKey: 'ford-f-150-13th-gen',
      view: 'exterior-front',
      visibleParts: ['front-grille', 'headlights-pair'],
      isSingleCarMainSubject: true,
      revealingText: false,
      reason: 'Clear front three-quarter photo of Ford F-150.',
    };

    const visualCheck = {
      isAvailable: jest.fn(() => options.visualAvailable ?? true),
      tagVehiclePhoto: jest.fn(async () => {
        const reply = options.tagReplies?.[tagIndex] ?? defaultTagged;
        tagIndex += 1;
        return reply;
      }),
    };

    const service = new MediaLibraryService(
      entries as never,
      ingestion as never,
      undefined,
      visualCheck as never,
    );

    return { service, entries, ingestion, visualCheck, storedDocs };
  };

  it('imports ZIP images, tags them via vision with a budget scope, and records provenance', async () => {
    const { service, ingestion, visualCheck, storedDocs } = buildHarness();
    const zip = Buffer.from(
      zipSync({
        'ford/f150-front.png': new Uint8Array(imgA),
        '__MACOSX/ford/._f150-front.png': new Uint8Array(imgA),
      }),
    );

    const summary = await service.importVehiclePhotosZip(
      { buffer: zip, originalname: 'cars.zip' },
      actor,
    );

    expect(summary).toEqual({
      imported: 1,
      duplicates: 0,
      rejected: [],
      tagged: [
        {
          file: 'ford/f150-front.png',
          identityKey: 'ford-f-150-13th-gen',
          view: 'exterior-front',
          visibleParts: ['front-grille', 'headlights-pair'],
        },
      ],
    });
    expect(ingestion.ingestBytes).toHaveBeenCalledWith(
      expect.objectContaining({
        acquisition: 'upload',
        provenance: { provider: VEHICLE_PHOTO_IMPORT_PROVIDER },
      }),
    );
    expect(visualCheck.tagVehiclePhoto).toHaveBeenCalledWith(
      expect.any(Buffer),
      'image/png',
      expect.objectContaining({
        jobId: expect.stringMatching(/^media-library-import:/),
        reservationKey: expect.stringContaining('vehicle-tag:0:'),
      }),
    );
    expect(storedDocs).toHaveLength(1);
    expect(storedDocs[0]).toMatchObject({
      kind: VEHICLE_PHOTO_KIND,
      name: expect.stringMatching(/^vehicle-photo:[0-9a-f]{16}$/),
      provenance: {
        provider: VEHICLE_PHOTO_IMPORT_PROVIDER,
        uploadedBy: 'owner@akwaan.test',
        originalFilename: 'ford/f150-front.png',
      },
      vehicle: {
        make: 'Ford',
        model: 'F-150',
        generation: '13th gen',
        identityKey: 'ford-f-150-13th-gen',
        view: 'exterior-front',
        visibleParts: ['front-grille', 'headlights-pair'],
        tagStatus: 'tagged',
        taggedBy: 'vision',
      },
    });
  });

  it('downscales images larger than 1600px on the long side to JPEG q90', async () => {
    const bigJpeg = await sharp({
      create: {
        width: 2400,
        height: 1200,
        channels: 3,
        background: { r: 60, g: 80, b: 100 },
      },
    })
      .jpeg({ quality: 90 })
      .toBuffer();

    const { service, ingestion } = buildHarness();
    const zip = Buffer.from(
      zipSync({ 'big-car.jpg': new Uint8Array(bigJpeg) }),
    );

    const summary = await service.importVehiclePhotosZip({ buffer: zip }, actor);
    expect(summary.imported).toBe(1);
    const ingestedBytes = (
      ingestion.ingestBytes.mock.calls[0] as unknown as [{ bytes: Buffer }]
    )[0].bytes;
    const meta = await sharp(ingestedBytes).metadata();
    expect(meta.format).toBe('jpeg');
    expect(meta.width).toBe(1600);
    expect(meta.height).toBe(800);
  });

  it('skips duplicates both inside the same ZIP and already stored in the library by sha256', async () => {
    const shaB = createHash('sha256').update(imgB).digest('hex');
    const { service, ingestion, visualCheck } = buildHarness({
      existingBySha: new Set([shaB]),
    });

    const zip = Buffer.from(
      zipSync({
        'car-a-1.png': new Uint8Array(imgA),
        'car-a-copy.png': new Uint8Array(imgA),
        'car-b-existing.png': new Uint8Array(imgB),
      }),
    );

    const summary = await service.importVehiclePhotosZip({ buffer: zip }, actor);
    expect(summary.imported).toBe(1);
    expect(summary.duplicates).toBe(2);
    expect(summary.rejected).toEqual([]);
    // Only the single novel image was stored and vision-tagged
    expect(ingestion.ingestBytes).toHaveBeenCalledTimes(1);
    expect(visualCheck.tagVehiclePhoto).toHaveBeenCalledTimes(1);
  });

  it('re-tags a photo that an earlier import rejected instead of skipping it', async () => {
    const shaA = createHash('sha256').update(imgA).digest('hex');
    const { service, entries, visualCheck, storedDocs } = buildHarness({
      existingBySha: new Set([shaA]),
      rejectedBySha: new Set([shaA]),
    });
    const zip = Buffer.from(zipSync({ 'retry.png': new Uint8Array(imgA) }));

    const summary = await service.importVehiclePhotosZip({ buffer: zip }, actor);
    expect(summary.duplicates).toBe(0);
    expect(summary.imported).toBe(1);
    expect(entries.deleteOne).toHaveBeenCalledWith({ _id: 'existing-1' });
    expect(visualCheck.tagVehiclePhoto).toHaveBeenCalledTimes(1);
    expect(storedDocs[0]).toMatchObject({ vehicle: { tagStatus: 'tagged' } });
  });

  it('persists vision-rejected photos with tagStatus rejected and reports them in summary.rejected', async () => {
    const { service, storedDocs } = buildHarness({
      tagReplies: [
        {
          status: 'rejected',
          make: '',
          model: '',
          generation: null,
          yearFrom: null,
          yearTo: null,
          identityKey: '',
          view: null,
          visibleParts: [],
          isSingleCarMainSubject: false,
          revealingText: false,
          reason: 'not a single car main subject — multi-car dealership lot',
        },
      ],
    });
    const zip = Buffer.from(
      zipSync({ 'lot.png': new Uint8Array(imgA) }),
    );

    const summary = await service.importVehiclePhotosZip({ buffer: zip }, actor);
    expect(summary.imported).toBe(0);
    expect(summary.rejected).toEqual([
      {
        file: 'lot.png',
        reason: 'not a single car main subject — multi-car dealership lot',
      },
    ]);
    expect(storedDocs).toHaveLength(1);
    expect(storedDocs[0]).toMatchObject({
      kind: VEHICLE_PHOTO_KIND,
      vehicle: {
        tagStatus: 'rejected',
        tagReason: 'not a single car main subject — multi-car dealership lot',
      },
    });
  });

  it('stops tagging remaining photos when budget is exceeded', async () => {
    const imgC = makeSolidPng(80, 60, [200, 10, 10, 255]);
    const imgD = makeSolidPng(80, 60, [10, 200, 10, 255]);
    const imgE = makeSolidPng(80, 60, [10, 10, 200, 255]);
    const budgetReply: VehiclePhotoTagResult = {
      status: 'unavailable',
      budgetExceeded: true,
      make: '',
      model: '',
      generation: null,
      yearFrom: null,
      yearTo: null,
      identityKey: '',
      view: null,
      visibleParts: [],
      isSingleCarMainSubject: false,
      revealingText: false,
      reason: 'Budget exceeded: batch cap reached',
    };
    const { service, storedDocs, visualCheck } = buildHarness({
      tagReplies: [budgetReply, budgetReply, budgetReply, budgetReply, budgetReply],
    });
    const zip = Buffer.from(
      zipSync({
        '1.png': new Uint8Array(imgA),
        '2.png': new Uint8Array(imgB),
        '3.png': new Uint8Array(imgC),
        '4.png': new Uint8Array(imgD),
        '5.png': new Uint8Array(imgE),
      }),
    );

    const summary = await service.importVehiclePhotosZip({ buffer: zip }, actor);
    expect(summary.imported).toBe(0);
    expect(summary.rejected).toHaveLength(5);
    expect(storedDocs).toHaveLength(0);
    // Concurrency 3 means at most the initial 3 in-flight workers call vision;
    // items 4 and 5 are short-circuited without calling tagVehiclePhoto.
    expect(visualCheck.tagVehiclePhoto.mock.calls.length).toBeLessThanOrEqual(3);
    expect(
      summary.rejected.some((r) => r.reason === 'Budget cap exceeded'),
    ).toBe(true);
  });

  it('refuses import when vision tagging is unavailable or ZIP is invalid/traversal', async () => {
    const unavailable = buildHarness({ visualAvailable: false }).service;
    const validZip = Buffer.from(zipSync({ 'a.png': new Uint8Array(imgA) }));
    await expect(
      unavailable.importVehiclePhotosZip({ buffer: validZip }, actor),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);

    const { service } = buildHarness();
    const badZip = Buffer.from(zipSync({ '../evil.png': new Uint8Array(imgA) }));
    await expect(
      service.importVehiclePhotosZip({ buffer: badZip }, actor),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('finds and ranks tagged vehicle photos by make, model, view, part, and generation', async () => {
    const { service, entries } = buildHarness({
      findRows: [
        {
          _id: 'v-old',
          name: 'vehicle-photo:1111111111111111',
          kind: VEHICLE_PHOTO_KIND,
          asset: { url: '/uploads/old.jpg', mimetype: 'image/jpeg', width: 1200, height: 800, sha256: '1'.repeat(64) },
          vehicle: {
            make: 'BMW',
            model: 'M4',
            generation: 'F82',
            yearFrom: 2014,
            yearTo: 2020,
            identityKey: 'bmw-m4-f82',
            view: 'exterior-front',
            visibleParts: ['front-grille', 'headlights-pair'],
            tagStatus: 'tagged',
            tagReason: 'ok',
            taggedBy: 'vision',
            taggedAt: '2026-12-07T00:00:00.000Z',
          },
          createdByEmail: 'owner@akwaan.test',
        },
        {
          _id: 'v-exact',
          name: 'vehicle-photo:2222222222222222',
          kind: VEHICLE_PHOTO_KIND,
          asset: { url: '/uploads/g82.jpg', mimetype: 'image/jpeg', width: 1200, height: 800, sha256: '2'.repeat(64) },
          vehicle: {
            make: 'BMW',
            model: 'M4',
            generation: 'G82',
            yearFrom: 2021,
            yearTo: 2025,
            identityKey: 'bmw-m4-g82',
            view: 'exterior-front',
            visibleParts: ['front-grille', 'headlights-pair'],
            tagStatus: 'tagged',
            tagReason: 'ok',
            taggedBy: 'vision',
            taggedAt: '2026-12-07T00:00:00.000Z',
          },
          createdByEmail: 'owner@akwaan.test',
        },
      ],
    });

    const matches = await service.findVehiclePhotos({
      targetVehicleIdentity: 'bmw-m4-g82-2021',
      targetVehicleLabel: 'BMW M4 (G82)',
      viewType: 'exterior-front',
      intruderPartIdentity: 'front-grille',
    });

    expect(entries.find).toHaveBeenCalledWith({
      kind: VEHICLE_PHOTO_KIND,
      'vehicle.tagStatus': 'tagged',
      'vehicle.view': { $in: ['exterior-front', 'exterior-side'] },
      'vehicle.visibleParts': 'front-grille',
    });
    expect(matches.map((m) => m.id)).toEqual(['v-exact', 'v-old']);
  });
});

describe('MediaLibraryService.listVehiclePhotoHosts', () => {
  const make = (aggregateResult: unknown) => {
    const entries = {
      aggregate: jest.fn(() => ({
        exec: () =>
          aggregateResult instanceof Error
            ? Promise.reject(aggregateResult)
            : Promise.resolve(aggregateResult),
      })),
    };
    return {
      entries,
      service: new MediaLibraryService(entries as never, {} as never),
    };
  };

  it('flattens parts, sorts views and keeps only rows with make and model', async () => {
    const { service, entries } = make([
      {
        _id: { make: 'Chevrolet', model: 'Silverado', generation: 'T1XX' },
        yearFrom: 2019,
        yearTo: 2024,
        views: ['interior-cockpit', 'exterior-front'],
        parts: [['front-grille', 'wheel-rim'], ['steering-wheel', 'wheel-rim']],
        photoCount: 3,
      },
      { _id: { make: '', model: 'X', generation: null }, yearFrom: null, yearTo: null, views: [], parts: [], photoCount: 1 },
    ]);
    await expect(service.listVehiclePhotoHosts()).resolves.toEqual([
      {
        make: 'Chevrolet',
        model: 'Silverado',
        generation: 'T1XX',
        yearFrom: 2019,
        yearTo: 2024,
        views: ['exterior-front', 'interior-cockpit'],
        parts: ['front-grille', 'steering-wheel', 'wheel-rim'],
        photoCount: 3,
      },
    ]);
    const pipeline = entries.aggregate.mock.calls[0] as unknown as [Array<Record<string, unknown>>];
    expect(pipeline[0][0]).toEqual({
      $match: { kind: VEHICLE_PHOTO_KIND, 'vehicle.tagStatus': 'tagged', 'vehicle.view': { $ne: null } },
    });
  });

  it('returns an empty list when the database fails', async () => {
    const { service } = make(new Error('db down'));
    await expect(service.listVehiclePhotoHosts()).resolves.toEqual([]);
  });
});
