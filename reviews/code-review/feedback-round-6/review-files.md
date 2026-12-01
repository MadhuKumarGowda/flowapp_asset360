# File inventory: Asset 360 (round 6)

Legend: ✓ good · ~ partial · ✗ missing · n/a not applicable.

Since the round 5 report (2026-12-01 11:57), the only changed file among `src/**`, `package.json`, `package-lock.json`, `vite.config.ts`, `vitest.config.ts`, `eslint.config.mjs` and `index.html` is **`package-lock.json`**. Its `cross-spawn` entry moved 7.0.6 → 7.1.2 (lines 4793–4795; same dependencies and engines). The unused-file and size hunts were re-run over all 37 production files.

## Production and config files

| File | Structure | Quality | Patterns | Tests | Notes |
| ---- | --------- | ------- | -------- | ----- | ----- |
| src/main.tsx | ✓ | ✓ | n/a | n/a | Bootstrap (allowed coverage exclusion). Creates the QueryClient with bounded retry. |
| src/App.tsx | ✓ | ✓ | ✓ | ✓ | `AppErrorBoundary` around the view; `useEffect` has a cancel cleanup. 89 lines. |
| src/components/AppErrorBoundary.tsx, Asset360Page.tsx | ✓ | ✓ | ✓ | ✓ | |
| src/components/AssetPanel.tsx | ✓ | ✓ | ✓ | ✓ | Aura Card, Tabs, Badge. 91 lines. |
| src/components/AssetSearch.tsx | ✓ | ✓ | ✓ | ✓ | Aura `InputGroup` with labelled clear button. 88 lines. |
| src/components/TimeSeriesTab.tsx, TimeSeriesTrendRow.tsx | ✓ | ✓ | ✓ | ✓ | Numeric-only trend batch; `aria-pressed` range toggles. |
| src/components/ActivitiesTab.tsx, FilesTab.tsx, HierarchyTab.tsx, ListRowButton.tsx, TruncationNotice.tsx, SectionBoundary.tsx | ✓ | ✓ | ✓ | ✓ | Shared loading / error-with-retry / empty states. |
| src/components/CdfFileViewer.tsx, fileViewerContext.ts | ✓ | ✓ | ✓ | ✓ | Viewer lazy-loaded; injected through context. |
| src/lib/sparkline.ts, queryRetry.ts, utils.ts | ✓ | ✓ | ✓ | ✓ | |
| src/services/AssetDataService.ts | ✓ | ✓ | ✓ | n/a | Interface and types only. |
| src/services/CdfAssetDataService.ts | ✓ | ✓ | ✓ | ✓ | Implements `AssetDataService`; `instances.search` / `instances.query`. |
| src/services/instanceProperties.ts | ✓ | ✓ | ✓ | ✓ | |
| src/state/appState.ts, appStateContext.ts, AppStateProvider.tsx | ✓ | ✓ | ✓ | ✓ | Host-synced state. |
| src/viewmodels/useAsset360ViewModel.ts, useTrendViewModel.ts | ✓ | ✓ | ✓ | ✓ | Stateless; deps from context. |
| src/__mocks__/cogniteClient.ts | ✓ | ✓ | n/a | n/a | Shared SDK test double. |
| vite.config.ts, vitest.config.ts, vitest.setup.ts, eslint.config.mjs | ✓ | ✓ | n/a | n/a | No production paths excluded from coverage. |
| package-lock.json | ✓ | ✓ | n/a | n/a | **changed:** `cross-spawn` 7.1.2. Local `node_modules` still holds 7.0.6 (OneDrive blocked the reinstall). |

## Vendored third-party code (from the `integrate-file-viewer` skill)

| File | Structure | Quality | Patterns | Tests | Notes |
| ---- | --------- | ------- | -------- | ----- | ----- |
| src/cognite-file-viewer/CogniteFileViewer.tsx | ✓ | ~ | ~ | ✓ | 481 lines (vendored); inline default fallbacks use `#666` / `#c00` but the app passes its own Aura renderers. PDF engine stubbed in tests. |
| src/cognite-file-viewer/DocumentAnnotationOverlay.tsx, fileResolution.ts, mimeTypes.ts | ✓ | ✓ | ✓ | ✓ | Overlay 231 lines; annotations are off in this app. |
| src/cognite-file-viewer/useDocumentAnnotations.ts, useFileResolver.ts, useViewport.ts | ✓ | ✓ | ~ | ✓ | Touch gestures in `useViewport` untested. |
| src/cognite-file-viewer/types.ts, index.ts | ✓ | ✓ | n/a | n/a | Barrel has unused exports. |

## Test files (17)

Same set as round 5; 172 tests, all passing in this run.
