import type { CogniteClient } from '@cognite/sdk';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { instanceKey } from './AssetDataService';
import { createCdfAssetDataService, granularityForRange } from './CdfAssetDataService';

type Client = Parameters<typeof createCdfAssetDataService>[0];

const ASSET = { space: 'sp', externalId: 'asset-1' };
const DAY_MS = 24 * 60 * 60 * 1000;
const LATEST_TIME = Date.UTC(2024, 0, 10);

describe('CdfAssetDataService', () => {
  let search: ReturnType<typeof vi.fn>;
  let query: ReturnType<typeof vi.fn>;
  let retrieve: ReturnType<typeof vi.fn>;
  let retrieveLatest: ReturnType<typeof vi.fn>;
  let client: Client;

  beforeEach(() => {
    search = vi.fn();
    query = vi.fn();
    retrieve = vi.fn();
    retrieveLatest = vi.fn();
    client = {
      instances: { search, query } as Partial<CogniteClient['instances']> as CogniteClient['instances'],
      datapoints: { retrieve, retrieveLatest } as Partial<CogniteClient['datapoints']> as CogniteClient['datapoints'],
    };
  });

  describe('searchAssets', () => {
    it('searches the CogniteAsset view and parses results', async () => {
      // Arrange
      search.mockResolvedValue({
        items: [node('a1', 'CogniteAsset', { name: 'Pump 1', description: 'Feed pump' }), node('a2', 'CogniteAsset', {})],
      });

      // Act
      const result = await createCdfAssetDataService(client).searchAssets('pump');

      // Assert
      expect(search).toHaveBeenCalledWith(
        expect.objectContaining({
          view: { type: 'view', space: 'cdf_cdm', externalId: 'CogniteAsset', version: 'v1' },
          query: 'pump',
        })
      );
      expect(result).toEqual([
        { space: 'sp', externalId: 'a1', name: 'Pump 1', description: 'Feed pump' },
        { space: 'sp', externalId: 'a2', name: 'a2' },
      ]);
    });

    it('throws when the request fails', async () => {
      search.mockRejectedValue(new Error('boom'));

      await expect(createCdfAssetDataService(client).searchAssets('x')).rejects.toThrow('boom');
    });
  });

  describe('getAsset', () => {
    it('queries one node by identity and parses details including the parent relation', async () => {
      query.mockResolvedValue(
        nodesResponse([
          node('asset-1', 'CogniteAsset', {
            name: 'Pump 1',
            // assetClass and type are direct relations in the core data model, not text
            assetClass: { space: 'classes', externalId: 'pump' },
            type: { space: 'types', externalId: 'centrifugal-pump' },
            parent: { space: 'sp', externalId: 'root' },
          }),
        ])
      );

      const result = await createCdfAssetDataService(client).getAsset(ASSET);

      const request = query.mock.calls[0][0];
      expect(request.with.nodes.limit).toBe(1);
      expect(request.with.nodes.nodes.filter).toEqual({
        and: [
          { equals: { property: ['node', 'externalId'], value: 'asset-1' } },
          { equals: { property: ['node', 'space'], value: 'sp' } },
        ],
      });
      expect(request.select.nodes.sources[0].source).toMatchObject({ externalId: 'CogniteAsset' });
      expect(result).toEqual({
        space: 'sp',
        externalId: 'asset-1',
        name: 'Pump 1',
        assetClass: { space: 'classes', externalId: 'pump' },
        type: { space: 'types', externalId: 'centrifugal-pump' },
        parent: { space: 'sp', externalId: 'root' },
      });
    });

    it('returns null when no node matches', async () => {
      query.mockResolvedValue(nodesResponse([]));

      expect(await createCdfAssetDataService(client).getAsset(ASSET)).toBeNull();
    });
  });

  describe('getChildren', () => {
    it('filters assets by parent', async () => {
      query.mockResolvedValue(nodesResponse([node('c1', 'CogniteAsset', { name: 'Child' })]));

      const result = await createCdfAssetDataService(client).getChildren(ASSET);

      expect(query.mock.calls[0][0].with.nodes.nodes.filter).toEqual({
        equals: { property: ['cdf_cdm', 'CogniteAsset/v1', 'parent'], value: ASSET },
      });
      expect(result).toEqual({ items: [{ space: 'sp', externalId: 'c1', name: 'Child' }], truncated: false });
    });

    it('flags the list as truncated and returns only the cap when more matches exist', async () => {
      // Arrange: the service asks for one more than the cap to detect truncation
      const nodes = Array.from({ length: 101 }, (_, index) => node(`c${index}`, 'CogniteAsset', { name: `Child ${index}` }));
      query.mockResolvedValue(nodesResponse(nodes));

      // Act
      const result = await createCdfAssetDataService(client).getChildren(ASSET);

      // Assert
      expect(query.mock.calls[0][0].with.nodes.limit).toBe(101);
      expect(result.items).toHaveLength(100);
      expect(result.truncated).toBe(true);
    });
  });

  describe('getTimeSeries', () => {
    it('filters time series that reference the asset', async () => {
      query.mockResolvedValue(nodesResponse([node('t1', 'CogniteTimeSeries', { name: 'Temp', sourceUnit: 'degC' })]));

      const result = await createCdfAssetDataService(client).getTimeSeries(ASSET);

      expect(query.mock.calls[0][0].with.nodes.nodes.filter).toEqual({
        containsAny: { property: ['cdf_cdm', 'CogniteTimeSeries/v1', 'assets'], values: [ASSET] },
      });
      expect(result).toEqual({ items: [{ space: 'sp', externalId: 't1', name: 'Temp', unit: 'degC' }], truncated: false });
    });

    it('reads the value type so text and state series can be told apart from numeric ones', async () => {
      query.mockResolvedValue(
        nodesResponse([
          node('n', 'CogniteTimeSeries', { name: 'Temp', type: 'numeric' }),
          node('s', 'CogniteTimeSeries', { name: 'Status text', type: 'string' }),
          node('st', 'CogniteTimeSeries', { name: 'Valve state', type: 'state' }),
          node('x', 'CogniteTimeSeries', { name: 'Unknown', type: 'something-else' }),
        ])
      );

      const result = await createCdfAssetDataService(client).getTimeSeries(ASSET);

      expect(result.items.map((item) => item.valueType)).toEqual(['numeric', 'string', 'state', undefined]);
    });
  });

  describe('getActivities', () => {
    it('returns activities newest first with times', async () => {
      query.mockResolvedValue(
        nodesResponse([node('x1', 'CogniteActivity', { name: 'Inspect', startTime: '2026-01-01T00:00:00Z' })])
      );

      const result = await createCdfAssetDataService(client).getActivities(ASSET);

      expect(query.mock.calls[0][0].with.nodes.sort).toEqual([
        { property: ['cdf_cdm', 'CogniteActivity/v1', 'startTime'], direction: 'descending', nullsFirst: false },
      ]);
      expect(result.items).toEqual([{ space: 'sp', externalId: 'x1', name: 'Inspect', startTime: '2026-01-01T00:00:00Z' }]);
    });
  });

  describe('getFiles', () => {
    it('filters files that reference the asset', async () => {
      query.mockResolvedValue(nodesResponse([node('f1', 'CogniteFile', { name: 'p&id.pdf', mimeType: 'application/pdf' })]));

      const result = await createCdfAssetDataService(client).getFiles(ASSET);

      expect(result.items).toEqual([{ space: 'sp', externalId: 'f1', name: 'p&id.pdf', mimeType: 'application/pdf' }]);
    });
  });

  describe('identity only', () => {
    it('does not leak extra item fields into filters', async () => {
      query.mockResolvedValue(nodesResponse([]));
      const item = { ...ASSET, name: 'Pump 1', description: 'Feed pump' };
      const service = createCdfAssetDataService(client);

      await service.getChildren(item);
      await service.getTimeSeries(item);
      await service.getActivities(item);
      await service.getFiles(item);

      const filters = query.mock.calls.map(([request]) => JSON.stringify(request.with.nodes.nodes.filter));
      expect(filters).toHaveLength(4);
      for (const filter of filters) {
        expect(filter).not.toContain('Pump 1');
        expect(filter).not.toContain('Feed pump');
      }
    });
  });

  describe('getTrends', () => {
    const SERIES_A = { space: 'ts', externalId: 'a' };
    const SERIES_B = { space: 'ts', externalId: 'b' };

    it('anchors each window to the latest datapoint and fetches all series in one request pair', async () => {
      // Arrange
      retrieveLatest.mockResolvedValue([
        { instanceId: SERIES_A, datapoints: [{ timestamp: new Date(LATEST_TIME), value: 30 }] },
        { instanceId: SERIES_B, datapoints: [{ timestamp: new Date(LATEST_TIME - DAY_MS), value: 5 }] },
      ]);
      retrieve.mockResolvedValue([
        {
          instanceId: SERIES_A,
          datapoints: [
            { timestamp: new Date(1000), average: 10 },
            { timestamp: new Date(2000) },
            { timestamp: new Date(3000), average: 30 },
          ],
        },
        { instanceId: SERIES_B, datapoints: [{ timestamp: new Date(4000), average: 5 }] },
      ]);

      // Act
      const result = await createCdfAssetDataService(client).getTrends([SERIES_A, SERIES_B], 7);

      // Assert: one latest request and one aggregate request for both series
      expect(retrieveLatest).toHaveBeenCalledTimes(1);
      expect(retrieveLatest).toHaveBeenCalledWith(
        [{ instanceId: SERIES_A }, { instanceId: SERIES_B }],
        { ignoreUnknownIds: true }
      );
      expect(retrieve).toHaveBeenCalledTimes(1);
      const aggregateRequest = retrieve.mock.calls[0][0];
      expect(aggregateRequest.ignoreUnknownIds).toBe(true);
      expect(aggregateRequest.items).toEqual([
        expect.objectContaining({
          instanceId: SERIES_A,
          start: LATEST_TIME + 1 - 7 * DAY_MS,
          end: LATEST_TIME + 1,
          aggregates: ['average'],
        }),
        expect.objectContaining({
          instanceId: SERIES_B,
          start: LATEST_TIME - DAY_MS + 1 - 7 * DAY_MS,
          end: LATEST_TIME - DAY_MS + 1,
        }),
      ]);
      expect(result[instanceKey(SERIES_A)]).toEqual({
        points: [
          { timestamp: 1000, value: 10 },
          { timestamp: 3000, value: 30 },
        ],
        latest: 30,
        min: 10,
        max: 30,
        asOf: LATEST_TIME,
      });
      expect(result[instanceKey(SERIES_B)]?.asOf).toBe(LATEST_TIME - DAY_MS);
    });

    it('sends only space and externalId as the instance id, even if callers pass full items', async () => {
      retrieveLatest.mockResolvedValue([]);
      const item = { ...SERIES_A, name: 'VAL_23-TT-92533:X.Value', description: 'PH 1stStgComp Suction' };

      await createCdfAssetDataService(client).getTrends([item], 7);

      expect(retrieveLatest).toHaveBeenCalledWith([{ instanceId: SERIES_A }], expect.anything());
    });

    it('gives a series with no datapoints an empty trend and skips the aggregate request when none have data', async () => {
      retrieveLatest.mockResolvedValue([{ instanceId: SERIES_A, datapoints: [] }]);

      const result = await createCdfAssetDataService(client).getTrends([SERIES_A, SERIES_B], 1);

      expect(result).toEqual({
        [instanceKey(SERIES_A)]: { points: [] },
        [instanceKey(SERIES_B)]: { points: [] },
      });
      expect(retrieve).not.toHaveBeenCalled();
    });

    it('returns asOf with no points when the window has no aggregated data', async () => {
      retrieveLatest.mockResolvedValue([{ instanceId: SERIES_A, datapoints: [{ timestamp: new Date(LATEST_TIME), value: 1 }] }]);
      retrieve.mockResolvedValue([{ instanceId: SERIES_A, datapoints: [] }]);

      const result = await createCdfAssetDataService(client).getTrends([SERIES_A], 1);

      expect(result[instanceKey(SERIES_A)]).toEqual({ points: [], asOf: LATEST_TIME });
    });

    it('splits large sets into sequential batches', async () => {
      // Arrange: 120 series should need 3 batches of at most 50
      const refs = Array.from({ length: 120 }, (_, index) => ({ space: 'ts', externalId: `s${index}` }));
      retrieveLatest.mockResolvedValue([]);

      // Act
      const result = await createCdfAssetDataService(client).getTrends(refs, 7);

      // Assert
      expect(retrieveLatest).toHaveBeenCalledTimes(3);
      expect(retrieveLatest.mock.calls.map(([items]) => items.length)).toEqual([50, 50, 20]);
      expect(Object.keys(result)).toHaveLength(120);
    });

    it('returns nothing for an empty list without calling CDF', async () => {
      expect(await createCdfAssetDataService(client).getTrends([], 7)).toEqual({});
      expect(retrieveLatest).not.toHaveBeenCalled();
    });

    it('throws when a request fails', async () => {
      retrieveLatest.mockRejectedValue(new Error('boom'));

      await expect(createCdfAssetDataService(client).getTrends([SERIES_A], 7)).rejects.toThrow('boom');
    });
  });

  describe(granularityForRange.name, () => {
    it('keeps the point count bounded', () => {
      expect(granularityForRange(1)).toBe('1h');
      expect(granularityForRange(7)).toBe('2h');
      expect(granularityForRange(30)).toBe('5h');
    });
  });
});

function node(externalId: string, view: string, props: Record<string, unknown>) {
  return { space: 'sp', externalId, properties: { cdf_cdm: { [`${view}/v1`]: props } } };
}

function nodesResponse(nodes: ReturnType<typeof node>[]) {
  return { items: { nodes }, nextCursor: {} };
}
