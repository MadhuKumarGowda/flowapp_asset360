import type { ConnectToHostAppResult, HostAppAPI } from '@cognite/app-sdk';
import { CogniteClient } from '@cognite/sdk';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import App from './App';
import { FileViewerContext, type RenderFileViewer } from './components/fileViewerContext';
import { instanceKey, type AssetDataService, type InstanceRef } from './services/AssetDataService';
import { Asset360ViewModelContext } from './viewmodels/useAsset360ViewModel';

type AppDeps = NonNullable<ComponentProps<typeof App>['deps']>;
type AppApi = Pick<HostAppAPI, 'syncInternalState'>;

const PUMP = { space: 'sp', externalId: 'pump-1' };

describe('App', () => {
  let service: AssetDataService;

  beforeEach(() => {
    service = makeService();
  });

  it('renders loading state', () => {
    renderApp({ deps: makeLoadingDeps(), connectToHostApp: () => new Promise<never>(() => undefined) });

    expect(screen.getByText('Loading project...')).toBeInTheDocument();
  });

  it('shows the asset search once connected', async () => {
    renderApp({ connectToHostApp: makeConnectedFn() });

    expect(await screen.findByRole('heading', { name: 'Asset 360' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Search assets' })).toBeInTheDocument();
  });

  it('searches, opens an asset and shows its time series, syncing state to the host', async () => {
    // Arrange
    const api = makeApi();
    vi.mocked(service.searchAssets).mockResolvedValue([{ ...PUMP, name: 'Pump 1', description: 'Feed pump' }]);
    vi.mocked(service.getAsset).mockResolvedValue({ ...PUMP, name: 'Pump 1', description: 'Feed pump' });
    const bearingTemp = { space: 'sp', externalId: 't1', name: 'Bearing temp' };
    vi.mocked(service.getTimeSeries).mockResolvedValue({ items: [bearingTemp], truncated: false });
    vi.mocked(service.getTrends).mockResolvedValue({
      [instanceKey(bearingTemp)]: {
        points: [
          { timestamp: 1, value: 10 },
          { timestamp: 2, value: 20 },
        ],
        latest: 20,
        min: 10,
        max: 20,
        asOf: Date.UTC(2024, 0, 10),
      },
    });
    renderApp({ connectToHostApp: makeConnectedFn(api) });

    // Act
    await userEvent.type(await screen.findByRole('textbox', { name: 'Search assets' }), 'pump');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    await userEvent.click(await screen.findByRole('button', { name: /Pump 1/ }));

    // Assert
    expect(await screen.findByText('Bearing temp')).toBeInTheDocument();
    expect(await screen.findByRole('img', { name: 'Trend for Bearing temp' })).toBeInTheDocument();
    expect(screen.getByText(/Data up to/)).toBeInTheDocument();
    expect(api.syncInternalState).toHaveBeenCalledWith(expect.stringContaining('"externalId":"pump-1"'));
  });

  it('offers a clear button only while the search box has text, and clearing resets the search', async () => {
    // Arrange
    const api = makeApi();
    vi.mocked(service.searchAssets).mockResolvedValue([{ ...PUMP, name: 'Pump 1' }]);
    renderApp({ connectToHostApp: makeConnectedFn(api) });
    const searchBox = await screen.findByRole('textbox', { name: 'Search assets' });
    expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument();

    // Act: type, search, then clear
    await userEvent.type(searchBox, 'pump');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByRole('button', { name: /Pump 1/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear search' }));

    // Assert
    expect(searchBox).toHaveValue('');
    expect(searchBox).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Pump 1/ })).not.toBeInTheDocument();
    expect(screen.getByText('Search for an asset flagged in your shift report.')).toBeInTheDocument();
    expect(api.syncInternalState).toHaveBeenLastCalledWith(expect.stringContaining('"query":""'));
  });

  it('clears typed text that was never searched without changing the synced state', async () => {
    const api = makeApi();
    renderApp({ connectToHostApp: makeConnectedFn(api) });
    const searchBox = await screen.findByRole('textbox', { name: 'Search assets' });

    await userEvent.type(searchBox, 'valve');
    await userEvent.click(screen.getByRole('button', { name: 'Clear search' }));

    expect(searchBox).toHaveValue('');
    expect(api.syncInternalState).not.toHaveBeenCalled();
  });

  it('restores the selected asset and tab from initial state', async () => {
    // Arrange
    vi.mocked(service.getAsset).mockResolvedValue({ ...PUMP, name: 'Pump 1' });
    vi.mocked(service.getActivities).mockResolvedValue({
      items: [{ space: 'sp', externalId: 'x1', name: 'Inspect pump' }],
      truncated: false,
    });
    const initialState = JSON.stringify({ query: 'pump', asset: PUMP, tab: 'activities', rangeDays: 7 });

    // Act
    renderApp({ connectToHostApp: () => Promise.resolve({ api: makeApi(), initialState }) });

    // Assert
    expect(await screen.findByText('Inspect pump')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Pump 1' })).toBeInTheDocument();
  });

  it('shows an error with retry when a section fails to load', async () => {
    vi.mocked(service.getAsset).mockResolvedValue({ ...PUMP, name: 'Pump 1' });
    vi.mocked(service.getTimeSeries).mockRejectedValue(new Error('boom'));
    const initialState = JSON.stringify({ query: '', asset: PUMP, tab: 'timeseries', rangeDays: 7 });

    renderApp({ connectToHostApp: () => Promise.resolve({ api: makeApi(), initialState }) });

    expect(await screen.findByText('Could not load time series.')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument());
  });

  it('opens a file preview from the Files tab, syncs it, and returns to the list', async () => {
    // Arrange
    const api = makeApi();
    vi.mocked(service.getAsset).mockResolvedValue({ ...PUMP, name: 'Pump 1' });
    vi.mocked(service.getFiles).mockResolvedValue({
      items: [{ space: 'sp', externalId: 'f1', name: 'pump-pid.pdf', mimeType: 'application/pdf' }],
      truncated: false,
    });
    const initialState = JSON.stringify({ query: '', asset: PUMP, tab: 'files', rangeDays: 7 });
    renderApp({ connectToHostApp: () => Promise.resolve({ api, initialState }) });

    // Act
    await userEvent.click(await screen.findByRole('button', { name: /pump-pid\.pdf/ }));

    // Assert
    expect(await screen.findByTestId('file-viewer')).toHaveTextContent('sp/f1');
    expect(api.syncInternalState).toHaveBeenCalledWith(expect.stringContaining('"file":{"space":"sp","externalId":"f1"}'));

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Back to files' }));

    // Assert
    expect(await screen.findByRole('button', { name: /pump-pid\.pdf/ })).toBeInTheDocument();
    expect(screen.queryByTestId('file-viewer')).not.toBeInTheDocument();
  });

  it('restores an open file preview from initial state', async () => {
    vi.mocked(service.getAsset).mockResolvedValue({ ...PUMP, name: 'Pump 1' });
    const initialState = JSON.stringify({
      query: '',
      asset: PUMP,
      file: { space: 'sp', externalId: 'f9' },
      tab: 'files',
      rangeDays: 7,
    });

    renderApp({ connectToHostApp: () => Promise.resolve({ api: makeApi(), initialState }) });

    expect(await screen.findByTestId('file-viewer')).toHaveTextContent('sp/f9');
  });

  it('tells the user when a list was cut at the limit', async () => {
    vi.mocked(service.getAsset).mockResolvedValue({ ...PUMP, name: 'Pump 1' });
    vi.mocked(service.getActivities).mockResolvedValue({
      items: [{ space: 'sp', externalId: 'x1', name: 'Inspect pump' }],
      truncated: true,
    });
    const initialState = JSON.stringify({ query: '', asset: PUMP, tab: 'activities', rangeDays: 7 });

    renderApp({ connectToHostApp: () => Promise.resolve({ api: makeApi(), initialState }) });

    expect(await screen.findByText(/Showing the first 100 items/)).toBeInTheDocument();
  });

  it('moves down the hierarchy when a child asset is selected', async () => {
    // Arrange
    const api = makeApi();
    vi.mocked(service.getAsset).mockResolvedValue({ ...PUMP, name: 'Pump 1' });
    vi.mocked(service.getChildren).mockResolvedValue({
      items: [{ space: 'sp', externalId: 'bearing-1', name: 'Bearing 1' }],
      truncated: false,
    });
    const initialState = JSON.stringify({ query: '', asset: PUMP, tab: 'hierarchy', rangeDays: 7 });
    renderApp({ connectToHostApp: () => Promise.resolve({ api, initialState }) });

    // Act
    await userEvent.click(await screen.findByRole('button', { name: 'Bearing 1' }));

    // Assert
    await waitFor(() => expect(service.getAsset).toHaveBeenCalledWith({ space: 'sp', externalId: 'bearing-1' }));
    expect(api.syncInternalState).toHaveBeenCalledWith(expect.stringContaining('"externalId":"bearing-1"'));
  });

  it('moves up to the parent asset when the parent is selected', async () => {
    // Arrange
    const api = makeApi();
    const BEARING = { space: 'sp', externalId: 'bearing-1' };
    vi.mocked(service.getAsset).mockResolvedValue({ ...BEARING, name: 'Bearing 1', parent: PUMP });
    const initialState = JSON.stringify({ query: '', asset: BEARING, tab: 'hierarchy', rangeDays: 7 });
    renderApp({ connectToHostApp: () => Promise.resolve({ api, initialState }) });

    // Act
    await userEvent.click(await screen.findByRole('button', { name: 'Parent: pump-1' }));

    // Assert
    await waitFor(() => expect(service.getAsset).toHaveBeenCalledWith(PUMP));
    expect(api.syncInternalState).toHaveBeenCalledWith(expect.stringContaining('"externalId":"pump-1"'));
  });

  it('switches tab when a tab is selected and syncs it', async () => {
    const api = makeApi();
    vi.mocked(service.getAsset).mockResolvedValue({ ...PUMP, name: 'Pump 1' });
    vi.mocked(service.getActivities).mockResolvedValue({
      items: [{ space: 'sp', externalId: 'x1', name: 'Inspect pump' }],
      truncated: false,
    });
    const initialState = JSON.stringify({ query: '', asset: PUMP, tab: 'timeseries', rangeDays: 7 });
    renderApp({ connectToHostApp: () => Promise.resolve({ api, initialState }) });

    await userEvent.click(await screen.findByRole('tab', { name: 'Activities' }));

    expect(await screen.findByText('Inspect pump')).toBeInTheDocument();
    expect(api.syncInternalState).toHaveBeenCalledWith(expect.stringContaining('"tab":"activities"'));
  });

  it('shows activity times as given when they are missing or not dates', async () => {
    vi.mocked(service.getAsset).mockResolvedValue({ ...PUMP, name: 'Pump 1' });
    vi.mocked(service.getActivities).mockResolvedValue({
      items: [{ space: 'sp', externalId: 'x1', name: 'Inspect pump', startTime: 'not a date', description: 'Check seals' }],
      truncated: false,
    });
    const initialState = JSON.stringify({ query: '', asset: PUMP, tab: 'activities', rangeDays: 7 });

    renderApp({ connectToHostApp: () => Promise.resolve({ api: makeApi(), initialState }) });

    expect(await screen.findByText('not a date – –')).toBeInTheDocument();
    expect(screen.getByText('Check seals')).toBeInTheDocument();
  });

  it('says when the asset cannot be found', async () => {
    vi.mocked(service.getAsset).mockResolvedValue(null);
    const initialState = JSON.stringify({ query: '', asset: PUMP, tab: 'timeseries', rangeDays: 7 });

    renderApp({ connectToHostApp: () => Promise.resolve({ api: makeApi(), initialState }) });

    expect(await screen.findByText('Asset not found')).toBeInTheDocument();
  });

  it('shows asset badges and changes the trend range', async () => {
    // Arrange
    const api = makeApi();
    vi.mocked(service.getAsset).mockResolvedValue({
      ...PUMP,
      name: 'Pump 1',
      assetClass: { space: 'classes', externalId: 'pump' },
      type: { space: 'types', externalId: 'centrifugal-pump' },
      parent: { space: 'sp', externalId: 'unit-7' },
    });
    const initialState = JSON.stringify({ query: '', asset: PUMP, tab: 'timeseries', rangeDays: 7 });
    renderApp({ connectToHostApp: () => Promise.resolve({ api, initialState }) });
    expect(await screen.findByText('Parent: unit-7')).toBeInTheDocument();
    expect(screen.getByText('Class: pump')).toBeInTheDocument();
    expect(screen.getByText('Type: centrifugal-pump')).toBeInTheDocument();

    // Act
    await userEvent.click(screen.getByRole('button', { name: '30 days' }));

    // Assert
    expect(api.syncInternalState).toHaveBeenCalledWith(expect.stringContaining('"rangeDays":30'));
    expect(screen.getByRole('button', { name: '30 days' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('explains when a time series has no datapoints or no data in the window', async () => {
    // Arrange
    const empty = { space: 'sp', externalId: 't-empty', name: 'Empty series' };
    const stale = { space: 'sp', externalId: 't-stale', name: 'Stale series' };
    vi.mocked(service.getAsset).mockResolvedValue({ ...PUMP, name: 'Pump 1' });
    vi.mocked(service.getTimeSeries).mockResolvedValue({ items: [empty, stale], truncated: false });
    vi.mocked(service.getTrends).mockResolvedValue({
      [instanceKey(empty)]: { points: [] },
      [instanceKey(stale)]: { points: [], asOf: Date.UTC(2024, 0, 1) },
    });
    const initialState = JSON.stringify({ query: '', asset: PUMP, tab: 'timeseries', rangeDays: 7 });

    // Act
    renderApp({ connectToHostApp: () => Promise.resolve({ api: makeApi(), initialState }) });

    // Assert
    expect(await screen.findByText('No datapoints')).toBeInTheDocument();
    expect(await screen.findByText('No data in this window')).toBeInTheDocument();
  });

  it('only asks for trends of numeric series and says why text and state series have none', async () => {
    // Arrange
    const numeric = { space: 'sp', externalId: 't-num', name: 'Bearing temp', valueType: 'numeric' as const };
    const text = { space: 'sp', externalId: 't-text', name: 'Status text', valueType: 'string' as const };
    const state = { space: 'sp', externalId: 't-state', name: 'Valve state', valueType: 'state' as const };
    vi.mocked(service.getAsset).mockResolvedValue({ ...PUMP, name: 'Pump 1' });
    vi.mocked(service.getTimeSeries).mockResolvedValue({ items: [numeric, text, state], truncated: false });
    const initialState = JSON.stringify({ query: '', asset: PUMP, tab: 'timeseries', rangeDays: 7 });

    // Act
    renderApp({ connectToHostApp: () => Promise.resolve({ api: makeApi(), initialState }) });

    // Assert: one batched request with only the numeric series, so a text series cannot fail the batch
    await waitFor(() => expect(service.getTrends).toHaveBeenCalledWith([numeric], 7));
    expect(await screen.findByText('No trend for text values')).toBeInTheDocument();
    expect(screen.getByText('No trend for state values')).toBeInTheDocument();
  });

  it('shows the trend error with its message', async () => {
    const series = { space: 'sp', externalId: 't1', name: 'Bearing temp' };
    vi.mocked(service.getAsset).mockResolvedValue({ ...PUMP, name: 'Pump 1' });
    vi.mocked(service.getTimeSeries).mockResolvedValue({ items: [series], truncated: false });
    vi.mocked(service.getTrends).mockRejectedValue(new Error('no access to datapoints'));
    const initialState = JSON.stringify({ query: '', asset: PUMP, tab: 'timeseries', rangeDays: 7 });

    renderApp({ connectToHostApp: () => Promise.resolve({ api: makeApi(), initialState }) });

    expect(await screen.findByText('Trend unavailable: no access to datapoints')).toBeInTheDocument();
  });

  it('returns to the search when Back to search is pressed', async () => {
    vi.mocked(service.getAsset).mockResolvedValue({ ...PUMP, name: 'Pump 1' });
    const initialState = JSON.stringify({ query: '', asset: PUMP, tab: 'timeseries', rangeDays: 7 });
    renderApp({ connectToHostApp: () => Promise.resolve({ api: makeApi(), initialState }) });

    await userEvent.click(await screen.findByRole('button', { name: 'Back to search' }));

    expect(await screen.findByRole('textbox', { name: 'Search assets' })).toBeInTheDocument();
  });

  it('shows a recovery message instead of a blank page when rendering fails', async () => {
    // Arrange: a viewer that throws while rendering
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.mocked(service.getAsset).mockResolvedValue({ ...PUMP, name: 'Pump 1' });
    const initialState = JSON.stringify({
      query: '',
      asset: PUMP,
      file: { space: 'sp', externalId: 'f1' },
      tab: 'files',
      rangeDays: 7,
    });

    // Act
    renderApp({
      connectToHostApp: () => Promise.resolve({ api: makeApi(), initialState }),
      fileViewer: () => {
        throw new Error('viewer crashed');
      },
    });

    // Assert
    expect(await screen.findByRole('alert')).toHaveTextContent('viewer crashed');
    vi.restoreAllMocks();
  });

  function renderApp({
    fileViewer = renderFakeFileViewer,
    ...props
  }: ComponentProps<typeof App> & { fileViewer?: RenderFileViewer }) {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
      <QueryClientProvider client={queryClient}>
        <Asset360ViewModelContext.Provider value={{ useAssetDataService: () => service }}>
          <FileViewerContext.Provider value={fileViewer}>
            <App deps={makeDeps()} {...props} />
          </FileViewerContext.Provider>
        </Asset360ViewModelContext.Provider>
      </QueryClientProvider>
    );
  }
});

function renderFakeFileViewer(file: InstanceRef) {
  return <div data-testid="file-viewer">{`${file.space}/${file.externalId}`}</div>;
}

function makeApi(): AppApi {
  return {
    syncInternalState: vi.fn<HostAppAPI['syncInternalState']>(() => Promise.resolve(true)),
  };
}

function makeConnectedFn(api: AppApi = makeApi()) {
  return vi.fn(() => Promise.resolve({ api }));
}

function makeDeps(): AppDeps {
  return {
    connectToHostApp: vi.fn<AppDeps['connectToHostApp']>(() =>
      Promise.resolve({
        api: {
          getProject: vi.fn<HostAppAPI['getProject']>(() => Promise.resolve('publicdatacdm')),
          getBaseUrl: vi.fn<HostAppAPI['getBaseUrl']>(() => Promise.resolve('https://cognite.test')),
          getAccessToken: vi.fn<HostAppAPI['getAccessToken']>(() => Promise.resolve('test-token')),
          getAppId: vi.fn<HostAppAPI['getAppId']>(() => Promise.resolve('test-app-id')),
        } as Partial<HostAppAPI> as HostAppAPI,
      })
    ),
    createClient: vi.fn<AppDeps['createClient']>((config) => new CogniteClient(config)),
  };
}

function makeLoadingDeps(): AppDeps {
  return {
    connectToHostApp: vi.fn<AppDeps['connectToHostApp']>(() => new Promise<ConnectToHostAppResult>(() => undefined)),
    createClient: vi.fn<AppDeps['createClient']>((config) => new CogniteClient(config)),
  };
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
