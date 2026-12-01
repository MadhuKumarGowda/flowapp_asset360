import type { CogniteClient } from '@cognite/sdk';

import {
  instanceKey,
  LIST_LIMIT,
  TIME_SERIES_VALUE_TYPES,
  type ActivityItem,
  type AssetDataService,
  type AssetDetails,
  type AssetSummary,
  type FileItem,
  type InstanceRef,
  type ListResult,
  type TimeSeriesItem,
  type TimeSeriesTrend,
  type TrendPoint,
} from './AssetDataService';
import {
  CDM_SPACE,
  CDM_VIEW_VERSION,
  readDirectRelation,
  readString,
  readViewProperties,
  toInstanceRef,
  type RawInstance,
} from './instanceProperties';

/** Narrow slice of the SDK this service depends on. */
type CdfAssetDataClient = {
  instances: Pick<CogniteClient['instances'], 'search' | 'query'>;
  datapoints: Pick<CogniteClient['datapoints'], 'retrieve' | 'retrieveLatest'>;
};

type DmsFilter = NonNullable<Parameters<CdfAssetDataClient['instances']['search']>[0]['filter']>;
type DmsSort = { property: string[]; direction: 'ascending' | 'descending'; nullsFirst: boolean }[];

const SEARCH_LIMIT = 25;
const MAX_TREND_POINTS = 150;
/** Series per datapoint request: 50 series x 150 aggregates stays under the 10,000-datapoint request cap. */
const TREND_BATCH_SIZE = 50;
const DAY_MS = 24 * 60 * 60 * 1000;

type CdmView = 'CogniteAsset' | 'CogniteTimeSeries' | 'CogniteActivity' | 'CogniteFile';

function viewRef(view: CdmView) {
  return { type: 'view' as const, space: CDM_SPACE, externalId: view, version: CDM_VIEW_VERSION };
}

function viewProperty(view: CdmView, property: string): [string, string, string] {
  return [CDM_SPACE, `${view}/${CDM_VIEW_VERSION}`, property];
}

/** Aggregate granularity chosen so a range returns at most ~MAX_TREND_POINTS points. */
export function granularityForRange(rangeDays: number): string {
  return `${Math.max(1, Math.ceil((rangeDays * 24) / MAX_TREND_POINTS))}h`;
}

function chunk<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let start = 0; start < items.length; start += size) chunks.push(items.slice(start, start + size));
  return chunks;
}

function toAssetSummary(instance: RawInstance): AssetSummary {
  const props = readViewProperties(instance, 'CogniteAsset');
  const description = readString(props, 'description');
  return {
    ...toInstanceRef(instance),
    name: readString(props, 'name') ?? instance.externalId,
    ...(description ? { description } : {}),
  };
}

function toAssetDetails(instance: RawInstance): AssetDetails {
  const props = readViewProperties(instance, 'CogniteAsset');
  const assetClass = readDirectRelation(props, 'assetClass');
  const type = readDirectRelation(props, 'type');
  const parent = readDirectRelation(props, 'parent');
  return {
    ...toAssetSummary(instance),
    ...(assetClass ? { assetClass } : {}),
    ...(type ? { type } : {}),
    ...(parent ? { parent } : {}),
  };
}

function toTimeSeriesItem(instance: RawInstance): TimeSeriesItem {
  const props = readViewProperties(instance, 'CogniteTimeSeries');
  const description = readString(props, 'description');
  const unit = readString(props, 'sourceUnit');
  const rawType = readString(props, 'type');
  const valueType = TIME_SERIES_VALUE_TYPES.find((candidate) => candidate === rawType);
  return {
    ...toInstanceRef(instance),
    name: readString(props, 'name') ?? instance.externalId,
    ...(description ? { description } : {}),
    ...(unit ? { unit } : {}),
    ...(valueType ? { valueType } : {}),
  };
}

function toActivityItem(instance: RawInstance): ActivityItem {
  const props = readViewProperties(instance, 'CogniteActivity');
  const description = readString(props, 'description');
  const startTime = readString(props, 'startTime');
  const endTime = readString(props, 'endTime');
  return {
    ...toInstanceRef(instance),
    name: readString(props, 'name') ?? instance.externalId,
    ...(description ? { description } : {}),
    ...(startTime ? { startTime } : {}),
    ...(endTime ? { endTime } : {}),
  };
}

function toFileItem(instance: RawInstance): FileItem {
  const props = readViewProperties(instance, 'CogniteFile');
  const mimeType = readString(props, 'mimeType');
  return {
    ...toInstanceRef(instance),
    name: readString(props, 'name') ?? instance.externalId,
    ...(mimeType ? { mimeType } : {}),
  };
}

function toTrend(points: TrendPoint[], asOf: number): TimeSeriesTrend {
  if (points.length === 0) return { points, asOf };
  const values = points.map((point) => point.value);
  return {
    points,
    latest: values[values.length - 1],
    min: Math.min(...values),
    max: Math.max(...values),
    asOf,
  };
}

class CdfAssetDataService implements AssetDataService {
  constructor(private readonly client: CdfAssetDataClient) {}

  async searchAssets(query: string): Promise<AssetSummary[]> {
    const response = await this.client.instances.search({
      view: viewRef('CogniteAsset'),
      query,
      instanceType: 'node',
      limit: SEARCH_LIMIT,
    });
    return response.items.map(toAssetSummary);
  }

  async getAsset(ref: InstanceRef): Promise<AssetDetails | null> {
    const nodes = await this.queryNodes({
      view: 'CogniteAsset',
      filter: {
        and: [
          { equals: { property: ['node', 'externalId'], value: ref.externalId } },
          { equals: { property: ['node', 'space'], value: ref.space } },
        ],
      },
      limit: 1,
    });
    const [first] = nodes;
    return first ? toAssetDetails(first) : null;
  }

  async getChildren(ref: InstanceRef): Promise<ListResult<AssetSummary>> {
    const nodes = await this.queryNodes({
      view: 'CogniteAsset',
      filter: { equals: { property: viewProperty('CogniteAsset', 'parent'), value: toInstanceRef(ref) } },
      limit: LIST_LIMIT + 1,
    });
    return toListResult(nodes, toAssetSummary);
  }

  async getTimeSeries(ref: InstanceRef): Promise<ListResult<TimeSeriesItem>> {
    const nodes = await this.queryNodes({
      view: 'CogniteTimeSeries',
      filter: { containsAny: { property: viewProperty('CogniteTimeSeries', 'assets'), values: [toInstanceRef(ref)] } },
      limit: LIST_LIMIT + 1,
    });
    return toListResult(nodes, toTimeSeriesItem);
  }

  async getActivities(ref: InstanceRef): Promise<ListResult<ActivityItem>> {
    const nodes = await this.queryNodes({
      view: 'CogniteActivity',
      filter: { containsAny: { property: viewProperty('CogniteActivity', 'assets'), values: [toInstanceRef(ref)] } },
      sort: [{ property: viewProperty('CogniteActivity', 'startTime'), direction: 'descending', nullsFirst: false }],
      limit: LIST_LIMIT + 1,
    });
    return toListResult(nodes, toActivityItem);
  }

  async getFiles(ref: InstanceRef): Promise<ListResult<FileItem>> {
    const nodes = await this.queryNodes({
      view: 'CogniteFile',
      filter: { containsAny: { property: viewProperty('CogniteFile', 'assets'), values: [toInstanceRef(ref)] } },
      limit: LIST_LIMIT + 1,
    });
    return toListResult(nodes, toFileItem);
  }

  async getTrends(refs: InstanceRef[], rangeDays: number): Promise<Record<string, TimeSeriesTrend>> {
    const trends: Record<string, TimeSeriesTrend> = {};
    // Batches run one after another, which also caps concurrent datapoint requests at one.
    for (const batch of chunk(refs.map(toInstanceRef), TREND_BATCH_SIZE)) {
      Object.assign(trends, await this.getTrendBatch(batch, rangeDays));
    }
    return trends;
  }

  /** One `instances.query` for a view, filtered (and optionally sorted) on the server. */
  private async queryNodes(options: {
    view: CdmView;
    filter: DmsFilter;
    limit: number;
    sort?: DmsSort;
  }): Promise<RawInstance[]> {
    const response = await this.client.instances.query({
      with: {
        nodes: {
          nodes: { filter: options.filter },
          limit: options.limit,
          ...(options.sort ? { sort: options.sort } : {}),
        },
      },
      select: {
        nodes: { sources: [{ source: viewRef(options.view), properties: ['*'] }] },
      },
    });
    return response.items.nodes ?? [];
  }

  private async getTrendBatch(batch: InstanceRef[], rangeDays: number): Promise<Record<string, TimeSeriesTrend>> {
    const trends: Record<string, TimeSeriesTrend> = {};
    for (const id of batch) trends[instanceKey(id)] = { points: [] };

    // Anchor each window to the series' latest datapoint instead of "now", so series whose
    // data stopped (or lags) still show their most recent 24 h / 7 d / 30 d of data.
    const latestSeries = await this.client.datapoints.retrieveLatest(
      batch.map((instanceId) => ({ instanceId })),
      { ignoreUnknownIds: true }
    );
    const anchors = new Map<string, number>();
    for (const series of latestSeries) {
      const latestPoint = series.datapoints[series.datapoints.length - 1];
      if (series.instanceId && latestPoint) anchors.set(instanceKey(series.instanceId), latestPoint.timestamp.getTime());
    }

    const withData = batch.filter((id) => anchors.has(instanceKey(id)));
    if (withData.length === 0) return trends;
    for (const id of withData) trends[instanceKey(id)] = { points: [], asOf: anchors.get(instanceKey(id)) };

    const aggregates = await this.client.datapoints.retrieve({
      ignoreUnknownIds: true,
      items: withData.map((instanceId) => {
        const end = (anchors.get(instanceKey(instanceId)) ?? 0) + 1; // `end` is exclusive
        return {
          instanceId,
          start: end - rangeDays * DAY_MS,
          end,
          aggregates: ['average' as const],
          granularity: granularityForRange(rangeDays),
          limit: MAX_TREND_POINTS,
        };
      }),
    });

    for (const series of aggregates) {
      if (!series.instanceId) continue;
      const key = instanceKey(series.instanceId);
      const asOf = anchors.get(key);
      if (asOf === undefined) continue;
      const points: TrendPoint[] = [];
      for (const datapoint of series.datapoints) {
        if ('average' in datapoint && typeof datapoint.average === 'number') {
          points.push({ timestamp: datapoint.timestamp.getTime(), value: datapoint.average });
        }
      }
      trends[key] = toTrend(points, asOf);
    }
    return trends;
  }
}

function toListResult<T>(nodes: RawInstance[], parse: (instance: RawInstance) => T): ListResult<T> {
  return { items: nodes.slice(0, LIST_LIMIT).map(parse), truncated: nodes.length > LIST_LIMIT };
}

export function createCdfAssetDataService(client: CdfAssetDataClient): AssetDataService {
  return new CdfAssetDataService(client);
}
