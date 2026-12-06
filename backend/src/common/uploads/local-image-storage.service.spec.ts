import { BadRequestException } from '@nestjs/common';
import { LocalImageStorageService } from './local-image-storage.service';

describe('LocalImageStorageService validation', () => {
  const service = new LocalImageStorageService({} as never);
  const validFile = {
    originalname: 'question.webp',
    mimetype: 'image/webp',
    size: 1024,
    buffer: Buffer.from('image'),
  };

  it.each([
    ['question.jpg', 'image/jpeg'],
    ['question.jpeg', 'image/jpeg'],
    ['question.png', 'image/png'],
    ['question.webp', 'image/webp'],
  ])('accepts supported image %s', (originalname, mimetype) => {
    expect(() =>
      service.validate({ ...validFile, originalname, mimetype }),
    ).not.toThrow();
  });

  it('rejects an unsupported image format', () => {
    expect(() =>
      service.validate({
        ...validFile,
        originalname: 'question.gif',
        mimetype: 'image/gif',
      }),
    ).toThrow(BadRequestException);
  });

  it('rejects an image larger than 5MB', () => {
    expect(() =>
      service.validate({
        ...validFile,
        size: 5 * 1024 * 1024 + 1,
      }),
    ).toThrow(BadRequestException);
  });
});

describe('reading a stored asset back by its url', () => {
  const { mkdtempSync, mkdirSync, writeFileSync } = require('fs') as typeof import('fs');
  const { tmpdir } = require('os') as typeof import('os');
  const { join } = require('path') as typeof import('path');

  const build = () => {
    const root = mkdtempSync(join(tmpdir(), 'uploads-read-'));
    mkdirSync(join(root, 'engine-assets', 'content-items'), { recursive: true });
    writeFileSync(
      join(root, 'engine-assets', 'content-items', 'engine-abc.png'),
      Buffer.from('png-bytes'),
    );
    const service = new LocalImageStorageService(
      { get: (key: string) => (key === 'UPLOADS_DIR' ? root : undefined) } as never,
      { enabled: false, put: async () => undefined, remove: async () => undefined, publicUrl: () => undefined } as never,
    );
    return { service, root };
  };

  it('returns the bytes and the content type for a stored picture', async () => {
    const { service } = build();
    const read = await service.readByUrl(
      '/uploads/engine-assets/content-items/engine-abc.png',
    );
    expect(read?.bytes.toString()).toBe('png-bytes');
    expect(read?.mimetype).toBe('image/png');
  });

  it('answers null rather than throwing when the file is not on this instance', async () => {
    // Object storage is write-only here, so a picture written by another
    // instance simply is not readable — and a drawing must fall back to its
    // no-picture form rather than fail the whole composition.
    const { service } = build();
    expect(
      await service.readByUrl('/uploads/engine-assets/content-items/missing.png'),
    ).toBeNull();
  });

  it('reads a picture another instance wrote, from object storage', async () => {
    // The composer needs bytes, not an address. A picture ingested on one
    // machine and mirrored to the bucket must be readable on every instance,
    // or a card imported from a laptop renders blank on the server.
    const asked: string[] = [];
    const service = new LocalImageStorageService(
      { get: (key: string) => (key === 'UPLOADS_DIR' ? build().root : undefined) } as never,
      {
        enabled: true,
        put: async () => undefined,
        remove: async () => undefined,
        publicUrl: () => undefined,
        get: async (key: string) => {
          asked.push(key);
          return { bytes: Buffer.from('mirrored-bytes'), contentType: 'image/webp' };
        },
      } as never,
    );

    const read = await service.readByUrl(
      '/uploads/engine-assets/fc-cards/engine-xyz.webp',
    );

    expect(read?.bytes.toString()).toBe('mirrored-bytes');
    expect(asked).toEqual(['engine-assets/fc-cards/engine-xyz.webp']);
  });

  it('keeps the local file as the first answer and leaves the bucket alone', async () => {
    const { root } = build();
    let asked = 0;
    const service = new LocalImageStorageService(
      { get: (key: string) => (key === 'UPLOADS_DIR' ? root : undefined) } as never,
      {
        enabled: true,
        put: async () => undefined,
        remove: async () => undefined,
        publicUrl: () => undefined,
        get: async () => {
          asked += 1;
          return { bytes: Buffer.from('mirrored-bytes') };
        },
      } as never,
    );

    const read = await service.readByUrl(
      '/uploads/engine-assets/content-items/engine-abc.png',
    );

    expect(read?.bytes.toString()).toBe('png-bytes');
    expect(asked).toBe(0);
  });

  it('answers null when neither this instance nor the bucket has it', async () => {
    const { root } = build();
    const service = new LocalImageStorageService(
      { get: (key: string) => (key === 'UPLOADS_DIR' ? root : undefined) } as never,
      {
        enabled: true,
        put: async () => undefined,
        remove: async () => undefined,
        publicUrl: () => undefined,
        get: async () => null,
      } as never,
    );
    expect(
      await service.readByUrl('/uploads/engine-assets/content-items/gone.png'),
    ).toBeNull();
  });

  it('refuses a traversal path before the bucket is ever asked', async () => {
    const { root } = build();
    let asked = 0;
    const service = new LocalImageStorageService(
      { get: (key: string) => (key === 'UPLOADS_DIR' ? root : undefined) } as never,
      {
        enabled: true,
        put: async () => undefined,
        remove: async () => undefined,
        publicUrl: () => undefined,
        get: async () => {
          asked += 1;
          return { bytes: Buffer.from('never') };
        },
      } as never,
    );

    expect(await service.readByUrl('/uploads/../../etc/passwd')).toBeNull();
    expect(await service.readByUrl('https://cdn.example.test/a.png')).toBeNull();
    expect(asked).toBe(0);
  });

  it('refuses anything that is not a stored asset path', async () => {
    const { service } = build();
    for (const url of [
      '/etc/passwd',
      'https://cdn.example.test/a.png',
      '/uploads/../../etc/passwd',
      '/uploads/engine-assets/../../../etc/passwd',
      '',
    ]) {
      expect(await service.readByUrl(url)).toBeNull();
    }
  });
});

describe('LocalImageStorageService audio uploads', () => {
  const { mkdtempSync, readFileSync } = require('fs') as typeof import('fs');
  const { tmpdir } = require('os') as typeof import('os');
  const { join } = require('path') as typeof import('path');

  const clip = {
    originalname: 'voice.mp3',
    mimetype: 'audio/mpeg',
    size: 2048,
    buffer: Buffer.from('mp3-bytes'),
  };

  it.each([
    ['voice.mp3', 'audio/mpeg'],
    ['voice.m4a', 'audio/x-m4a'],
    ['voice.m4a', 'audio/mp4'],
    ['voice.wav', 'audio/wav'],
    ['voice.ogg', 'audio/ogg'],
    ['voice.webm', 'audio/webm'],
  ])('accepts supported audio %s (%s)', (originalname, mimetype) => {
    const service = new LocalImageStorageService({} as never);
    expect(() =>
      service.validateAudio({ ...clip, originalname, mimetype }),
    ).not.toThrow();
  });

  it.each([
    ['voice.flac', 'audio/flac'],
    ['voice.mp3', 'image/png'],
    ['voice.png', 'image/png'],
  ])('rejects %s (%s)', (originalname, mimetype) => {
    const service = new LocalImageStorageService({} as never);
    expect(() =>
      service.validateAudio({ ...clip, originalname, mimetype }),
    ).toThrow(BadRequestException);
  });

  it('rejects audio larger than 10MB', () => {
    const service = new LocalImageStorageService({} as never);
    expect(() =>
      service.validateAudio({ ...clip, size: 10 * 1024 * 1024 + 1 }),
    ).toThrow(BadRequestException);
  });

  it('stores the clip under /uploads and mirrors it', async () => {
    const root = mkdtempSync(join(tmpdir(), 'uploads-audio-'));
    const put = jest.fn(async () => undefined);
    const service = new LocalImageStorageService(
      { get: (key: string) => (key === 'UPLOADS_DIR' ? root : undefined) } as never,
      { enabled: true, put, remove: async () => undefined, publicUrl: () => undefined } as never,
    );
    const stored = await service.saveAudio(clip, {
      directory: ['clips', 'audio'],
      filenamePrefix: 'content-item-audio',
    });
    expect(stored.url).toMatch(
      /^\/uploads\/clips\/audio\/content-item-audio-.+\.mp3$/,
    );
    expect(
      readFileSync(join(root, 'clips', 'audio', stored.filename)).toString(),
    ).toBe('mp3-bytes');
    expect(put).toHaveBeenCalledWith(
      `clips/audio/${stored.filename}`,
      clip.buffer,
      'audio/mpeg',
    );
    const readBack = await service.readByUrl(stored.url);
    expect(readBack?.mimetype).toBe('audio/mpeg');
  });
});
