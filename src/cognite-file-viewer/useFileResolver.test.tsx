import type { CogniteClient } from '@cognite/sdk';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeClient } from '../__mocks__/cogniteClient';

import { clearAllFileCache } from './fileResolution';
import { useFileResolver } from './useFileResolver';

describe(useFileResolver.name, () => {
  let retrieve: ReturnType<typeof vi.fn>;
  let post: ReturnType<typeof vi.fn>;
  let client: CogniteClient;

  beforeEach(() => {
    clearAllFileCache();
    retrieve = vi.fn();
    post = vi.fn(() => Promise.resolve({ data: { items: [{ downloadUrl: 'https://download.test/f' }] } }));
    client = makeClient({ files: { retrieve }, post });
  });

  it('starts in a loading state', () => {
    retrieve.mockReturnValue(new Promise(() => undefined));

    const { result } = renderHook(() => useFileResolver({ type: 'internalId', id: 1 }, client));

    expect(result.current.isLoading).toBe(true);
  });

  it('returns a URL source directly and infers its MIME type', async () => {
    const { result } = renderHook(() => useFileResolver({ type: 'url', url: 'https://x.test/a.png' }));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current).toMatchObject({ url: 'https://x.test/a.png', mimeType: 'image/png', error: null });
  });

  it('prefers an explicit MIME type for a URL source', async () => {
    const { result } = renderHook(() =>
      useFileResolver({ type: 'url', url: 'https://x.test/blob', mimeType: 'application/pdf' })
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.mimeType).toBe('application/pdf');
  });

  it('resolves an internal id through the SDK and returns the instance id', async () => {
    // Arrange
    retrieve.mockResolvedValue([
      { id: 5, name: 'a.png', mimeType: 'image/png', instanceId: { space: 's', externalId: 'e' } },
    ]);

    // Act
    const { result } = renderHook(() => useFileResolver({ type: 'internalId', id: 5 }, client));

    // Assert
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(retrieve).toHaveBeenCalledWith([{ id: 5 }]);
    expect(result.current).toMatchObject({
      url: 'https://download.test/f',
      mimeType: 'image/png',
      instanceId: { space: 's', externalId: 'e' },
    });
  });

  it('looks up an instance id source by instance id and keeps the caller instance id when the API omits it', async () => {
    retrieve.mockResolvedValue([{ id: 6, name: 'a.pdf', mimeType: 'application/pdf' }]);

    const { result } = renderHook(() =>
      useFileResolver({ type: 'instanceId', space: 'sp', externalId: 'ex' }, client)
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(retrieve).toHaveBeenCalledWith([{ instanceId: { space: 'sp', externalId: 'ex' } }]);
    expect(result.current.instanceId).toEqual({ space: 'sp', externalId: 'ex' });
  });

  it('reports an error when a CDF source has no client', async () => {
    const { result } = renderHook(() => useFileResolver({ type: 'internalId', id: 1 }));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error?.message).toContain('CogniteClient is required');
  });

  it('reports an error when the SDK request fails', async () => {
    retrieve.mockRejectedValue(new Error('no access'));

    const { result } = renderHook(() => useFileResolver({ type: 'internalId', id: 1 }, client));

    await waitFor(() => expect(result.current.error?.message).toBe('no access'));
  });

  it('wraps a non-Error rejection in an Error', async () => {
    retrieve.mockRejectedValue('plain string');

    const { result } = renderHook(() => useFileResolver({ type: 'internalId', id: 1 }, client));

    await waitFor(() => expect(result.current.error?.message).toBe('plain string'));
  });
});
