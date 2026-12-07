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

const QUEUE_SUBMIT_URL = 'https://queue.fal.run/fal-ai/grounded-sam-2';
const QUEUE_STATUS_URL =
  'https://queue.fal.run/fal-ai/grounded-sam-2/requests/seg-req-1/status';
const QUEUE_RESPONSE_URL =
  'https://queue.fal.run/fal-ai/grounded-sam-2/requests/seg-req-1';
const QUEUE_CANCEL_URL =
  'https://queue.fal.run/fal-ai/grounded-sam-2/requests/seg-req-1/cancel';

function makeFalQueueFetch(
  resultPayload: Record<string, unknown>,
  options: {
    statuses?: Array<Record<string, unknown>>;
    extraRoutes?: (
      url: string,
      init?: RequestInit,
    ) => Promise<Response> | undefined;
    onSubmit?: (url: string, init?: RequestInit) => void;
  } = {},
): typeof fetch {
  const statuses = options.statuses ?? [
    { status: 'IN_QUEUE', request_id: 'seg-req-1' },
    { status: 'IN_PROGRESS', request_id: 'seg-req-1' },
    { status: 'COMPLETED', request_id: 'seg-req-1' },
  ];
  let statusIdx = 0;

  return jest.fn(async (url: string, init?: RequestInit) => {
    if (url === QUEUE_SUBMIT_URL) {
      options.onSubmit?.(url, init);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          status: 'IN_QUEUE',
          request_id: 'seg-req-1',
          status_url: QUEUE_STATUS_URL,
          response_url: QUEUE_RESPONSE_URL,
          cancel_url: QUEUE_CANCEL_URL,
        }),
      } as unknown as Response;
    }
    if (url === QUEUE_STATUS_URL) {
      const entry = statuses[Math.min(statusIdx, statuses.length - 1)];
      statusIdx += 1;
      return {
        ok: true,
        status: entry.status === 'COMPLETED' ? 200 : 202,
        json: async () => entry,
      } as unknown as Response;
    }
    if (url === QUEUE_RESPONSE_URL) {
      return {
        ok: true,
        status: 200,
        json: async () => resultPayload,
      } as unknown as Response;
    }
    const extra = options.extraRoutes?.(url, init);
    if (extra) return extra;
    throw new Error(`Unexpected URL: ${url}`);
  }) as unknown as typeof fetch;
}

describe('CloudPartSegmentationProvider', () => {
  it('fails closed with SEGMENTATION_NOT_CONFIGURED when URL or API key is missing', async () => {
    const fetchFn = jest.fn() as unknown as typeof fetch;

    const missingUrl = new CloudPartSegmentationProvider(
      makeConfig({ ENGINE_SEGMENTATION_API_URL: undefined }),
      fetchFn,
      { pollIntervalMs: 0 },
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
      { pollIntervalMs: 0 },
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

  it('uses fal queue (submit -> IN_QUEUE -> IN_PROGRESS -> COMPLETED -> result) and decodes base64 PNG mask', async () => {
    const maskPng = makeValidPngBuffer(1280, 720);
    const maskDataUri = `data:image/png;base64,${maskPng.toString('base64')}`;

    let capturedSubmitUrl: string | undefined;
    let capturedBody: Record<string, unknown> | undefined;
    let capturedHeaders: Record<string, string> | undefined;

    const fetchFn = makeFalQueueFetch(
      {
        mask_image: { url: maskDataUri },
        confidence: 0.94,
      },
      {
        onSubmit: (url, init) => {
          capturedSubmitUrl = url;
          capturedHeaders = init?.headers as Record<string, string>;
          capturedBody = JSON.parse(String(init?.body)) as Record<
            string,
            unknown
          >;
        },
      },
    );

    const provider = new CloudPartSegmentationProvider(makeConfig(), fetchFn, {
      pollIntervalMs: 0,
    });
    const result = await provider.segmentPart({
      imageBytes: Buffer.from('raw-image-bytes'),
      imageMimetype: 'image/jpeg',
      partPrompt: 'steering wheel',
    });

    expect(capturedSubmitUrl).toBe(QUEUE_SUBMIT_URL);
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
    // 1 submit + 3 polls + 1 result fetch
    expect(fetchFn).toHaveBeenCalledTimes(5);
  });

  it('keeps queue.fal.run URL as is and downloads remote mask URL returned by result', async () => {
    const maskPng = makeValidPngBuffer(1920, 1080);

    const fetchFn = makeFalQueueFetch(
      {
        mask_image: {
          url: 'https://cdn.fal.media/masks/wheel-mask.png',
          width: 1920,
          height: 1080,
        },
        score: 0.88,
      },
      {
        statuses: [{ status: 'COMPLETED', request_id: 'seg-req-1' }],
        extraRoutes: (url) => {
          if (url === 'https://cdn.fal.media/masks/wheel-mask.png') {
            return Promise.resolve({
              ok: true,
              status: 200,
              arrayBuffer: async () =>
                maskPng.buffer.slice(
                  maskPng.byteOffset,
                  maskPng.byteOffset + maskPng.byteLength,
                ),
            } as unknown as Response);
          }
          return undefined;
        },
      },
    );

    const provider = new CloudPartSegmentationProvider(
      makeConfig({
        ENGINE_SEGMENTATION_API_URL: QUEUE_SUBMIT_URL,
      }),
      fetchFn,
      { pollIntervalMs: 0 },
    );
    const result = await provider.segmentPart({
      imageBytes: Buffer.from('car-photo'),
      imageMimetype: 'image/png',
      partPrompt: 'rear taillight',
    });

    // submit + 1 poll + result + mask download
    expect(fetchFn).toHaveBeenCalledTimes(4);
    expect(result.maskPngBytes.equals(maskPng)).toBe(true);
    expect(result.width).toBe(1920);
    expect(result.height).toBe(1080);
    expect(result.confidence).toBe(0.88);
  });

  it('throws SEGMENTATION_FAILED and logs request_id when fal queue COMPLETED carries error', async () => {
    const warnSpy = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    try {
      const fetchFn = makeFalQueueFetch(
        {},
        {
          statuses: [
            { status: 'IN_PROGRESS', request_id: 'seg-req-1' },
            {
              status: 'COMPLETED',
              request_id: 'seg-req-1',
              error_type: 'model_runtime_error',
              error:
                'Mask failed with Key seg-secret-key-123 and data:image/jpeg;base64,/9j/4AAQ',
            },
          ],
        },
      );

      const provider = new CloudPartSegmentationProvider(
        makeConfig(),
        fetchFn,
        { pollIntervalMs: 0 },
      );

      let thrown: MediaProviderError | undefined;
      try {
        await provider.segmentPart({
          imageBytes: Buffer.from('car-photo'),
          imageMimetype: 'image/jpeg',
          partPrompt: 'front grille',
        });
      } catch (err) {
        thrown = err as MediaProviderError;
      }

      expect(thrown).toBeInstanceOf(MediaProviderError);
      expect(thrown?.code).toBe('SEGMENTATION_FAILED');
      expect(thrown?.message).toContain('seg-req-1');
      expect(thrown?.message).toContain('model_runtime_error:');
      expect(thrown?.message).not.toContain('seg-secret-key-123');
      expect(thrown?.message).not.toContain('data:image/jpeg');

      expect(warnSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          event: 'engine_segmentation_failed',
          provider: 'fal',
          model: 'grounded-sam-2',
          request_id: 'seg-req-1',
          error_type: 'model_runtime_error',
        }),
      );
    } finally {
      warnSpy.mockRestore();
    }
  });

  it('cancels on timeout and throws SEGMENTATION_TIMEOUT with request_id and last status', async () => {
    const warnSpy = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    try {
      let cancelCalled = false;
      const fetchFn = jest.fn(async (url: string, init?: RequestInit) => {
        if (url === QUEUE_SUBMIT_URL) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              status: 'IN_QUEUE',
              request_id: 'seg-timeout-9',
              status_url: QUEUE_STATUS_URL,
              response_url: QUEUE_RESPONSE_URL,
              cancel_url: QUEUE_CANCEL_URL,
            }),
          } as unknown as Response;
        }
        if (url === QUEUE_STATUS_URL) {
          return {
            ok: true,
            status: 202,
            json: async () => ({
              status: 'IN_PROGRESS',
              request_id: 'seg-timeout-9',
            }),
          } as unknown as Response;
        }
        if (url === QUEUE_CANCEL_URL && init?.method === 'PUT') {
          cancelCalled = true;
          return { ok: true, status: 200 } as unknown as Response;
        }
        throw new Error(`Unexpected URL: ${url}`);
      }) as unknown as typeof fetch;

      const provider = new CloudPartSegmentationProvider(
        makeConfig({ ENGINE_SEGMENTATION_TIMEOUT_MS: '30' }),
        fetchFn,
        { pollIntervalMs: 5 },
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

      expect(cancelCalled).toBe(true);
      expect(thrown).toBeInstanceOf(MediaProviderError);
      expect(thrown?.code).toBe('SEGMENTATION_TIMEOUT');
      expect(thrown?.message).toContain('seg-timeout-9');
      expect(thrown?.message).toMatch(/IN_QUEUE|IN_PROGRESS/);
      expect(warnSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          event: 'engine_segmentation_request_failed',
          isAbort: true,
          request_id: 'seg-timeout-9',
        }),
      );
    } finally {
      warnSpy.mockRestore();
    }
  });

  it('rejects non-PNG or empty mask payloads with SEGMENTATION_INVALID_MASK', async () => {
    const notPng = Buffer.from('<html>not a png</html>');
    const fetchFn = makeFalQueueFetch(
      { maskBase64: notPng.toString('base64') },
      { statuses: [{ status: 'COMPLETED', request_id: 'seg-req-1' }] },
    );

    const provider = new CloudPartSegmentationProvider(makeConfig(), fetchFn, {
      pollIntervalMs: 0,
    });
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

  it('keeps synchronous POST unchanged for non-fal providers', async () => {
    const maskPng = makeValidPngBuffer(800, 600);
    const maskDataUri = `data:image/png;base64,${maskPng.toString('base64')}`;

    let capturedUrl: string | undefined;
    let capturedHeaders: Record<string, string> | undefined;

    const fetchFn = jest.fn(async (url: string, init?: RequestInit) => {
      capturedUrl = url;
      capturedHeaders = init?.headers as Record<string, string>;
      return {
        ok: true,
        status: 200,
        json: async () => ({ mask_image: { url: maskDataUri } }),
      } as unknown as Response;
    }) as unknown as typeof fetch;

    const provider = new CloudPartSegmentationProvider(
      makeConfig({
        ENGINE_SEGMENTATION_PROVIDER: 'custom',
        ENGINE_SEGMENTATION_API_URL: 'https://seg.internal.example/v1/segment',
      }),
      fetchFn,
    );

    const result = await provider.segmentPart({
      imageBytes: Buffer.from('car-photo'),
      imageMimetype: 'image/jpeg',
      partPrompt: 'front grille',
    });

    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(capturedUrl).toBe('https://seg.internal.example/v1/segment');
    expect(capturedHeaders?.authorization).toBe('Bearer seg-secret-key-123');
    expect(result.maskPngBytes.equals(maskPng)).toBe(true);
    expect(result.provider).toBe('custom');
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
        { pollIntervalMs: 0 },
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
