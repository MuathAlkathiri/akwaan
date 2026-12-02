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
