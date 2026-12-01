# File inventory: Asset 360 (round 5)

Legend: ✓ good · ~ partial · ✗ missing · n/a not applicable.

No file under `src/`, and none of `package.json`, `vite.config.ts`, `vitest.config.ts`, `eslint.config.mjs` or `index.html`, changed after the round 4 report (2026-11-27 17:42). The inventory is the round 4 set, re-checked: every production `.ts`/`.tsx` file is listed, the largest app components were re-read (`Asset360Page`, `AssetSearch`, `AssetPanel`, `SectionBoundary`, `TimeSeriesTab`, `TimeSeriesTrendRow`, `ListRowButton`, `FilesTab`, `HierarchyTab`, `ActivitiesTab`, `CdfFileViewer`, `App`, `queryRetry`), and the unused-file and size hunts were re-run over all 37 production files.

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

## Vendored third-party code (from the `integrate-file-viewer` skill)

| File | Structure | Quality | Patterns | Tests | Notes |
| ---- | --------- | ------- | -------- | ----- | ----- |
| src/cognite-file-viewer/CogniteFileViewer.tsx | ✓ | ~ | ~ | ✓ | 481 lines (vendored); inline default fallbacks use `#666` / `#c00` but the app passes its own Aura renderers. PDF engine stubbed in tests. |
| src/cognite-file-viewer/DocumentAnnotationOverlay.tsx, fileResolution.ts, mimeTypes.ts | ✓ | ✓ | ✓ | ✓ | Overlay 231 lines; annotations are off in this app. |
| src/cognite-file-viewer/useDocumentAnnotations.ts, useFileResolver.ts, useViewport.ts | ✓ | ✓ | ~ | ✓ | Touch gestures in `useViewport` untested. |
| src/cognite-file-viewer/types.ts, index.ts | ✓ | ✓ | n/a | n/a | Barrel has unused exports. |

## Test files (17)

Same set as round 4; 172 tests. `src/App.test.tsx` "shows an error with retry when a section fails to load" failed once in the first full coverage run (default 1 s `findByText` timeout while the run was heavily loaded) and passed on two re-runs.
