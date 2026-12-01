import { describe, expect, it } from 'vitest';

import { backoffDelay, createQueryClient, retryDelay, shouldRetry } from './queryRetry';

describe('queryRetry', () => {
  describe(shouldRetry.name, () => {
    it('retries throttling (429) and server errors', () => {
      expect(shouldRetry(0, { status: 429 })).toBe(true);
      expect(shouldRetry(1, { status: 500 })).toBe(true);
      expect(shouldRetry(2, { status: 503 })).toBe(true);
    });

    it('retries errors without a status (network failures)', () => {
      expect(shouldRetry(0, new Error('network down'))).toBe(true);
    });

    it('does not retry other client errors', () => {
      expect(shouldRetry(0, { status: 400 })).toBe(false);
      expect(shouldRetry(0, { status: 401 })).toBe(false);
      expect(shouldRetry(0, { status: 403 })).toBe(false);
      expect(shouldRetry(0, { status: 404 })).toBe(false);
    });

    it('stops after three retries', () => {
      expect(shouldRetry(3, { status: 429 })).toBe(false);
    });
  });

  describe(backoffDelay.name, () => {
    it('grows exponentially with the attempt, with jitter below the cap', () => {
      // Arrange: full jitter picks a point in [0, cap], so random=1 gives the cap
      const max = () => 1;

      // Assert
      expect(backoffDelay(0, max)).toBe(1000);
      expect(backoffDelay(1, max)).toBe(2000);
      expect(backoffDelay(2, max)).toBe(4000);
    });

    it('never exceeds 30 seconds', () => {
      expect(backoffDelay(20, () => 1)).toBe(30_000);
    });

    it('applies jitter so retries from many clients spread out', () => {
      expect(backoffDelay(2, () => 0)).toBe(0);
      expect(backoffDelay(2, () => 0.5)).toBe(2000);
    });
  });

  describe(retryDelay.name, () => {
    it('stays within the backoff cap for the attempt', () => {
      const delay = retryDelay(1);

      expect(delay).toBeGreaterThanOrEqual(0);
      expect(delay).toBeLessThanOrEqual(2000);
    });
  });

  describe(createQueryClient.name, () => {
    it('uses the retry policy and cache times as query defaults', () => {
      const options = createQueryClient().getDefaultOptions().queries;

      expect(options?.retry).toBe(shouldRetry);
      expect(options?.retryDelay).toBe(retryDelay);
      expect(options?.staleTime).toBe(5 * 60 * 1000);
    });
  });
});
