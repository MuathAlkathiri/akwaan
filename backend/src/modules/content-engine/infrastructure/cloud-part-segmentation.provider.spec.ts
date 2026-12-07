import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MediaProviderError } from '../domain/media-acquisition.ports';
import { CloudPartSegmentationProvider } from './cloud-part-segmentation.provider';

/**
 * Builds a minimal valid PNG header with an IHDR chunk encoding width & height.
 */
function makeValidPngBuffer(width = 640, height = 480): Buffer {
  const buf = Buffer.alloc(24);
  // PNG signature
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buf, 0);
  // IHDR length (13)
  buf.writeUInt32BE(13, 8);
  // Chunk type 'IHDR'
  buf.write('IHDR', 12, 'ascii');
  buf.writeUInt32BE(width, 16);
  buf.writeUInt32BE(height, 20);
  return buf;
}

const makeConfig = (overrides: Record<string, string | undefined> = {}) =>
  ({
    get: (key: string) => {
      const defaults: Record<string, string | undefined> = {
        ENGINE_SEGMENTATION_API_URL: 'https://fal.run/fal-ai/grounded-sam-2',
        ENGINE_SEGMENTATION_API_KEY: 'seg-secret-key-123',
        ENGINE_SEGMENTATION_MODEL: 'grounded-sam-2',
        ENGINE_SEGMENTATION_PROVIDER: 'fal',
        ENGINE_SEGMENTATION_TIMEOUT_MS: '10000',
      };
      return key in overrides ? overrides[key] : defaults[key];
    },
  }) as unknown as ConfigService;

describe('CloudPartSegmentationProvider', () => {
  it('fails closed with SEGMENTATION_NOT_CONFIGURED when URL or API key is missing', async () => {
    const fetchFn = jest.fn() as unknown as typeof fetch;

    const missingUrl = new CloudPartSegmentationProvider(
      makeConfig({ ENGINE_SEGMENTATION_API_URL: undefined }),
      fetchFn,
    );
    await expect(
      missingUrl.segmentPart({
        imageBytes: Buffer.from('fake-jpeg'),
        imageMimetype: 'image/jpeg',
        partPrompt: 'front grille',
      }),
    ).rejects.toMatchObject({
      code: 'SEGMENTATION_NOT_CONFIGURED',
    });

    const missingKey = new CloudPartSegmentationProvider(
      makeConfig({ ENGINE_SEGMENTATION_API_KEY: '   ' }),
      fetchFn,
    );
    await expect(
      missingKey.segmentPart({
        imageBytes: Buffer.from('fake-jpeg'),
        imageMimetype: 'image/jpeg',
        partPrompt: 'front grille',
      }),
    ).rejects.toMatchObject({
      code: 'SEGMENTATION_NOT_CONFIGURED',
    });

    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('sends data URI payload and decodes a base64 data URI PNG mask response', async () => {
    const maskPng = makeValidPngBuffer(1280, 720);
    const maskDataUri = `data:image/png;base64,${maskPng.toString('base64')}`;

    let capturedBody: Record<string, unknown> | undefined;
    let capturedHeaders: Record<string, string> | undefined;

    const fetchFn = jest.fn(async (_url: string, init?: RequestInit) => {
      capturedHeaders = init?.headers as Record<string, string>;
      capturedBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
      return {
        ok: true,
        status: 200,
        json: async () => ({
          mask_image: { url: maskDataUri },
          confidence: 0.94,
        }),
      } as unknown as Response;
    }) as unknown as typeof fetch;

    const provider = new CloudPartSegmentationProvider(makeConfig(), fetchFn);
    const result = await provider.segmentPart({
      imageBytes: Buffer.from('raw-image-bytes'),
      imageMimetype: 'image/jpeg',
      partPrompt: 'steering wheel',
    });

    expect(capturedHeaders?.authorization).toBe('Key seg-secret-key-123');
    expect(capturedBody?.prompt).toBe('steering wheel');
    expect(capturedBody?.image_url).toBe(
      `data:image/jpeg;base64,${Buffer.from('raw-image-bytes').toString('base64')}`,
    );

    expect(result.maskPngBytes.equals(maskPng)).toBe(true);
    expect(result.width).toBe(1280);
    expect(result.height).toBe(720);
    expect(result.confidence).toBe(0.94);
    expect(result.provider).toBe('fal');
    expect(result.model).toBe('grounded-sam-2');
  });

  it('downloads mask image bytes when provider returns a remote mask URL', async () => {
    const maskPng = makeValidPngBuffer(1920, 1080);

    const fetchFn = jest.fn(async (url: string) => {
      if (url === 'https://fal.run/fal-ai/grounded-sam-2') {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            mask_image: {
              url: 'https://cdn.fal.media/masks/wheel-mask.png',
              width: 1920,
              height: 1080,
            },
            score: 0.88,
          }),
        } as unknown as Response;
      }
      if (url === 'https://cdn.fal.media/masks/wheel-mask.png') {
        return {
          ok: true,
          status: 200,
          arrayBuffer: async () =>
            maskPng.buffer.slice(
              maskPng.byteOffset,
              maskPng.byteOffset + maskPng.byteLength,
            ),
        } as unknown as Response;
      }
      throw new Error(`Unexpected URL: ${url}`);
    }) as unknown as typeof fetch;

    const provider = new CloudPartSegmentationProvider(makeConfig(), fetchFn);
    const result = await provider.segmentPart({
      imageBytes: Buffer.from('car-photo'),
      imageMimetype: 'image/png',
      partPrompt: 'rear taillight',
    });

    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(result.maskPngBytes.equals(maskPng)).toBe(true);
    expect(result.width).toBe(1920);
    expect(result.height).toBe(1080);
    expect(result.confidence).toBe(0.88);
  });

  it('rejects non-PNG or empty mask payloads with SEGMENTATION_INVALID_MASK', async () => {
    const notPng = Buffer.from('<html>not a png</html>');
    const fetchFn = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        maskBase64: notPng.toString('base64'),
      }),
    })) as unknown as typeof fetch;

    const provider = new CloudPartSegmentationProvider(makeConfig(), fetchFn);
    await expect(
      provider.segmentPart({
        imageBytes: Buffer.from('car-photo'),
        imageMimetype: 'image/jpeg',
        partPrompt: 'front headlight',
      }),
    ).rejects.toMatchObject({
      name: 'MediaProviderError',
      code: 'SEGMENTATION_INVALID_MASK',
    });
  });

  it('surfaces HTTP errors and timeouts as MediaProviderError', async () => {
    const httpErrFetch = jest.fn(async () => ({
      ok: false,
      status: 422,
      text: async () => 'Invalid prompt',
    })) as unknown as typeof fetch;

    const httpProvider = new CloudPartSegmentationProvider(
      makeConfig(),
      httpErrFetch,
    );
    await expect(
      httpProvider.segmentPart({
        imageBytes: Buffer.from('car'),
        imageMimetype: 'image/jpeg',
        partPrompt: 'hood',
      }),
    ).rejects.toMatchObject({ code: 'SEGMENTATION_HTTP_ERROR' });

    const abortErr = new Error('aborted');
    abortErr.name = 'AbortError';
    const timeoutProvider = new CloudPartSegmentationProvider(
      makeConfig(),
      jest.fn(async () => {
        throw abortErr;
      }) as unknown as typeof fetch,
    );
    await expect(
      timeoutProvider.segmentPart({
        imageBytes: Buffer.from('car'),
        imageMimetype: 'image/jpeg',
        partPrompt: 'hood',
      }),
    ).rejects.toBeInstanceOf(MediaProviderError);
    await expect(
      timeoutProvider.segmentPart({
        imageBytes: Buffer.from('car'),
        imageMimetype: 'image/jpeg',
        partPrompt: 'hood',
      }),
    ).rejects.toMatchObject({ code: 'SEGMENTATION_TIMEOUT' });
  });

  it('logs sanitized engine_segmentation_http_error (no data URIs or keys, <=300 chars) on non-OK response', async () => {
    const warnSpy = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    try {
      const noisyBody =
        '{"detail":"bad data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD and Key seg-secret-key-123 and fal_secret1234567890 ' +
        'y'.repeat(400) +
        '"}';
      const provider = new CloudPartSegmentationProvider(
        makeConfig(),
        jest.fn(async () => ({
          ok: false,
          status: 400,
          text: async () => noisyBody,
        })) as unknown as typeof fetch,
      );

      let thrown: MediaProviderError | undefined;
      try {
        await provider.segmentPart({
          imageBytes: Buffer.from('car'),
          imageMimetype: 'image/jpeg',
          partPrompt: 'hood',
        });
      } catch (err) {
        thrown = err as MediaProviderError;
      }

      expect(thrown).toBeInstanceOf(MediaProviderError);
      expect(thrown?.code).toBe('SEGMENTATION_HTTP_ERROR');
      expect(thrown?.message).not.toContain('data:image/jpeg');
      expect(thrown?.message).not.toContain('seg-secret-key-123');
      expect(thrown?.message).not.toContain('fal_secret1234567890');

      const logged = warnSpy.mock.calls.find(
        ([arg]) =>
          typeof arg === 'object' &&
          arg !== null &&
          (arg as { event?: string }).event ===
            'engine_segmentation_http_error',
      )?.[0] as {
        provider: string;
        model: string;
        status: number;
        body: string;
      };
      expect(logged).toBeDefined();
      expect(logged.provider).toBe('fal');
      expect(logged.model).toBe('grounded-sam-2');
      expect(logged.status).toBe(400);
      expect(logged.body.length).toBeLessThanOrEqual(300);
      expect(logged.body).not.toContain('data:image/jpeg');
      expect(logged.body).not.toContain('seg-secret-key-123');
      expect(logged.body).not.toContain('fal_secret1234567890');
    } finally {
      warnSpy.mockRestore();
    }
  });
});
