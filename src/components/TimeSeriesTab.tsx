import { Button } from '@cognite/aura/components/button';

import { hasNumericTrend } from '../services/AssetDataService';
import { RANGE_OPTIONS } from '../state/appState';
import { useAsset360ViewModel } from '../viewmodels/useAsset360ViewModel';
import { useTrendViewModel } from '../viewmodels/useTrendViewModel';

import { SectionBoundary } from './SectionBoundary';
import { TimeSeriesTrendRow } from './TimeSeriesTrendRow';
import { TruncationNotice } from './TruncationNotice';

export function TimeSeriesTab() {
  const vm = useAsset360ViewModel();
  // Only numeric series can be averaged; a text or state series in the batch would fail the whole request.
  const trends = useTrendViewModel((vm.timeSeries.data?.items ?? []).filter(hasNumericTrend));

  return (
    <div className="flex flex-col gap-3 pt-4">
      <div className="flex items-center gap-2" role="group" aria-label="Time range">
        {RANGE_OPTIONS.map((range) => (
          <Button
            key={range}
            size="sm"
            variant={vm.state.rangeDays === range ? 'secondary' : 'outline'}
            aria-pressed={vm.state.rangeDays === range}
            onClick={() => vm.setRangeDays(range)}
          >
            {range === 1 ? '24 hours' : `${range} days`}
          </Button>
        ))}
      </div>
      <SectionBoundary
        section={vm.timeSeries}
        label="time series"
        isEmpty={(result) => result.items.length === 0}
        emptyTitle="No time series"
        emptyDescription="No time series are mapped to this asset."
      >
        {(result) => (
          <>
            <ul aria-label="Time series">
              {result.items.map((item) => (
                <TimeSeriesTrendRow key={`${item.space}/${item.externalId}`} timeSeries={item} trends={trends} />
              ))}
            </ul>
            <TruncationNotice truncated={result.truncated} />
          </>
        )}
      </SectionBoundary>
    </div>
  );
}
