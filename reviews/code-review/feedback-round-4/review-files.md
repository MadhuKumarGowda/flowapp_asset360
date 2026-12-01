# File inventory: Asset 360 (round 4)

Legend: ✓ good · ~ partial · ✗ missing · n/a not applicable. Changes since round 3 are marked **changed**.

## Production and config files

| File | Structure | Quality | Patterns | Tests | Notes |
| ---- | --------- | ------- | -------- | ----- | ----- |
| src/main.tsx | ✓ | ✓ | n/a | n/a | Bootstrap (allowed coverage exclusion). |
| src/App.tsx | ✓ | ✓ | ✓ | ✓ | `AppErrorBoundary` around the view. |
| src/components/AppErrorBoundary.tsx, Asset360Page.tsx | ✓ | ✓ | ✓ | ✓ | |
| src/components/AssetPanel.tsx | ✓ | ✓ | ✓ | ✓ | **changed:** class and type badges read the direct relations (`Class: …`, `Type: …`). 83 lines. |
| src/components/AssetSearch.tsx | ✓ | ✓ | ✓ | ✓ | Aura `InputGroup` with clear button. 81 lines. |
| src/components/TimeSeriesTab.tsx | ✓ | ✓ | ✓ | ✓ | **changed:** requests trends for numeric series only. |
| src/components/TimeSeriesTrendRow.tsx | ✓ | ✓ | ✓ | ✓ | **changed:** "No trend for text / state values". 85 lines. |
| src/components/ActivitiesTab.tsx, FilesTab.tsx, HierarchyTab.tsx, ListRowButton.tsx, TruncationNotice.tsx, SectionBoundary.tsx | ✓ | ✓ | ✓ | ✓ | |
| src/components/CdfFileViewer.tsx, fileViewerContext.ts | ✓ | ✓ | ✓ | ✓ | |
| src/lib/sparkline.ts, queryRetry.ts, utils.ts | ✓ | ✓ | ✓ | ✓ | |
| src/services/AssetDataService.ts | ✓ | ✓ | ✓ | n/a | **changed:** `assetClass` / `type` as `InstanceRef`; `TimeSeriesValueType`, `hasNumericTrend`. |
| src/services/CdfAssetDataService.ts | ✓ | ✓ | ✓ | ✓ | **changed:** reads direct relations and the series `type`. |
| src/services/instanceProperties.ts | ✓ | ✓ | ✓ | ✓ | |
| src/state/appState.ts, appStateContext.ts, AppStateProvider.tsx | ✓ | ✓ | ✓ | ✓ | |
| src/viewmodels/useAsset360ViewModel.ts, useTrendViewModel.ts | ✓ | ✓ | ✓ | ✓ | |
| src/__mocks__/cogniteClient.ts | ✓ | ✓ | n/a | n/a | Shared SDK test double. |
| vite.config.ts, vitest.config.ts, vitest.setup.ts, eslint.config.mjs | ✓ | ✓ | n/a | n/a | No production paths excluded from coverage. |

## Vendored third-party code (from the `integrate-file-viewer` skill)

| File | Structure | Quality | Patterns | Tests | Notes |
| ---- | --------- | ------- | -------- | ----- | ----- |
| src/cognite-file-viewer/CogniteFileViewer.tsx | ✓ | ~ | ~ | ✓ | **changed:** type import moved to `react-pdf/dist/shared/types.js` for react-pdf 10. PDF engine stubbed in tests. |
| src/cognite-file-viewer/DocumentAnnotationOverlay.tsx, fileResolution.ts, mimeTypes.ts | ✓ | ✓ | ✓ | ✓ | |
| src/cognite-file-viewer/useDocumentAnnotations.ts, useFileResolver.ts, useViewport.ts | ✓ | ✓ | ~ | ✓ | Touch gestures in `useViewport` untested. |
| src/cognite-file-viewer/types.ts, index.ts | ✓ | ✓ | n/a | n/a | Barrel has unused exports. |

## Test files (17)

Same set as round 3; 172 tests (two added: series value type, numeric-only trend request).
