import { sanitizeProviderErrorText } from '../domain/media-acquisition.ports';

export const DEFAULT_FAL_QUEUE_POLL_INTERVAL_MS = 1_500;
const CANCEL_TIMEOUT_MS = 5_000;

export type FalQueueStage = 'submit' | 'status' | 'result';

export type FalQueueErrorKind =
  | 'TIMEOUT'
  | 'NETWORK_ERROR'
  | 'HTTP_ERROR'
  | 'INVALID_RESPONSE'
  | 'FAILED';

export interface FalQueueErrorDetails {
  stage: FalQueueStage;
  requestId?: string;
  lastStatus?: string;
  httpStatus?: number;
  sanitizedBody?: string;
  errorType?: string;
  sanitizedError?: string;
  cause?: unknown;
}

export class FalQueueError extends Error {
  constructor(
    readonly kind: FalQueueErrorKind,
    message: string,
    readonly details: FalQueueErrorDetails,
  ) {
    super(message);
    this.name = 'FalQueueError';
  }
}

export interface FalQueueRequestOptions {
  apiUrl: string;
  apiKey: string;
  body: unknown;
  timeoutMs: number;
  pollIntervalMs?: number;
  fetchFn?: typeof fetch;
  nowFn?: () => number;
}

interface FalQueueSubmitResponse {
  status?: string;
  request_id?: string;
  status_url?: string;
  response_url?: string;
  cancel_url?: string;
  error?: unknown;
  error_type?: unknown;
}

interface FalQueueStatusResponse {
  status?: string;
  request_id?: string;
  response_url?: string;
  error?: unknown;
  error_type?: unknown;
}

/**
 * Derives the fal queue endpoint URL from a configured API URL:
 * `https://fal.run/<path>` -> `https://queue.fal.run/<path>`.
 * Already-queued `queue.fal.run` URLs (and any other hosts) are returned as is.
 */
export function toFalQueueUrl(apiUrl: string): string {
  const trimmed = apiUrl.trim();
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (host === 'fal.run') {
      parsed.hostname = 'queue.fal.run';
      return parsed.toString();
    }
    return trimmed;
  } catch {
    return trimmed;
  }
}

function createAbortError(): Error {
  const err = new Error('The operation was aborted');
  err.name = 'AbortError';
  return err;
}

function isAbortError(error: unknown, signal?: AbortSignal): boolean {
  if (signal?.aborted) return true;
  if (!(error instanceof Error)) return false;
  return (
    error.name === 'AbortError' ||
    error.message.toLowerCase().includes('abort')
  );
}

function sleepWithAbort(ms: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) {
    return Promise.reject(createAbortError());
  }
  const delay = Math.max(0, ms);
  return new Promise<void>((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(createAbortError());
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, delay);
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

function hasQueueError(payload: { error?: unknown }): boolean {
  if (payload.error === undefined || payload.error === null) return false;
  if (typeof payload.error === 'string') return payload.error.trim().length > 0;
  if (typeof payload.error === 'boolean') return payload.error;
  return true;
}

function formatQueueError(
  payload: { status?: string; error?: unknown; error_type?: unknown },
  apiKey: string,
): { errorType?: string; sanitizedError: string } {
  const rawType =
    typeof payload.error_type === 'string' && payload.error_type.trim()
      ? payload.error_type.trim()
      : undefined;
  const rawError =
    typeof payload.error === 'string'
      ? payload.error.trim()
      : payload.error !== undefined && payload.error !== null
        ? JSON.stringify(payload.error)
        : '';
  const combined =
    rawType && rawError
      ? `${rawType}: ${rawError}`
      : rawError ||
        rawType ||
        `Request ended with status ${payload.status ?? 'unknown'}`;
  const sanitizedError = sanitizeProviderErrorText(combined, {
    maxLen: 300,
    secrets: [apiKey],
  });
  const sanitizedType = rawType
    ? sanitizeProviderErrorText(rawType, { maxLen: 100, secrets: [apiKey] })
    : undefined;
  return { errorType: sanitizedType, sanitizedError };
}

async function cancelFalQueueRequest(
  fetchFn: typeof fetch,
  cancelUrl: string | undefined,
  apiKey: string,
): Promise<void> {
  if (!cancelUrl) return;
  const cancelController = new AbortController();
  const cancelTimer = setTimeout(
    () => cancelController.abort(),
    CANCEL_TIMEOUT_MS,
  );
  try {
    await fetchFn(cancelUrl, {
      method: 'PUT',
      headers: {
        authorization: `Key ${apiKey}`,
      },
      signal: cancelController.signal,
    });
  } catch {
    // Best-effort cancellation on timeout: ignore errors.
  } finally {
    clearTimeout(cancelTimer);
  }
}

function headerRequestId(response: Response): string | undefined {
  const value =
    response.headers?.get?.('x-fal-request-id') ??
    response.headers?.get?.('x-request-id');
  return value && value.trim().length > 0 ? value.trim() : undefined;
}

/**
 * Submits a request to the fal queue API, polls `status_url` until
 * `COMPLETED`, and fetches the model payload from `response_url` within an
 * overall timeout budget. Cancels via `PUT cancel_url` (best effort) on timeout.
 */
export async function runFalQueueRequest<TPayload>(
  options: FalQueueRequestOptions,
): Promise<{ payload: TPayload; requestId?: string }> {
  const fetchFn = options.fetchFn ?? fetch;
  const nowFn = options.nowFn ?? Date.now;
  const pollIntervalMs =
    options.pollIntervalMs !== undefined &&
    Number.isFinite(options.pollIntervalMs) &&
    options.pollIntervalMs >= 0
      ? options.pollIntervalMs
      : DEFAULT_FAL_QUEUE_POLL_INTERVAL_MS;

  const queueUrl = toFalQueueUrl(options.apiUrl);
  const authHeader = `Key ${options.apiKey}`;
  const deadline = nowFn() + options.timeoutMs;
  const remainingMs = () => deadline - nowFn();

  const overallController = new AbortController();
  const overallTimer = setTimeout(
    () => overallController.abort(),
    options.timeoutMs,
  );

  let requestId: string | undefined;
  let lastStatus: string | undefined = 'SUBMITTING';
  let cancelUrl: string | undefined;

  const abortAndThrowTimeout = async (
    stage: FalQueueStage,
    cause?: unknown,
  ): Promise<never> => {
    await cancelFalQueueRequest(fetchFn, cancelUrl, options.apiKey);
    throw new FalQueueError(
      'TIMEOUT',
      `fal queue timed out after ${options.timeoutMs}ms (request_id=${requestId ?? 'none'}, last_status=${lastStatus ?? 'unknown'})`,
      {
        stage,
        requestId,
        lastStatus,
        cause,
      },
    );
  };

  try {
    // 1. Submit to queue
    let submitRes: Response;
    try {
      submitRes = await fetchFn(queueUrl, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: authHeader,
        },
        body: JSON.stringify(options.body),
        signal: overallController.signal,
      });
    } catch (error) {
      if (isAbortError(error, overallController.signal)) {
        return await abortAndThrowTimeout('submit', error);
      }
      const sanitizedReason = sanitizeProviderErrorText(
        error instanceof Error ? error.message : String(error),
        { maxLen: 300, secrets: [options.apiKey] },
      );
      throw new FalQueueError('NETWORK_ERROR', sanitizedReason, {
        stage: 'submit',
        requestId,
        lastStatus,
        cause: error,
      });
    }

    if (!submitRes.ok) {
      const body = await submitRes.text().catch(() => '');
      const sanitizedBody = sanitizeProviderErrorText(body, {
        maxLen: 300,
        secrets: [options.apiKey],
      });
      const errRequestId = headerRequestId(submitRes);
      throw new FalQueueError(
        'HTTP_ERROR',
        `fal queue submit responded ${submitRes.status}: ${sanitizedBody}`,
        {
          stage: 'submit',
          requestId: errRequestId,
          httpStatus: submitRes.status,
          sanitizedBody,
        },
      );
    }

    let submitPayload: FalQueueSubmitResponse;
    try {
      submitPayload = (await submitRes.json()) as FalQueueSubmitResponse;
    } catch (error) {
      throw new FalQueueError(
        'INVALID_RESPONSE',
        'fal queue submit returned invalid JSON',
        {
          stage: 'submit',
          requestId: headerRequestId(submitRes),
          cause: error,
        },
      );
    }

    requestId =
      submitPayload.request_id?.trim() || headerRequestId(submitRes) || undefined;
    lastStatus = submitPayload.status?.trim() || 'IN_QUEUE';
    const statusUrl = submitPayload.status_url?.trim() || undefined;
    let responseUrl = submitPayload.response_url?.trim() || undefined;
    cancelUrl = submitPayload.cancel_url?.trim() || undefined;

    if (lastStatus === 'COMPLETED' && hasQueueError(submitPayload)) {
      const { errorType, sanitizedError } = formatQueueError(
        submitPayload,
        options.apiKey,
      );
      throw new FalQueueError('FAILED', sanitizedError, {
        stage: 'submit',
        requestId,
        lastStatus,
        errorType,
        sanitizedError,
      });
    }

    if (lastStatus === 'FAILED' || lastStatus === 'CANCELLED') {
      const { errorType, sanitizedError } = formatQueueError(
        submitPayload,
        options.apiKey,
      );
      throw new FalQueueError('FAILED', sanitizedError, {
        stage: 'submit',
        requestId,
        lastStatus,
        errorType,
        sanitizedError,
      });
    }

    // 2. Poll status_url until COMPLETED
    while (lastStatus !== 'COMPLETED') {
      if (!statusUrl) {
        throw new FalQueueError(
          'INVALID_RESPONSE',
          'fal queue submit response missing status_url',
          {
            stage: 'submit',
            requestId,
            lastStatus,
          },
        );
      }

      if (overallController.signal.aborted || remainingMs() <= 0) {
        return await abortAndThrowTimeout('status');
      }

      try {
        await sleepWithAbort(
          Math.min(pollIntervalMs, Math.max(0, remainingMs())),
          overallController.signal,
        );
      } catch (error) {
        return await abortAndThrowTimeout('status', error);
      }

      if (overallController.signal.aborted || remainingMs() <= 0) {
        return await abortAndThrowTimeout('status');
      }

      let statusRes: Response;
      try {
        statusRes = await fetchFn(statusUrl, {
          method: 'GET',
          headers: {
            authorization: authHeader,
          },
          signal: overallController.signal,
        });
      } catch (error) {
        if (isAbortError(error, overallController.signal)) {
          return await abortAndThrowTimeout('status', error);
        }
        const sanitizedReason = sanitizeProviderErrorText(
          error instanceof Error ? error.message : String(error),
          { maxLen: 300, secrets: [options.apiKey] },
        );
        throw new FalQueueError('NETWORK_ERROR', sanitizedReason, {
          stage: 'status',
          requestId,
          lastStatus,
          cause: error,
        });
      }

      if (!statusRes.ok) {
        const body = await statusRes.text().catch(() => '');
        const sanitizedBody = sanitizeProviderErrorText(body, {
          maxLen: 300,
          secrets: [options.apiKey],
        });
        throw new FalQueueError(
          'HTTP_ERROR',
          `fal queue status responded ${statusRes.status}: ${sanitizedBody}`,
          {
            stage: 'status',
            requestId,
            lastStatus,
            httpStatus: statusRes.status,
            sanitizedBody,
          },
        );
      }

      let statusPayload: FalQueueStatusResponse;
      try {
        statusPayload = (await statusRes.json()) as FalQueueStatusResponse;
      } catch (error) {
        throw new FalQueueError(
          'INVALID_RESPONSE',
          'fal queue status returned invalid JSON',
          {
            stage: 'status',
            requestId,
            lastStatus,
            cause: error,
          },
        );
      }

      if (statusPayload.request_id?.trim()) {
        requestId = statusPayload.request_id.trim();
      }
      if (statusPayload.response_url?.trim()) {
        responseUrl = statusPayload.response_url.trim();
      }
      if (statusPayload.status?.trim()) {
        lastStatus = statusPayload.status.trim();
      }

      if (lastStatus === 'COMPLETED') {
        if (hasQueueError(statusPayload)) {
          const { errorType, sanitizedError } = formatQueueError(
            statusPayload,
            options.apiKey,
          );
          throw new FalQueueError('FAILED', sanitizedError, {
            stage: 'status',
            requestId,
            lastStatus,
            errorType,
            sanitizedError,
          });
        }
        break;
      }

      if (lastStatus === 'FAILED' || lastStatus === 'CANCELLED') {
        const { errorType, sanitizedError } = formatQueueError(
          statusPayload,
          options.apiKey,
        );
        throw new FalQueueError('FAILED', sanitizedError, {
          stage: 'status',
          requestId,
          lastStatus,
          errorType,
          sanitizedError,
        });
      }
    }

    // 3. Fetch final model result from response_url
    if (!responseUrl) {
      throw new FalQueueError(
        'INVALID_RESPONSE',
        'fal queue response missing response_url',
        {
          stage: 'result',
          requestId,
          lastStatus,
        },
      );
    }

    if (overallController.signal.aborted || remainingMs() <= 0) {
      return await abortAndThrowTimeout('result');
    }

    let resultRes: Response;
    try {
      resultRes = await fetchFn(responseUrl, {
        method: 'GET',
        headers: {
          authorization: authHeader,
        },
        signal: overallController.signal,
      });
    } catch (error) {
      if (isAbortError(error, overallController.signal)) {
        return await abortAndThrowTimeout('result', error);
      }
      const sanitizedReason = sanitizeProviderErrorText(
        error instanceof Error ? error.message : String(error),
        { maxLen: 300, secrets: [options.apiKey] },
      );
      throw new FalQueueError('NETWORK_ERROR', sanitizedReason, {
        stage: 'result',
        requestId,
        lastStatus,
        cause: error,
      });
    }

    if (!resultRes.ok) {
      const body = await resultRes.text().catch(() => '');
      const sanitizedBody = sanitizeProviderErrorText(body, {
        maxLen: 300,
        secrets: [options.apiKey],
      });
      throw new FalQueueError(
        'HTTP_ERROR',
        `fal queue result responded ${resultRes.status}: ${sanitizedBody}`,
        {
          stage: 'result',
          requestId,
          lastStatus,
          httpStatus: resultRes.status,
          sanitizedBody,
        },
      );
    }

    let payload: TPayload;
    try {
      payload = (await resultRes.json()) as TPayload;
    } catch (error) {
      throw new FalQueueError(
        'INVALID_RESPONSE',
        'fal queue result returned invalid JSON',
        {
          stage: 'result',
          requestId,
          lastStatus,
          cause: error,
        },
      );
    }

    return { payload, requestId };
  } finally {
    clearTimeout(overallTimer);
  }
}
