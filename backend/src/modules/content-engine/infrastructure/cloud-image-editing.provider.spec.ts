import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MediaProviderError } from '../domain/media-acquisition.ports';
import sharp from 'sharp';
import {
  CloudImageEditingProvider,
  nearestFalAspectRatio,
} from './cloud-image-editing.provider';

const SAMPLE_PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);
const SAMPLE_JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);

const makeConfig = (overrides: Record<string, string | undefined> = {}) =>
  ({
    get: (key: string) => {
      const defaults: Record<string, string | undefined> = {
        ENGINE_IMAGE_EDIT_API_URL:
          'https://openrouter.ai/api/v1/chat/completions',
        ENGINE_IMAGE_EDIT_API_KEY: 'edit-secret-key-xyz',
        ENGINE_IMAGE_EDIT_MODEL: 'google/gemini-2.5-flash-image-preview',
        ENGINE_IMAGE_EDIT_PROVIDER: 'openrouter',
        ENGINE_IMAGE_EDIT_TIMEOUT_MS: '15000',
      };
      return key in overrides ? overrides[key] : defaults[key];
    },
  }) as unknown as ConfigService;

const baseInput = {
  originalImageBytes: SAMPLE_JPEG,
  originalMimetype: 'image/jpeg',
  maskPngBytes: SAMPLE_PNG,
  referenceImageBytes: Buffer.from('intruder-ref-jpeg'),
  referenceMimetype: 'image/jpeg',
  instruction:
    'Replace the masked front grille with a BMW kidney grille seamlessly matching lighting.',
  editedRegion: 'front grille',
};

describe('CloudImageEditingProvider', () => {
  it('fails closed when URL, API key, or model is missing, or provider is unsupported', async () => {
    const fetchFn = jest.fn() as unknown as typeof fetch;

    for (const missing of [
      { ENGINE_IMAGE_EDIT_API_URL: undefined },
      { ENGINE_IMAGE_EDIT_API_KEY: '' },
      { ENGINE_IMAGE_EDIT_MODEL: undefined },
    ]) {
      const provider = new CloudImageEditingProvider(
        makeConfig(missing),
        fetchFn,
      );
      await expect(provider.editImage(baseInput)).rejects.toMatchObject({
        code: 'IMAGE_EDIT_NOT_CONFIGURED',
      });
    }

    const unsupported = new CloudImageEditingProvider(
      makeConfig({ ENGINE_IMAGE_EDIT_PROVIDER: 'unknown-cloud' }),
      fetchFn,
    );
    await expect(unsupported.editImage(baseInput)).rejects.toMatchObject({
      code: 'IMAGE_EDIT_UNSUPPORTED_PROVIDER',
    });

    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('sends multi-image reference input for OpenRouter and parses choices[0].message.images', async () => {
    let capturedBody: Record<string, unknown> | undefined;
    let capturedHeaders: Record<string, string> | undefined;

    const fetchFn = jest.fn(async (_url: string, init?: RequestInit) => {
      capturedHeaders = init?.headers as Record<string, string>;
      capturedBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
      return {
        ok: true,
        status: 200,
        json: async () => ({
          id: 'gen-edit-001',
          choices: [
            {
              message: {
                images: [
                  {
                    image_url: {
                      url: `data:image/png;base64,${SAMPLE_PNG.toString('base64')}`,
                    },
                  },
                ],
              },
            },
          ],
        }),
      } as unknown as Response;
    }) as unknown as typeof fetch;

    const provider = new CloudImageEditingProvider(makeConfig(), fetchFn);
    const result = await provider.editImage(baseInput);

    expect(capturedHeaders?.authorization).toBe('Bearer edit-secret-key-xyz');
    const messages = capturedBody?.messages as Array<{
      content: Array<{ type: string; image_url?: { url: string } }>;
    }>;
    // 1 text + 3 images (original, mask, intruder reference)
    expect(messages[0].content).toHaveLength(4);
    expect(messages[0].content[1].image_url?.url).toContain(
      'data:image/jpeg;base64,',
    );
    expect(messages[0].content[2].image_url?.url).toContain(
      'data:image/png;base64,',
    );
    expect(messages[0].content[3].image_url?.url).toContain(
      `data:image/jpeg;base64,${Buffer.from('intruder-ref-jpeg').toString('base64')}`,
    );

    expect(result.imageBytes.equals(SAMPLE_PNG)).toBe(true);
    expect(result.mimetype).toBe('image/png');
    expect(result.provider).toBe('openrouter');
    expect(result.model).toBe('google/gemini-2.5-flash-image-preview');
    expect(result.requestId).toBe('gen-edit-001');
  });

  it('parses inline base64 data URI inside OpenRouter message content string', async () => {
    const fetchFn = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        id: 'gen-edit-inline',
        choices: [
          {
            message: {
              content: `Here is the edited image: data:image/jpeg;base64,${SAMPLE_JPEG.toString('base64')}`,
            },
          },
        ],
      }),
    })) as unknown as typeof fetch;

    const provider = new CloudImageEditingProvider(makeConfig(), fetchFn);
    const result = await provider.editImage({
      ...baseInput,
      referenceImageBytes: undefined,
    });

    expect(result.imageBytes.equals(SAMPLE_JPEG)).toBe(true);
    expect(result.mimetype).toBe('image/jpeg');
    expect(result.requestId).toBe('gen-edit-inline');
  });

  it('supports Fal queue (submit -> IN_QUEUE -> IN_PROGRESS -> COMPLETED -> result) and downloads edited image', async () => {
    const queueSubmitUrl = 'https://queue.fal.run/fal-ai/flux-pro/v1/fill';
    const queueStatusUrl =
      'https://queue.fal.run/fal-ai/flux-pro/v1/fill/requests/fal-req-77/status';
    const queueResponseUrl =
      'https://queue.fal.run/fal-ai/flux-pro/v1/fill/requests/fal-req-77';
    const queueCancelUrl =
      'https://queue.fal.run/fal-ai/flux-pro/v1/fill/requests/fal-req-77/cancel';

    let capturedHeaders: Record<string, string> | undefined;
    let capturedSubmitBody: Record<string, unknown> | undefined;
    let pollStep = 0;

    const fetchFn = jest.fn(async (url: string, init?: RequestInit) => {
      if (url === queueSubmitUrl) {
        capturedHeaders = init?.headers as Record<string, string>;
        capturedSubmitBody = JSON.parse(
          String(init?.body),
        ) as Record<string, unknown>;
        return {
          ok: true,
          status: 200,
          json: async () => ({
            status: 'IN_QUEUE',
            request_id: 'fal-req-77',
            status_url: queueStatusUrl,
            response_url: queueResponseUrl,
            cancel_url: queueCancelUrl,
          }),
        } as unknown as Response;
      }
      if (url === queueStatusUrl) {
        pollStep += 1;
        const status =
          pollStep === 1
            ? 'IN_QUEUE'
            : pollStep === 2
              ? 'IN_PROGRESS'
              : 'COMPLETED';
        return {
          ok: true,
          status: status === 'COMPLETED' ? 200 : 202,
          json: async () => ({ status, request_id: 'fal-req-77' }),
        } as unknown as Response;
      }
      if (url === queueResponseUrl) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            images: [
              {
                url: 'https://cdn.fal.media/edited/result.png',
                content_type: 'image/png',
              },
            ],
          }),
        } as unknown as Response;
      }
      if (url === 'https://cdn.fal.media/edited/result.png') {
        return {
          ok: true,
          status: 200,
          headers: new Headers({ 'content-type': 'image/png' }),
          arrayBuffer: async () =>
            SAMPLE_PNG.buffer.slice(
              SAMPLE_PNG.byteOffset,
              SAMPLE_PNG.byteOffset + SAMPLE_PNG.byteLength,
            ),
        } as unknown as Response;
      }
      throw new Error(`Unexpected URL: ${url}`);
    }) as unknown as typeof fetch;

    const provider = new CloudImageEditingProvider(
      makeConfig({
        ENGINE_IMAGE_EDIT_PROVIDER: 'fal',
        ENGINE_IMAGE_EDIT_API_URL: 'https://fal.run/fal-ai/flux-pro/v1/fill',
        ENGINE_IMAGE_EDIT_MODEL: 'fal-ai/flux-pro/v1/fill',
      }),
      fetchFn,
      { pollIntervalMs: 0 },
    );

    const result = await provider.editImage(baseInput);
    expect(capturedHeaders?.authorization).toBe('Key edit-secret-key-xyz');
    // Mask/inpaint fill model keeps image_url + mask_url body unchanged
    expect(capturedSubmitBody).toMatchObject({
      model: 'fal-ai/flux-pro/v1/fill',
      prompt: baseInput.instruction,
      edited_region: baseInput.editedRegion,
      image_url: expect.stringMatching(/^data:image\/jpeg;base64,/),
      mask_url: expect.stringMatching(/^data:image\/png;base64,/),
      reference_image_url: expect.stringMatching(/^data:image\/jpeg;base64,/),
      image_urls: [
        expect.stringMatching(/^data:image\/jpeg;base64,/),
        expect.stringMatching(/^data:image\/jpeg;base64,/),
      ],
    });
    expect(result.imageBytes.equals(SAMPLE_PNG)).toBe(true);
    expect(result.mimetype).toBe('image/png');
    expect(result.provider).toBe('fal');
    expect(result.requestId).toBe('fal-req-77');
    // submit + 3 status polls + result + CDN image download
    expect(fetchFn).toHaveBeenCalledTimes(6);
  });

  it('builds nano-banana /edit body with image_urls, no mask/model/edited_region, and explicit prompt prefix', async () => {
    const submitUrl = 'https://queue.fal.run/fal-ai/nano-banana/edit';
    const statusUrl =
      'https://queue.fal.run/fal-ai/nano-banana/edit/requests/nb-req-1/status';
    const responseUrl =
      'https://queue.fal.run/fal-ai/nano-banana/edit/requests/nb-req-1';

    const capturedBodies: Array<Record<string, unknown>> = [];
    const fetchFn = jest.fn(async (url: string, init?: RequestInit) => {
      if (url === submitUrl) {
        capturedBodies.push(
          JSON.parse(String(init?.body)) as Record<string, unknown>,
        );
        return {
          ok: true,
          status: 200,
          json: async () => ({
            status: 'IN_QUEUE',
            request_id: 'nb-req-1',
            status_url: statusUrl,
            response_url: responseUrl,
          }),
        } as unknown as Response;
      }
      if (url === statusUrl) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ status: 'COMPLETED', request_id: 'nb-req-1' }),
        } as unknown as Response;
      }
      if (url === responseUrl) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            images: [
              {
                url: `data:image/png;base64,${SAMPLE_PNG.toString('base64')}`,
                content_type: 'image/png',
              },
            ],
            description: 'Replaced front grille',
          }),
        } as unknown as Response;
      }
      throw new Error(`Unexpected URL: ${url}`);
    }) as unknown as typeof fetch;

    const provider = new CloudImageEditingProvider(
      makeConfig({
        ENGINE_IMAGE_EDIT_PROVIDER: 'fal',
        ENGINE_IMAGE_EDIT_API_URL: 'https://fal.run/fal-ai/nano-banana/edit',
        ENGINE_IMAGE_EDIT_MODEL: 'fal-ai/nano-banana/edit',
      }),
      fetchFn,
      { pollIntervalMs: 0 },
    );

    // 1. With reference image
    const withRef = await provider.editImage(baseInput);
    expect(withRef.imageBytes.equals(SAMPLE_PNG)).toBe(true);
    expect(withRef.model).toBe('fal-ai/nano-banana/edit');

    const bodyWithRef = capturedBodies[0];
    expect(bodyWithRef).toEqual({
      prompt: expect.any(String),
      image_urls: [
        `data:image/jpeg;base64,${SAMPLE_JPEG.toString('base64')}`,
        `data:image/jpeg;base64,${Buffer.from('intruder-ref-jpeg').toString('base64')}`,
      ],
      num_images: 1,
      output_format: 'png',
      aspect_ratio: 'auto',
      limit_generations: true,
    });
    expect(bodyWithRef).not.toHaveProperty('model');
    expect(bodyWithRef).not.toHaveProperty('mask_url');
    expect(bodyWithRef).not.toHaveProperty('edited_region');
    expect(bodyWithRef).not.toHaveProperty('image_url');
    const promptWithRef = String(bodyWithRef.prompt);
    expect(promptWithRef).toContain('front grille');
    expect(promptWithRef).toContain('image 1');
    expect(promptWithRef).toContain('Image 2');
    expect(promptWithRef).toContain('donor part');
    expect(promptWithRef).toContain("Never add the donor car's logo");
    expect(promptWithRef).toContain('same on/off state');
    expect(promptWithRef).toContain('every visible instance');
    expect(promptWithRef.endsWith(baseInput.instruction)).toBe(true);

    // 2. Without reference image -> single-element image_urls and no image 2 clause
    await provider.editImage({
      ...baseInput,
      referenceImageBytes: undefined,
      referenceMimetype: undefined,
    });
    const bodyWithoutRef = capturedBodies[1];
    expect(bodyWithoutRef.image_urls).toEqual([
      `data:image/jpeg;base64,${SAMPLE_JPEG.toString('base64')}`,
    ]);
    expect(String(bodyWithoutRef.prompt)).not.toContain('Image 2');
    expect(String(bodyWithoutRef.prompt).endsWith(baseInput.instruction)).toBe(
      true,
    );
  });

  it('throws IMAGE_EDIT_FAILED with sanitized error and logs request_id when fal queue COMPLETED carries error', async () => {
    const warnSpy = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    try {
      const queueSubmitUrl = 'https://queue.fal.run/fal-ai/flux-pro/v1/fill';
      const queueStatusUrl =
        'https://queue.fal.run/fal-ai/flux-pro/v1/fill/requests/fal-err-88/status';
      const queueResponseUrl =
        'https://queue.fal.run/fal-ai/flux-pro/v1/fill/requests/fal-err-88';
      const queueCancelUrl =
        'https://queue.fal.run/fal-ai/flux-pro/v1/fill/requests/fal-err-88/cancel';

      const fetchFn = jest.fn(async (url: string) => {
        if (url === queueSubmitUrl) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              status: 'IN_QUEUE',
              request_id: 'fal-err-88',
              status_url: queueStatusUrl,
              response_url: queueResponseUrl,
              cancel_url: queueCancelUrl,
            }),
          } as unknown as Response;
        }
        if (url === queueStatusUrl) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              status: 'COMPLETED',
              request_id: 'fal-err-88',
              error_type: 'content_policy_violation',
              error: 'Rejected input containing edit-secret-key-xyz',
            }),
          } as unknown as Response;
        }
        throw new Error(`Unexpected URL: ${url}`);
      }) as unknown as typeof fetch;

      const provider = new CloudImageEditingProvider(
        makeConfig({
          ENGINE_IMAGE_EDIT_PROVIDER: 'fal',
          ENGINE_IMAGE_EDIT_API_URL: 'https://fal.run/fal-ai/flux-pro/v1/fill',
          ENGINE_IMAGE_EDIT_MODEL: 'fal-ai/flux-pro/v1/fill',
        }),
        fetchFn,
        { pollIntervalMs: 0 },
      );

      let thrown: MediaProviderError | undefined;
      try {
        await provider.editImage(baseInput);
      } catch (err) {
        thrown = err as MediaProviderError;
      }

      expect(thrown).toBeInstanceOf(MediaProviderError);
      expect(thrown?.code).toBe('IMAGE_EDIT_FAILED');
      expect(thrown?.message).toContain('fal-err-88');
      expect(thrown?.message).toContain('content_policy_violation:');
      expect(thrown?.message).not.toContain('edit-secret-key-xyz');
      expect(warnSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          event: 'engine_image_edit_failed',
          provider: 'fal',
          model: 'fal-ai/flux-pro/v1/fill',
          request_id: 'fal-err-88',
          error_type: 'content_policy_violation',
        }),
      );
    } finally {
      warnSpy.mockRestore();
    }
  });

  it('cancels via PUT cancel_url and throws IMAGE_EDIT_TIMEOUT with request_id and last status on fal queue timeout', async () => {
    const warnSpy = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    try {
      const queueSubmitUrl = 'https://queue.fal.run/fal-ai/flux-pro/v1/fill';
      const queueStatusUrl =
        'https://queue.fal.run/fal-ai/flux-pro/v1/fill/requests/fal-to-55/status';
      const queueResponseUrl =
        'https://queue.fal.run/fal-ai/flux-pro/v1/fill/requests/fal-to-55';
      const queueCancelUrl =
        'https://queue.fal.run/fal-ai/flux-pro/v1/fill/requests/fal-to-55/cancel';

      let cancelCalled = false;
      const fetchFn = jest.fn(async (url: string, init?: RequestInit) => {
        if (url === queueSubmitUrl) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              status: 'IN_QUEUE',
              request_id: 'fal-to-55',
              status_url: queueStatusUrl,
              response_url: queueResponseUrl,
              cancel_url: queueCancelUrl,
            }),
          } as unknown as Response;
        }
        if (url === queueStatusUrl) {
          return {
            ok: true,
            status: 202,
            json: async () => ({
              status: 'IN_PROGRESS',
              request_id: 'fal-to-55',
            }),
          } as unknown as Response;
        }
        if (url === queueCancelUrl && init?.method === 'PUT') {
          cancelCalled = true;
          return { ok: true, status: 200 } as unknown as Response;
        }
        throw new Error(`Unexpected URL: ${url}`);
      }) as unknown as typeof fetch;

      const provider = new CloudImageEditingProvider(
        makeConfig({
          ENGINE_IMAGE_EDIT_PROVIDER: 'fal',
          ENGINE_IMAGE_EDIT_API_URL: 'https://fal.run/fal-ai/flux-pro/v1/fill',
          ENGINE_IMAGE_EDIT_MODEL: 'fal-ai/flux-pro/v1/fill',
          ENGINE_IMAGE_EDIT_TIMEOUT_MS: '30',
        }),
        fetchFn,
        { pollIntervalMs: 5 },
      );

      let thrown: MediaProviderError | undefined;
      try {
        await provider.editImage(baseInput);
      } catch (err) {
        thrown = err as MediaProviderError;
      }

      expect(cancelCalled).toBe(true);
      expect(thrown).toBeInstanceOf(MediaProviderError);
      expect(thrown?.code).toBe('IMAGE_EDIT_TIMEOUT');
      expect(thrown?.message).toContain('fal-to-55');
      expect(thrown?.message).toMatch(/IN_QUEUE|IN_PROGRESS/);
      expect(warnSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          event: 'engine_image_edit_request_failed',
          isAbort: true,
          request_id: 'fal-to-55',
        }),
      );
    } finally {
      warnSpy.mockRestore();
    }
  });

  it('supports direct { imageBase64, mimetype } response for custom provider', async () => {
    const fetchFn = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        requestId: 'custom-99',
        imageBase64: SAMPLE_JPEG.toString('base64'),
        mimetype: 'image/jpeg',
      }),
    })) as unknown as typeof fetch;

    const provider = new CloudImageEditingProvider(
      makeConfig({
        ENGINE_IMAGE_EDIT_PROVIDER: 'custom',
        ENGINE_IMAGE_EDIT_API_URL: 'https://edit.internal.example/v1/inpaint',
        ENGINE_IMAGE_EDIT_MODEL: 'inpaint-v2',
      }),
      fetchFn,
    );

    const result = await provider.editImage(baseInput);
    expect(result.imageBytes.equals(SAMPLE_JPEG)).toBe(true);
    expect(result.mimetype).toBe('image/jpeg');
    expect(result.provider).toBe('custom');
    expect(result.model).toBe('inpaint-v2');
    expect(result.requestId).toBe('custom-99');
  });

  it('throws MediaProviderError on empty response or HTTP error without leaking API key', async () => {
    const emptyProvider = new CloudImageEditingProvider(
      makeConfig(),
      jest.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({ choices: [{ message: { content: 'No image' } }] }),
      })) as unknown as typeof fetch,
    );
    await expect(emptyProvider.editImage(baseInput)).rejects.toMatchObject({
      code: 'IMAGE_EDIT_EMPTY_RESPONSE',
    });

    const errProvider = new CloudImageEditingProvider(
      makeConfig(),
      jest.fn(async () => ({
        ok: false,
        status: 502,
        text: async () => 'Bad Gateway',
      })) as unknown as typeof fetch,
    );
    try {
      await errProvider.editImage(baseInput);
      fail('Expected editImage to throw');
    } catch (error) {
      expect(error).toBeInstanceOf(MediaProviderError);
      expect((error as MediaProviderError).code).toBe('IMAGE_EDIT_HTTP_ERROR');
      expect((error as Error).message).not.toContain('edit-secret-key-xyz');
    }
  });

  it('logs sanitized engine_image_edit_http_error (no data URIs or keys, <=300 chars) on non-OK response', async () => {
    const warnSpy = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    try {
      const noisyBody =
        '{"error":"invalid image data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwC",' +
        '"auth":"Key edit-secret-key-xyz","token":"sk-or-v1-abcdefghijklm",' +
        `"detail":"${'x'.repeat(400)}"}`;
      const errProvider = new CloudImageEditingProvider(
        makeConfig({
          ENGINE_IMAGE_EDIT_PROVIDER: 'fal',
          ENGINE_IMAGE_EDIT_MODEL: 'fal-ai/flux-pro/v1/fill',
        }),
        jest.fn(async () => ({
          ok: false,
          status: 422,
          text: async () => noisyBody,
        })) as unknown as typeof fetch,
      );

      let thrown: MediaProviderError | undefined;
      try {
        await errProvider.editImage(baseInput);
      } catch (err) {
        thrown = err as MediaProviderError;
      }

      expect(thrown).toBeInstanceOf(MediaProviderError);
      expect(thrown?.code).toBe('IMAGE_EDIT_HTTP_ERROR');
      expect(thrown?.message).not.toContain('data:image/png');
      expect(thrown?.message).not.toContain('iVBORw0KGgo');
      expect(thrown?.message).not.toContain('edit-secret-key-xyz');
      expect(thrown?.message).not.toContain('sk-or-v1-abcdefghijklm');

      expect(warnSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          event: 'engine_image_edit_http_error',
          provider: 'fal',
          model: 'fal-ai/flux-pro/v1/fill',
          status: 422,
        }),
      );
      const logged = warnSpy.mock.calls.find(
        ([arg]) =>
          typeof arg === 'object' &&
          arg !== null &&
          (arg as { event?: string }).event === 'engine_image_edit_http_error',
      )?.[0] as { body: string };
      expect(logged.body.length).toBeLessThanOrEqual(300);
      expect(logged.body).not.toContain('data:image/png');
      expect(logged.body).not.toContain('iVBORw0KGgo');
      expect(logged.body).toContain('[base64]');
      expect(logged.body).not.toContain('edit-secret-key-xyz');
      expect(logged.body).not.toContain('sk-or-v1-abcdefghijklm');
    } finally {
      warnSpy.mockRestore();
    }
  });
});

describe('nearestFalAspectRatio', () => {
  it('maps a photo to the closest ratio fal accepts', () => {
    expect(nearestFalAspectRatio(1600, 867)).toBe('16:9');
    expect(nearestFalAspectRatio(1600, 1200)).toBe('4:3');
    expect(nearestFalAspectRatio(1500, 1000)).toBe('3:2');
    expect(nearestFalAspectRatio(1000, 1000)).toBe('1:1');
    expect(nearestFalAspectRatio(900, 1600)).toBe('9:16');
    expect(nearestFalAspectRatio(3000, 1000)).toBe('21:9');
  });

  it('falls back to auto when the size is unknown', () => {
    expect(nearestFalAspectRatio(0, 600)).toBe('auto');
    expect(nearestFalAspectRatio(Number.NaN, 600)).toBe('auto');
  });

  it('sends the photo ratio to the fal instruction model', async () => {
    const wide = await sharp({
      create: { width: 160, height: 87, channels: 3, background: '#888' },
    })
      .jpeg()
      .toBuffer();
    const bodies: Array<Record<string, unknown>> = [];
    const fetchFn = jest.fn(async (url: string, init?: RequestInit) => {
      if (init?.body) bodies.push(JSON.parse(String(init.body)));
      if (url.startsWith('data:')) {
        return new Response(SAMPLE_PNG, {
          headers: { 'content-type': 'image/png' },
        });
      }
      return new Response(
        JSON.stringify({
          images: [
            {
              url: `data:image/png;base64,${SAMPLE_PNG.toString('base64')}`,
            },
          ],
        }),
        { headers: { 'content-type': 'application/json' } },
      );
    }) as unknown as typeof fetch;
    const provider = new CloudImageEditingProvider(
      makeConfig({
        ENGINE_IMAGE_EDIT_PROVIDER: 'fal',
        ENGINE_IMAGE_EDIT_API_URL: 'https://fal.run/fal-ai/nano-banana/edit',
        ENGINE_IMAGE_EDIT_MODEL: 'fal-ai/nano-banana/edit',
      }),
      fetchFn,
      { pollIntervalMs: 0 },
    );

    // The fake fal queue never completes; only the submitted body matters.
    await provider
      .editImage({ ...baseInput, originalImageBytes: wide })
      .catch(() => undefined);

    expect(bodies[0]?.aspect_ratio).toBe('16:9');
  });
});
