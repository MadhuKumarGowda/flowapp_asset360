import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { instanceKey, type AssetDataService, type InstanceRef } from '../services/AssetDataService';
import { DEFAULT_APP_STATE } from '../state/appState';
import { AppStateProvider } from '../state/AppStateProvider';

import { Asset360ViewModelContext } from './useAsset360ViewModel';
import { useTrendViewModel } from './useTrendViewModel';

const TS_A = { space: 'sp', externalId: 't1' };
const TS_B = { space: 'sp', externalId: 't2' };

describe(useTrendViewModel.name, () => {
  it('loads the trends of all series in one request for the selected range', async () => {
    // Arrange
    const service = makeService();
    const trendA = { points: [{ timestamp: 1, value: 2 }], latest: 2, min: 2, max: 2 };
    vi.mocked(service.getTrends).mockResolvedValue({ [instanceKey(TS_A)]: trendA, [instanceKey(TS_B)]: { points: [] } });

    // Act
    const { result } = renderTrend(service, [TS_A, TS_B]);

    // Assert
    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(service.getTrends).toHaveBeenCalledTimes(1);
    expect(service.getTrends).toHaveBeenCalledWith([TS_A, TS_B], 30);
    expect(result.current.data?.[instanceKey(TS_A)]).toEqual(trendA);
  });

  it('does not call CDF when there are no series', () => {
    const service = makeService();

    const { result } = renderTrend(service, []);

    expect(result.current.status).toBe('idle');
    expect(service.getTrends).not.toHaveBeenCalled();
  });

  it('reports an error with its message', async () => {
    const service = makeService();
    vi.mocked(service.getTrends).mockRejectedValue(new Error('boom'));

    const { result } = renderTrend(service, [TS_A]);

    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.errorMessage).toBe('boom');
  });
});

function renderTrend(service: AssetDataService, refs: InstanceRef[]) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper: ComponentType<{ children: ReactNode }> = ({ children }) => (
    <QueryClientProvider client={queryClient}>
      <AppStateProvider initialState={{ ...DEFAULT_APP_STATE, rangeDays: 30 }} hostSync={null}>
        <Asset360ViewModelContext.Provider value={{ useAssetDataService: () => service }}>
          {children}
        </Asset360ViewModelContext.Provider>
      </AppStateProvider>
    </QueryClientProvider>
  );
  return renderHook(() => useTrendViewModel(refs), { wrapper });
}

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
