export type InstanceRef = { space: string; externalId: string };

/** Stable string key for an instance, used to match batched results back to rows. */
export function instanceKey(ref: InstanceRef): string {
  return `${ref.space}/${ref.externalId}`;
}

export type AssetSummary = InstanceRef & { name: string; description?: string };

export type AssetDetails = AssetSummary & {
  /** Direct relation to a CogniteAssetClass (e.g. "Pump"). */
  assetClass?: InstanceRef;
  /** Direct relation to a CogniteAssetType (e.g. "Centrifugal pump"). */
  type?: InstanceRef;
  parent?: InstanceRef;
};

export const TIME_SERIES_VALUE_TYPES = ['numeric', 'string', 'state'] as const;
export type TimeSeriesValueType = (typeof TIME_SERIES_VALUE_TYPES)[number];

export type TimeSeriesItem = InstanceRef & {
  name: string;
  description?: string;
  unit?: string;
  /** CogniteTimeSeries `type`. Only numeric series can be averaged into a trend. */
  valueType?: TimeSeriesValueType;
};

/** True unless the series is known to hold text or state values (unknown types are treated as numeric). */
export function hasNumericTrend(series: TimeSeriesItem): boolean {
  return series.valueType !== 'string' && series.valueType !== 'state';
}

export type ActivityItem = InstanceRef & {
  name: string;
  description?: string;
  startTime?: string;
  endTime?: string;
};

export type FileItem = InstanceRef & { name: string; mimeType?: string };

export type TrendPoint = { timestamp: number; value: number };

export type TimeSeriesTrend = {
  points: TrendPoint[];
  latest?: number;
  min?: number;
  max?: number;
  /** Timestamp (ms) of the latest datapoint; the window ends here, not at "now". Absent if the series has no data. */
  asOf?: number;
};

/** Maximum items a list returns; the UI tells the user when a list was cut at this size. */
export const LIST_LIMIT = 100;

/** A list capped by the service. `truncated` is true when more matches exist than were returned. */
export type ListResult<T> = { items: T[]; truncated: boolean };

/** Read-only access to the Core Data Model data the Asset 360 view needs. */
export interface AssetDataService {
  searchAssets(query: string): Promise<AssetSummary[]>;
  /** Resolves to `null` (not `undefined`, which TanStack Query rejects) when the asset does not exist. */
  getAsset(ref: InstanceRef): Promise<AssetDetails | null>;
  getChildren(ref: InstanceRef): Promise<ListResult<AssetSummary>>;
  getTimeSeries(ref: InstanceRef): Promise<ListResult<TimeSeriesItem>>;
  getActivities(ref: InstanceRef): Promise<ListResult<ActivityItem>>;
  getFiles(ref: InstanceRef): Promise<ListResult<FileItem>>;
  /**
   * Trends for many series in as few requests as possible. The result is keyed by {@link instanceKey}.
   * Every requested series has an entry; a series without data gets an empty trend.
   */
  getTrends(refs: InstanceRef[], rangeDays: number): Promise<Record<string, TimeSeriesTrend>>;
}
