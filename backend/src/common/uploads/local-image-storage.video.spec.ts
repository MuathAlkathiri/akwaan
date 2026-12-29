import { mkdtempSync, readFileSync, readdirSync } from 'fs';
import type { AddressInfo } from 'net';
import { tmpdir } from 'os';
import { join } from 'path';
import { BadRequestException } from '@nestjs/common';
import express from 'express';
import { LocalImageStorageService } from './local-image-storage.service';

const CLIP = readFileSync(
  join(__dirname, '../../../test/fixtures/media/generated-clip.mp4'),
);
const OPTIONS = {
  directory: ['clips', 'video'],
  filenamePrefix: 'content-item-video',
};

function storage() {
  const root = mkdtempSync(join(tmpdir(), 'uploads-video-'));
  const put = jest.fn(() => Promise.resolve());
  const service = new LocalImageStorageService(
    {
      get: (key: string) => (key === 'UPLOADS_DIR' ? root : undefined),
    } as never,
    {
      enabled: true,
      put,
      remove: () => Promise.resolve(),
      publicUrl: () => undefined,
    } as never,
  );
  return { root, put, service };
}

const upload = (over: Record<string, unknown> = {}) => ({
  originalname: 'trend.mp4',
  mimetype: 'video/mp4',
  size: CLIP.length,
  buffer: CLIP,
  ...over,
});

describe('LocalImageStorageService.saveVideo', () => {
  it('stores and mirrors the clip as video/mp4 and reports its length', async () => {
    const { put, service } = storage();
    const stored = await service.saveVideo(upload(), OPTIONS);
    expect(stored.url).toMatch(
      /^\/uploads\/clips\/video\/content-item-video-.+\.mp4$/,
    );
    expect(stored.durationMs).toBeGreaterThanOrEqual(2000);
    expect(put).toHaveBeenCalledWith(
      `clips/video/${stored.filename}`,
      CLIP,
      'video/mp4',
    );
    expect((await service.readByUrl(stored.url))?.mimetype).toBe('video/mp4');
  });

  it('judges the bytes, not the name or the claimed type', async () => {
    const { service } = storage();
    const stored = await service.saveVideo(
      upload({
        originalname: 'clip.html',
        mimetype: 'application/octet-stream',
      }),
      OPTIONS,
    );
    expect(stored.filename).toMatch(/\.mp4$/);
    expect(stored.mimetype).toBe('video/mp4');
  });

  it('writes nothing for a file that only claims to be a video', async () => {
    const { root, put, service } = storage();
    await expect(
      service.saveVideo(
        upload({ buffer: Buffer.from('<script>alert(1)</script>') }),
        OPTIONS,
      ),
    ).rejects.toThrow(BadRequestException);
    expect(readdirSync(root)).toEqual([]);
    expect(put).not.toHaveBeenCalled();
  });

  it('refuses more than 10MB, naming the reason', async () => {
    const { service } = storage();
    const buffer = Buffer.concat([CLIP, Buffer.alloc(10 * 1024 * 1024)]);
    await expect(
      service.saveVideo(upload({ buffer, size: 1 }), OPTIONS),
    ).rejects.toMatchObject({ response: { code: 'CLIP_TOO_LARGE' } });
  });

  // What Safari asks before it plays anything, against the same static handler
  // `main.ts` mounts on `/uploads`.
  it('is served as video/mp4 and answers a range request', async () => {
    const { root, service } = storage();
    const stored = await service.saveVideo(upload(), OPTIONS);
    const server = express()
      .use('/uploads', express.static(root))
      .listen(0, '127.0.0.1');
    try {
      await new Promise((resolve) => server.once('listening', resolve));
      const { port } = server.address() as AddressInfo;
      const response = await fetch(`http://127.0.0.1:${port}${stored.url}`, {
        headers: { Range: 'bytes=0-1' },
      });
      expect(response.status).toBe(206);
      expect(response.headers.get('content-type')).toBe('video/mp4');
      expect(response.headers.get('content-range')).toBe(
        `bytes 0-1/${CLIP.length}`,
      );
      expect((await response.arrayBuffer()).byteLength).toBe(2);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
