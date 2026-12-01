import { useCogniteSdk } from '@cognite/app-sdk/react';
import { useQuery } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useMemo } from 'react';

import type {
  ActivityItem,
  AssetDataService,
  AssetDetails,
  AssetSummary,
  FileItem,
  InstanceRef,
  ListResult,
  TimeSeriesItem,
} from '../services/AssetDataService';
import { createCdfAssetDataService } from '../services/CdfAssetDataService';
import { toInstanceRef } from '../services/instanceProperties';
import { serializeAppState, type AppState, type Asset360Tab, type RangeDays } from '../state/appState';
import { useAppStateStorage, useHostSync } from '../state/appStateContext';

function useDefaultAssetDataService(): AssetDataService {
  const client = useCogniteSdk();
  return useMemo(() => createCdfAssetDataService(client), [client]);
}

const defaultDeps = { useAssetDataService: useDefaultAssetDataService };
export type Asset360ViewModelContextType = typeof defaultDeps;
export const Asset360ViewModelContext = createContext<Asset360ViewModelContextType>(defaultDeps);

const EMPTY_LIST: ListResult<never> = { items: [], truncated: false };

export type SectionStatus = 'idle' | 'pending' | 'success' | 'error';
export type Section<T> = {
  status: SectionStatus;
  data: T | undefined;
  /** Message of the request error, when status is 'error'. */
  errorMessage?: string;
  refetch: () => void;
};

export type Asset360ViewModel = {
  state: AppState;
  search: Section<AssetSummary[]>;
  asset: Section<AssetDetails | null>;
  children: Section<ListResult<AssetSummary>>;
  timeSeries: Section<ListResult<TimeSeriesItem>>;
  activities: Section<ListResult<ActivityItem>>;
  files: Section<ListResult<FileItem>>;
  submitSearch: (query: string) => void;
  selectAsset: (ref: InstanceRef) => void;
  clearAsset: () => void;
  selectFile: (ref: InstanceRef) => void;
  clearFile: () => void;
  setTab: (tab: Asset360Tab) => void;
  setRangeDays: (rangeDays: RangeDays) => void;
};

type QueryLike<T> = { status: 'pending' | 'success' | 'error'; fetchStatus: string; data: T | undefined; refetch: () => unknown };

function toSection<T>(query: QueryLike<T>, enabled: boolean): Section<T> {
  const status: SectionStatus = !enabled ? 'idle' : query.status;
  return { status, data: query.data, refetch: () => void query.refetch() };
}

export function useAsset360ViewModel(): Asset360ViewModel {
  const { useAssetDataService } = useContext(Asset360ViewModelContext);
  const service = useAssetDataService();
  const { state, setState } = useAppStateStorage();
  const hostSync = useHostSync();

  const update = useCallback(
    (next: AppState) => {
      setState(next);
      void hostSync?.syncInternalState(serializeAppState(next));
    },
    [setState, hostSync]
  );

  const searchEnabled = state.query.trim().length > 0;
  const asset = state.asset;
  const assetEnabled = asset !== undefined;
  // Each tab's data is fetched only while that tab is open, so unused tabs cost no requests.
  const childrenEnabled = assetEnabled && state.tab === 'hierarchy';
  const timeSeriesEnabled = assetEnabled && state.tab === 'timeseries';
  const activitiesEnabled = assetEnabled && state.tab === 'activities';
  const filesEnabled = assetEnabled && state.tab === 'files';

  const searchQuery = useQuery({
    queryKey: ['assets', 'search', state.query],
    queryFn: () => service.searchAssets(state.query.trim()),
    enabled: searchEnabled,
  });
  const assetQuery = useQuery({
    queryKey: ['asset', asset],
    queryFn: () => (asset ? service.getAsset(asset) : Promise.resolve(null)),
    enabled: assetEnabled,
  });
  const childrenQuery = useQuery({
    queryKey: ['asset', asset, 'children'],
    queryFn: () => (asset ? service.getChildren(asset) : Promise.resolve(EMPTY_LIST)),
    enabled: childrenEnabled,
  });
  const timeSeriesQuery = useQuery({
    queryKey: ['asset', asset, 'timeSeries'],
    queryFn: () => (asset ? service.getTimeSeries(asset) : Promise.resolve(EMPTY_LIST)),
    enabled: timeSeriesEnabled,
  });
  const activitiesQuery = useQuery({
    queryKey: ['asset', asset, 'activities'],
    queryFn: () => (asset ? service.getActivities(asset) : Promise.resolve(EMPTY_LIST)),
    enabled: activitiesEnabled,
  });
  const filesQuery = useQuery({
    queryKey: ['asset', asset, 'files'],
    queryFn: () => (asset ? service.getFiles(asset) : Promise.resolve(EMPTY_LIST)),
    enabled: filesEnabled,
  });

  return {
    state,
    search: toSection(searchQuery, searchEnabled),
    asset: toSection(assetQuery, assetEnabled),
    children: toSection(childrenQuery, childrenEnabled),
    timeSeries: toSection(timeSeriesQuery, timeSeriesEnabled),
    activities: toSection(activitiesQuery, activitiesEnabled),
    files: toSection(filesQuery, filesEnabled),
    submitSearch: (query) => update({ ...state, query }),
    selectAsset: (ref) => {
      const { file: _closedFile, ...rest } = state;
      // Keep only the identity: the full item (name, description...) must not leak into the URL state.
      update({ ...rest, asset: toInstanceRef(ref), tab: 'timeseries' });
    },
    clearAsset: () => {
      const { asset: _removedAsset, file: _closedFile, ...rest } = state;
      update(rest);
    },
    selectFile: (ref) => update({ ...state, file: toInstanceRef(ref) }),
    clearFile: () => {
      const { file: _closedFile, ...rest } = state;
      update(rest);
    },
    setTab: (tab) => update({ ...state, tab }),
    setRangeDays: (rangeDays) => update({ ...state, rangeDays }),
  };
}
