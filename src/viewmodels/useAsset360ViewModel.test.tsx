import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AssetDataService } from '../services/AssetDataService';
import { DEFAULT_APP_STATE, type AppState } from '../state/appState';
import { AppStateProvider, type HostSync } from '../state/AppStateProvider';

import { Asset360ViewModelContext, useAsset360ViewModel } from './useAsset360ViewModel';

const ASSET = { space: 'sp', externalId: 'a1' };

describe(useAsset360ViewModel.name, () => {
  let service: AssetDataService;
  let hostSync: HostSync;
  let initialState: AppState;

  beforeEach(() => {
    service = makeService();
    hostSync = { syncInternalState: vi.fn(() => Promise.resolve(true)) };
    initialState = DEFAULT_APP_STATE;
  });

  it('does not search until a query is submitted', () => {
    const { result } = renderViewModel();

    expect(result.current.search.status).toBe('idle');
    expect(service.searchAssets).not.toHaveBeenCalled();
  });

  it('searches with the submitted query and syncs state to the host', async () => {
    // Arrange
    vi.mocked(service.searchAssets).mockResolvedValue([{ ...ASSET, name: 'Pump 1' }]);
    const { result } = renderViewModel();

    // Act
    act(() => result.current.submitSearch('pump'));

    // Assert
    await waitFor(() => expect(result.current.search.status).toBe('success'));
    expect(result.current.search.data).toEqual([{ ...ASSET, name: 'Pump 1' }]);
    expect(service.searchAssets).toHaveBeenCalledWith('pump');
    expect(hostSync.syncInternalState).toHaveBeenCalledWith(expect.stringContaining('"query":"pump"'));
  });

  it('reports a search error', async () => {
    vi.mocked(service.searchAssets).mockRejectedValue(new Error('boom'));
    const { result } = renderViewModel();

    act(() => result.current.submitSearch('pump'));

    await waitFor(() => expect(result.current.search.status).toBe('error'));
  });

  it('loads the asset and only the section of the open tab', async () => {
    // Arrange
    initialState = { ...DEFAULT_APP_STATE, asset: ASSET, tab: 'timeseries' };
    vi.mocked(service.getAsset).mockResolvedValue({ ...ASSET, name: 'Pump 1' });
    vi.mocked(service.getTimeSeries).mockResolvedValue({
      items: [{ space: 'sp', externalId: 't1', name: 'Temp' }],
      truncated: false,
    });

    // Act
    const { result } = renderViewModel();

    // Assert
    await waitFor(() => expect(result.current.asset.status).toBe('success'));
    expect(result.current.asset.data?.name).toBe('Pump 1');
    await waitFor(() => expect(result.current.timeSeries.status).toBe('success'));
    expect(result.current.timeSeries.data?.items).toHaveLength(1);
    expect(service.getChildren).not.toHaveBeenCalled();
    expect(service.getActivities).not.toHaveBeenCalled();
    expect(service.getFiles).not.toHaveBeenCalled();
    expect(result.current.activities.status).toBe('idle');
  });

  it.each([
    ['activities', 'getActivities'],
    ['files', 'getFiles'],
    ['hierarchy', 'getChildren'],
  ] as const)('loads the %s section when its tab is opened', async (tab, method) => {
    initialState = { ...DEFAULT_APP_STATE, asset: ASSET };
    const { result } = renderViewModel();
    expect(service[method]).not.toHaveBeenCalled();

    act(() => result.current.setTab(tab));

    await waitFor(() => expect(service[method]).toHaveBeenCalledWith(ASSET));
  });

  it('exposes a loading state while an asset section is pending', () => {
    initialState = { ...DEFAULT_APP_STATE, asset: ASSET };
    vi.mocked(service.getAsset).mockReturnValue(new Promise(() => undefined));

    const { result } = renderViewModel();

    expect(result.current.asset.status).toBe('pending');
  });

  it('reports a section error', async () => {
    initialState = { ...DEFAULT_APP_STATE, asset: ASSET, tab: 'files' };
    vi.mocked(service.getFiles).mockRejectedValue(new Error('nope'));

    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.files.status).toBe('error'));
  });

  it('selects an asset, resets the tab and syncs', async () => {
    initialState = { ...DEFAULT_APP_STATE, tab: 'files' };
    const { result } = renderViewModel();

    act(() => result.current.selectAsset(ASSET));

    expect(result.current.state.asset).toEqual(ASSET);
    expect(result.current.state.tab).toBe('timeseries');
    expect(hostSync.syncInternalState).toHaveBeenCalledWith(expect.stringContaining('"externalId":"a1"'));
  });

  it('stores only the identity of a selected asset or file, not the whole item', () => {
    const { result } = renderViewModel();
    const assetItem = { ...ASSET, name: 'Pump 1', description: 'Feed pump' };
    const fileItem = { space: 'sp', externalId: 'f1', name: 'doc.pdf', mimeType: 'application/pdf' };

    act(() => result.current.selectAsset(assetItem));
    act(() => result.current.selectFile(fileItem));

    expect(result.current.state.asset).toEqual(ASSET);
    expect(result.current.state.file).toEqual({ space: 'sp', externalId: 'f1' });
  });

  it('opens and closes a file preview and syncs', () => {
    const { result } = renderViewModel();
    const file = { space: 'sp', externalId: 'f1' };

    act(() => result.current.selectFile(file));
    expect(result.current.state.file).toEqual(file);
    expect(hostSync.syncInternalState).toHaveBeenLastCalledWith(expect.stringContaining('"file":{'));

    act(() => result.current.clearFile());
    expect(result.current.state.file).toBeUndefined();
  });

  it('closes the file preview when another asset is selected', () => {
    initialState = { ...DEFAULT_APP_STATE, asset: ASSET, file: { space: 'sp', externalId: 'f1' } };
    const { result } = renderViewModel();

    act(() => result.current.selectAsset({ space: 'sp', externalId: 'a2' }));

    expect(result.current.state.file).toBeUndefined();
  });

  it('clears the selected asset', () => {
    initialState = { ...DEFAULT_APP_STATE, asset: ASSET };
    const { result } = renderViewModel();

    act(() => result.current.clearAsset());

    expect(result.current.state.asset).toBeUndefined();
  });

  it('changes tab and range and syncs each change', () => {
    const { result } = renderViewModel();

    act(() => result.current.setTab('activities'));
    act(() => result.current.setRangeDays(30));

    expect(result.current.state.tab).toBe('activities');
    expect(result.current.state.rangeDays).toBe(30);
    expect(hostSync.syncInternalState).toHaveBeenCalledTimes(2);
  });

  function renderViewModel() {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper: ComponentType<{ children: ReactNode }> = ({ children }) => (
      <QueryClientProvider client={queryClient}>
        <AppStateProvider initialState={initialState} hostSync={hostSync}>
          <Asset360ViewModelContext.Provider value={{ useAssetDataService: () => service }}>
            {children}
          </Asset360ViewModelContext.Provider>
        </AppStateProvider>
      </QueryClientProvider>
    );
    return renderHook(() => useAsset360ViewModel(), { wrapper });
  }
});

function makeService(): AssetDataService {
  return {
    searchAssets: vi.fn(() => Promise.resolve([])),
    getAsset: vi.fn(() => Promise.resolve(null)),
    getChildren: vi.fn(() => Promise.resolve({ items: [], truncated: false })),
    getTimeSeries: vi.fn(() => Promise.resolve({ items: [], truncated: false })),
    getActivities: vi.fn(() => Promise.resolve({ items: [], truncated: false })),
    getFiles: vi.fn(() => Promise.resolve({ items: [], truncated: false })),
    getTrends: vi.fn(() => Promise.resolve({})),
  };
}
