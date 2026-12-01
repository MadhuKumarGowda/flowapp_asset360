import type { CogniteClient } from '@cognite/sdk';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeClient } from '../__mocks__/cogniteClient';

import { clearAnnotationCache, useDocumentAnnotations } from './useDocumentAnnotations';

const FILE = { space: 'sp', externalId: 'file-1' };

describe(useDocumentAnnotations.name, () => {
  let query: ReturnType<typeof vi.fn>;
  let client: CogniteClient;

  beforeEach(() => {
    clearAnnotationCache();
    query = vi.fn(() => Promise.resolve({ items: { annotations: [] }, nextCursor: {} }));
    client = makeClient({ instances: { query } });
  });

  it('loads a file’s annotations and returns the ones on the current page', async () => {
    // Arrange
    query.mockResolvedValue(
      response([
        edge('e1', { startNodeText: 'P-101', startNodePageNumber: 2, startNodeXMin: 0.2, startNodeXMax: 0.1 }),
        edge('e2', { startNodeText: 'P-102', startNodePageNumber: 1 }),
      ])
    );

    // Act
    const { result } = renderHook(() => useDocumentAnnotations(client, FILE, 2));

    // Assert
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.annotations).toHaveLength(1);
    expect(result.current.annotations[0]).toMatchObject({
      text: 'P-101',
      page: 2,
      resourceType: 'asset',
      linkedResource: { space: 'sp', externalId: 'asset-1' },
      // min/max are normalised so width and height are never negative
      x: 0.1,
      width: expect.closeTo(0.1),
    });
  });

  it('drops rejected annotations and edges without view properties', async () => {
    query.mockResolvedValue(
      response([
        edge('rejected', { status: 'Rejected' }),
        { instanceType: 'edge', space: 'sp', externalId: 'bare', type: { space: 'sp', externalId: 'x' } },
        edge('kept', { status: 'Approved' }),
      ])
    );

    const { result } = renderHook(() => useDocumentAnnotations(client, FILE, 1));

    await waitFor(() => expect(result.current.annotations).toHaveLength(1));
    expect(result.current.annotations[0].id).toContain('kept');
  });

  it.each([
    ['diagrams.FileLink', 'file'],
    ['diagrams.TimeSeriesLink', 'timeSeries'],
    ['diagrams.SequenceLink', 'sequence'],
    ['diagrams.EventLink', 'event'],
    ['diagrams.DiagramLink', 'diagram'],
    ['custom.Other', 'unknown'],
  ] as const)('classifies %s as %s', async (typeExternalId, expected) => {
    query.mockResolvedValue(response([edge('e', {}, typeExternalId)]));

    const { result } = renderHook(() => useDocumentAnnotations(client, FILE, 1));

    await waitFor(() => expect(result.current.annotations).toHaveLength(1));
    expect(result.current.annotations[0].resourceType).toBe(expected);
  });

  it('does not query when disabled or when there is no client or file', () => {
    renderHook(() => useDocumentAnnotations(client, FILE, 1, { enabled: false }));
    renderHook(() => useDocumentAnnotations(undefined, FILE, 1));
    renderHook(() => useDocumentAnnotations(client, undefined, 1));

    expect(query).not.toHaveBeenCalled();
  });

  it('reuses cached annotations for the same file', async () => {
    query.mockResolvedValue(response([edge('e1', {})]));
    const first = renderHook(() => useDocumentAnnotations(client, FILE, 1));
    await waitFor(() => expect(first.result.current.annotations).toHaveLength(1));

    const second = renderHook(() => useDocumentAnnotations(client, FILE, 1));

    await waitFor(() => expect(second.result.current.annotations).toHaveLength(1));
    expect(query).toHaveBeenCalledTimes(1);
  });

  it('reports a request failure as an error with no annotations', async () => {
    query.mockRejectedValue(new Error('denied'));

    const { result } = renderHook(() => useDocumentAnnotations(client, FILE, 1));

    await waitFor(() => expect(result.current.error?.message).toBe('denied'));
    expect(result.current.annotations).toEqual([]);
  });

  it('wraps a non-Error rejection in an Error', async () => {
    query.mockRejectedValue('plain');

    const { result } = renderHook(() => useDocumentAnnotations(client, FILE, 1));

    await waitFor(() => expect(result.current.error?.message).toBe('plain'));
  });
});

function edge(externalId: string, props: Record<string, unknown>, typeExternalId = 'diagrams.AssetLink') {
  return {
    instanceType: 'edge',
    space: 'sp',
    externalId,
    type: { space: 'sp', externalId: typeExternalId },
    endNode: { space: 'sp', externalId: 'asset-1' },
    properties: {
      cdf_cdm: {
        'CogniteDiagramAnnotation/v1': { status: 'Approved', startNodePageNumber: 1, ...props },
      },
    },
  };
}

function response(edges: unknown[]) {
  return { items: { annotations: edges }, nextCursor: {} };
}
