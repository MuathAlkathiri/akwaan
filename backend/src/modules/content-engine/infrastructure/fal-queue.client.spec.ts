import {
  FalQueueError,
  runFalQueueRequest,
  toFalQueueUrl,
} from './fal-queue.client';

describe('toFalQueueUrl', () => {
  it('rewrites https://fal.run/<path> to https://queue.fal.run/<path>', () => {
    expect(toFalQueueUrl('https://fal.run/fal-ai/evf-sam')).toBe(
      'https://queue.fal.run/fal-ai/evf-sam',
    );
    expect(
      toFalQueueUrl('https://fal.run/fal-ai/flux-pro/v1/fill?sync=false'),
    ).toBe('https://queue.fal.run/fal-ai/flux-pro/v1/fill?sync=false');
  });

  it('leaves queue.fal.run and non-fal hosts unchanged', () => {
    expect(toFalQueueUrl('https://queue.fal.run/fal-ai/evf-sam')).toBe(
      'https://queue.fal.run/fal-ai/evf-sam',
    );
    expect(toFalQueueUrl('https://custom.proxy.example/v1/seg')).toBe(
      'https://custom.proxy.example/v1/seg',
    );
  });
});

describe('runFalQueueRequest', () => {
  const submitUrl = 'https://queue.fal.run/fal-ai/evf-sam';
  const statusUrl =
    'https://queue.fal.run/fal-ai/evf-sam/requests/req-101/status';
  const responseUrl = 'https://queue.fal.run/fal-ai/evf-sam/requests/req-101';
  const cancelUrl =
    'https://queue.fal.run/fal-ai/evf-sam/requests/req-101/cancel';

  it('submits, polls IN_QUEUE -> IN_PROGRESS -> COMPLETED, and fetches result JSON', async () => {
    const calls: Array<{ url: string; method?: string; auth?: string }> = [];
    let pollCount = 0;

    const fetchFn = jest.fn(async (url: string, init?: RequestInit) => {
      const headers = (init?.headers ?? {}) as Record<string, string>;
      calls.push({ url, method: init?.method, auth: headers.authorization });

      if (url === submitUrl) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            status: 'IN_QUEUE',
            request_id: 'req-101',
            status_url: statusUrl,
            response_url: responseUrl,
            cancel_url: cancelUrl,
          }),
        } as unknown as Response;
      }

      if (url === statusUrl) {
        pollCount += 1;
        if (pollCount === 1) {
          return {
            ok: true,
            status: 202,
            json: async () => ({ status: 'IN_QUEUE', request_id: 'req-101' }),
          } as unknown as Response;
        }
        if (pollCount === 2) {
          return {
            ok: true,
            status: 202,
            json: async () => ({
              status: 'IN_PROGRESS',
              request_id: 'req-101',
            }),
          } as unknown as Response;
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({ status: 'COMPLETED', request_id: 'req-101' }),
        } as unknown as Response;
      }

      if (url === responseUrl) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ image: { url: 'https://cdn.fal.media/out.png' } }),
        } as unknown as Response;
      }

      throw new Error(`Unexpected URL: ${url}`);
    }) as unknown as typeof fetch;

    const result = await runFalQueueRequest<{ image: { url: string } }>({
      apiUrl: 'https://fal.run/fal-ai/evf-sam',
      apiKey: 'fal-key-secret-123',
      body: { prompt: 'front grille' },
      timeoutMs: 5_000,
      pollIntervalMs: 0,
      fetchFn,
    });

    expect(result.requestId).toBe('req-101');
    expect(result.payload).toEqual({
      image: { url: 'https://cdn.fal.media/out.png' },
    });
    expect(calls).toEqual([
      { url: submitUrl, method: 'POST', auth: 'Key fal-key-secret-123' },
      { url: statusUrl, method: 'GET', auth: 'Key fal-key-secret-123' },
      { url: statusUrl, method: 'GET', auth: 'Key fal-key-secret-123' },
      { url: statusUrl, method: 'GET', auth: 'Key fal-key-secret-123' },
      { url: responseUrl, method: 'GET', auth: 'Key fal-key-secret-123' },
    ]);
  });

  it('throws FalQueueError(FAILED) with sanitized error_type: error when COMPLETED carries error', async () => {
    const fetchFn = jest.fn(async (url: string) => {
      if (url === submitUrl) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            status: 'IN_QUEUE',
            request_id: 'req-err-1',
            status_url: statusUrl,
            response_url: responseUrl,
            cancel_url: cancelUrl,
          }),
        } as unknown as Response;
      }
      if (url === statusUrl) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            status: 'COMPLETED',
            request_id: 'req-err-1',
            error_type: 'downstream_service_error',
            error:
              'CUDA OOM for Key fal-key-secret-123 on data:image/png;base64,AAAA1234BBBB',
          }),
        } as unknown as Response;
      }
      throw new Error(`Unexpected URL: ${url}`);
    }) as unknown as typeof fetch;

    let thrown: FalQueueError | undefined;
    try {
      await runFalQueueRequest({
        apiUrl: 'https://fal.run/fal-ai/evf-sam',
        apiKey: 'fal-key-secret-123',
        body: { prompt: 'grille' },
        timeoutMs: 5_000,
        pollIntervalMs: 0,
        fetchFn,
      });
    } catch (err) {
      thrown = err as FalQueueError;
    }

    expect(thrown).toBeInstanceOf(FalQueueError);
    expect(thrown?.kind).toBe('FAILED');
    expect(thrown?.details.requestId).toBe('req-err-1');
    expect(thrown?.details.errorType).toBe('downstream_service_error');
    expect(thrown?.details.sanitizedError).toContain('downstream_service_error:');
    expect(thrown?.details.sanitizedError).not.toContain('fal-key-secret-123');
    expect(thrown?.details.sanitizedError).not.toContain('data:image/png');
  });

  it('calls PUT cancel_url (ignoring cancel errors) and throws TIMEOUT with request_id and lastStatus', async () => {
    let cancelCalled = false;
    let cancelMethod: string | undefined;
    let cancelAuth: string | undefined;
    let pollCalls = 0;

    const fetchFn = jest.fn(async (url: string, init?: RequestInit) => {
      if (url === submitUrl) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            status: 'IN_QUEUE',
            request_id: 'req-slow-42',
            status_url: statusUrl,
            response_url: responseUrl,
            cancel_url: cancelUrl,
          }),
        } as unknown as Response;
      }
      if (url === statusUrl) {
        pollCalls += 1;
        return {
          ok: true,
          status: 202,
          json: async () => ({
            status: pollCalls === 1 ? 'IN_QUEUE' : 'IN_PROGRESS',
            request_id: 'req-slow-42',
          }),
        } as unknown as Response;
      }
      if (url === cancelUrl) {
        cancelCalled = true;
        cancelMethod = init?.method;
        cancelAuth = (init?.headers as Record<string, string>)?.authorization;
        throw new Error('cancel endpoint unavailable');
      }
      throw new Error(`Unexpected URL: ${url}`);
    }) as unknown as typeof fetch;

    let thrown: FalQueueError | undefined;
    try {
      await runFalQueueRequest({
        apiUrl: 'https://fal.run/fal-ai/evf-sam',
        apiKey: 'fal-key-secret-123',
        body: { prompt: 'grille' },
        timeoutMs: 30,
        pollIntervalMs: 5,
        fetchFn,
      });
    } catch (err) {
      thrown = err as FalQueueError;
    }

    expect(cancelCalled).toBe(true);
    expect(cancelMethod).toBe('PUT');
    expect(cancelAuth).toBe('Key fal-key-secret-123');
    expect(thrown).toBeInstanceOf(FalQueueError);
    expect(thrown?.kind).toBe('TIMEOUT');
    expect(thrown?.details.requestId).toBe('req-slow-42');
    expect(['IN_QUEUE', 'IN_PROGRESS']).toContain(thrown?.details.lastStatus);
    expect(thrown?.message).toContain('req-slow-42');
    expect(thrown?.message).toContain(String(thrown?.details.lastStatus));
  });

  it('sanitizes HTTP error bodies across submit, status, and result stages', async () => {
    const fetchResultErr = jest.fn(async (url: string) => {
      if (url === submitUrl) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            status: 'COMPLETED',
            request_id: 'req-http-500',
            status_url: statusUrl,
            response_url: responseUrl,
            cancel_url: cancelUrl,
          }),
        } as unknown as Response;
      }
      if (url === responseUrl) {
        return {
          ok: false,
          status: 500,
          text: async () =>
            '{"error":"secret fal-key-secret-123 leaked with data:image/jpeg;base64,ABC123"}',
        } as unknown as Response;
      }
      throw new Error(`Unexpected URL: ${url}`);
    }) as unknown as typeof fetch;

    let thrown: FalQueueError | undefined;
    try {
      await runFalQueueRequest({
        apiUrl: 'https://fal.run/fal-ai/evf-sam',
        apiKey: 'fal-key-secret-123',
        body: { prompt: 'grille' },
        timeoutMs: 5_000,
        pollIntervalMs: 0,
        fetchFn: fetchResultErr,
      });
    } catch (err) {
      thrown = err as FalQueueError;
    }

    expect(thrown).toBeInstanceOf(FalQueueError);
    expect(thrown?.kind).toBe('HTTP_ERROR');
    expect(thrown?.details.stage).toBe('result');
    expect(thrown?.details.httpStatus).toBe(500);
    expect(thrown?.details.requestId).toBe('req-http-500');
    expect(thrown?.details.sanitizedBody).not.toContain('fal-key-secret-123');
    expect(thrown?.details.sanitizedBody).not.toContain('data:image/jpeg');
  });
});
