import { Skeleton } from '@cognite/aura/components/skeleton';

import { buildSparklinePath } from '../lib/sparkline';
import { hasNumericTrend, instanceKey, type TimeSeriesItem, type TimeSeriesTrend } from '../services/AssetDataService';
import type { Section } from '../viewmodels/useAsset360ViewModel';

const SPARK_WIDTH = 160;
const SPARK_HEIGHT = 32;

function formatValue(value: number | undefined): string {
  return value === undefined ? '–' : value.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

type TimeSeriesTrendRowProps = {
  timeSeries: TimeSeriesItem;
  /** Batched trends for the whole list; this row picks out its own series. */
  trends: Section<Record<string, TimeSeriesTrend>>;
};

export function TimeSeriesTrendRow({ timeSeries, trends }: TimeSeriesTrendRowProps) {
  const trend = trends.data?.[instanceKey(timeSeries)];

  return (
    <li className="flex items-center justify-between gap-4 border-b py-3">
      <div className="min-w-0">
        <p className="truncate font-medium">{timeSeries.name}</p>
        {timeSeries.description ? (
          <p className="truncate text-sm text-muted-foreground">{timeSeries.description}</p>
        ) : null}
        {trend?.asOf !== undefined ? (
          <p className="text-sm text-muted-foreground">Data up to {new Date(trend.asOf).toLocaleString()}</p>
        ) : null}
      </div>
      <TrendSummary timeSeries={timeSeries} trends={trends} trend={trend} />
    </li>
  );
}

function TrendSummary({
  timeSeries,
  trends,
  trend,
}: TimeSeriesTrendRowProps & { trend: TimeSeriesTrend | undefined }) {
  if (!hasNumericTrend(timeSeries)) {
    return (
      <span className="text-sm text-muted-foreground">
        {timeSeries.valueType === 'state' ? 'No trend for state values' : 'No trend for text values'}
      </span>
    );
  }
  if (trends.status === 'idle' || trends.status === 'pending') {
    return <Skeleton className="h-8 w-40" aria-label={`Loading trend for ${timeSeries.name}`} />;
  }
  if (trends.status === 'error') {
    return (
      <span className="max-w-xs text-right text-sm text-destructive">
        Trend unavailable{trends.errorMessage ? `: ${trends.errorMessage}` : ''}
      </span>
    );
  }
  if (!trend || trend.points.length === 0) {
    return (
      <span className="text-sm text-muted-foreground">
        {trend?.asOf === undefined ? 'No datapoints' : 'No data in this window'}
      </span>
    );
  }
  return (
    <div className="flex items-center gap-4">
      <svg
        role="img"
        aria-label={`Trend for ${timeSeries.name}`}
        width={SPARK_WIDTH}
        height={SPARK_HEIGHT}
        viewBox={`0 0 ${SPARK_WIDTH} ${SPARK_HEIGHT}`}
      >
        <path d={buildSparklinePath(trend.points, SPARK_WIDTH, SPARK_HEIGHT)} fill="none" stroke="currentColor" strokeWidth={1.5} />
      </svg>
      <dl className="text-right text-sm">
        <div>
          <dt className="sr-only">Latest</dt>
          <dd className="font-medium">
            {formatValue(trend.latest)} {timeSeries.unit ?? ''}
          </dd>
        </div>
        <div className="text-muted-foreground">
          min {formatValue(trend.min)} · max {formatValue(trend.max)}
        </div>
      </dl>
    </div>
  );
}
