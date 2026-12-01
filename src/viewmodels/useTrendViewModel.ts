import { useQuery } from '@tanstack/react-query';
import { useContext } from 'react';

import { instanceKey, type InstanceRef, type TimeSeriesTrend } from '../services/AssetDataService';
import { useAppStateStorage } from '../state/appStateContext';

import { Asset360ViewModelContext, type Section, type SectionStatus } from './useAsset360ViewModel';

/**
 * Loads the trends of all given time series for the selected range in one batched request,
 * keyed by `instanceKey`. Idle while the list is empty.
 */
export function useTrendViewModel(timeSeries: InstanceRef[]): Section<Record<string, TimeSeriesTrend>> {
  const { useAssetDataService } = useContext(Asset360ViewModelContext);
  const service = useAssetDataService();
  const { state } = useAppStateStorage();
  const enabled = timeSeries.length > 0;

  const query = useQuery({
    queryKey: ['timeSeries', 'trends', timeSeries.map(instanceKey), state.rangeDays],
    queryFn: () => service.getTrends(timeSeries, state.rangeDays),
    enabled,
  });

  const status: SectionStatus = enabled ? query.status : 'idle';
  const errorMessage = query.error instanceof Error ? query.error.message : undefined;
  return { status, data: query.data, errorMessage, refetch: () => void query.refetch() };
}
