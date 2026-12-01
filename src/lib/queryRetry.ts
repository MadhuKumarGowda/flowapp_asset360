import { QueryClient } from '@tanstack/react-query';

const MAX_RETRIES = 3;
const BASE_DELAY_MS = 1000;
const MAX_DELAY_MS = 30_000;

function getStatus(error: unknown): number | undefined {
  if (typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number') {
    return error.status;
  }
  return undefined;
}

/**
 * Retry throttling (429), server errors and network failures, a bounded number of times.
 * Other 4xx errors (bad request, no access, not found) will fail again, so they are not retried.
 */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= MAX_RETRIES) return false;
  const status = getStatus(error);
  return status === undefined || status === 429 || status >= 500;
}

/** Exponential backoff with full jitter, so many clients that were throttled together do not retry together. */
export function backoffDelay(attempt: number, random: () => number = Math.random): number {
  const cap = Math.min(MAX_DELAY_MS, BASE_DELAY_MS * 2 ** attempt);
  return Math.round(random() * cap);
}

/** `retryDelay` for TanStack Query (which passes the error as the second argument). */
export function retryDelay(attempt: number): number {
  return backoffDelay(attempt);
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * 60 * 1000, // 5 minutes
        gcTime: 10 * 60 * 1000, // 10 minutes
        retry: shouldRetry,
        retryDelay,
      },
    },
  });
}
