import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import type { AppState } from './appState';
import { AppStateContext, HostSyncContext, type AppStateStorage, type HostSync } from './appStateContext';

export type { AppStateStorage, HostSync } from './appStateContext';

type AppStateProviderProps = {
  initialState: AppState;
  hostSync: HostSync | null;
  children: ReactNode;
};

/** Shared storage layer for host-synced UI state. Rendered once near the root. */
export function AppStateProvider({ initialState, hostSync, children }: AppStateProviderProps) {
  const [state, setState] = useState<AppState>(initialState);
  const storage = useMemo<AppStateStorage>(() => ({ state, setState }), [state]);

  return (
    <HostSyncContext.Provider value={hostSync}>
      <AppStateContext.Provider value={storage}>{children}</AppStateContext.Provider>
    </HostSyncContext.Provider>
  );
}
