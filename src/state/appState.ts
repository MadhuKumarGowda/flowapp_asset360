import type { InstanceRef } from '../services/AssetDataService';

export const TABS = ['timeseries', 'activities', 'files', 'hierarchy'] as const;
export type Asset360Tab = (typeof TABS)[number];

export const RANGE_OPTIONS = [1, 7, 30] as const;
export type RangeDays = (typeof RANGE_OPTIONS)[number];

/** UI state that must survive a reload and be restored from a shared link. */
export type AppState = {
  query: string;
  asset?: InstanceRef;
  /** File open in the Files tab preview. */
  file?: InstanceRef;
  tab: Asset360Tab;
  rangeDays: RangeDays;
};

export const DEFAULT_APP_STATE: AppState = { query: '', tab: 'timeseries', rangeDays: 7 };

function isTab(value: unknown): value is Asset360Tab {
  return TABS.some((tab) => tab === value);
}

function isRange(value: unknown): value is RangeDays {
  return RANGE_OPTIONS.some((range) => range === value);
}

function isInstanceRef(value: unknown): value is InstanceRef {
  return (
    typeof value === 'object' &&
    value !== null &&
    'space' in value &&
    'externalId' in value &&
    typeof value.space === 'string' &&
    typeof value.externalId === 'string'
  );
}

/** Parses the `initialState` string from the host; invalid fields fall back to defaults. */
export function parseAppState(raw: string | undefined): AppState {
  if (!raw) return DEFAULT_APP_STATE;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return DEFAULT_APP_STATE;
  }
  if (typeof parsed !== 'object' || parsed === null) return DEFAULT_APP_STATE;

  const query = 'query' in parsed && typeof parsed.query === 'string' ? parsed.query : DEFAULT_APP_STATE.query;
  const tab = 'tab' in parsed && isTab(parsed.tab) ? parsed.tab : DEFAULT_APP_STATE.tab;
  const rangeDays = 'rangeDays' in parsed && isRange(parsed.rangeDays) ? parsed.rangeDays : DEFAULT_APP_STATE.rangeDays;
  const asset = 'asset' in parsed && isInstanceRef(parsed.asset) ? parsed.asset : undefined;

  const file = 'file' in parsed && isInstanceRef(parsed.file) ? parsed.file : undefined;

  return {
    query,
    tab,
    rangeDays,
    ...(asset ? { asset: { space: asset.space, externalId: asset.externalId } } : {}),
    ...(file ? { file: { space: file.space, externalId: file.externalId } } : {}),
  };
}

export function serializeAppState(state: AppState): string {
  return JSON.stringify(state);
}
