import type { HostAppAPI } from '@cognite/app-sdk';
import { createContext, useContext } from 'react';

import { DEFAULT_APP_STATE, type AppState } from './appState';

export type AppStateStorage = {
  state: AppState;
  setState: (next: AppState) => void;
};

/** Narrow slice of the host API used to persist UI state into the URL. */
export type HostSync = Pick<HostAppAPI, 'syncInternalState'>;

export const AppStateContext = createContext<AppStateStorage>({ state: DEFAULT_APP_STATE, setState: () => undefined });
export const HostSyncContext = createContext<HostSync | null>(null);

export function useAppStateStorage(): AppStateStorage {
  return useContext(AppStateContext);
}

export function useHostSync(): HostSync | null {
  return useContext(HostSyncContext);
}
