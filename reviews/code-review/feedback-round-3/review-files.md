# File inventory: Asset 360 (round 3)

Legend: ✓ good · ~ partial · ✗ missing · n/a not applicable. Changes since round 2 are marked **changed**.

## Production and config files

| File | Structure | Quality | Patterns | Tests | Notes |
| ---- | --------- | ------- | -------- | ----- | ----- |
| src/main.tsx | ✓ | ✓ | n/a | n/a | Bootstrap (allowed coverage exclusion); `createQueryClient()`. |
| src/App.tsx | ✓ | ✓ | ✓ | ✓ | Host connect with cleanup; `AppErrorBoundary`. |
| src/components/AppErrorBoundary.tsx | ✓ | ✓ | ✓ | ✓ | |
| src/components/Asset360Page.tsx | ✓ | ✓ | ✓ | ✓ | |
| src/components/AssetPanel.tsx | ✓ | ✓ | ✓ | ✓ | 83 lines. |
| src/components/AssetSearch.tsx | ✓ | ✓ | ✓ | ✓ | **changed:** Aura `InputGroup` with a visible border (`border-border-emphasized` token) and a clear (X) `InputGroupButton`; Search button uses the `secondary` variant. 81 lines. |
| src/components/TimeSeriesTab.tsx | ✓ | ✓ | ✓ | ✓ | **changed:** selected range uses the `secondary` variant. |
| src/components/ActivitiesTab.tsx, FilesTab.tsx, HierarchyTab.tsx | ✓ | ✓ | ✓ | ✓ | |
| src/components/ListRowButton.tsx, TruncationNotice.tsx, SectionBoundary.tsx, TimeSeriesTrendRow.tsx | ✓ | ✓ | ✓ | ✓ | |
| src/components/CdfFileViewer.tsx, fileViewerContext.ts | ✓ | ✓ | ✓ | ✓ | |
| src/lib/sparkline.ts, queryRetry.ts, utils.ts | ✓ | ✓ | ✓ | ✓ | |
| src/services/AssetDataService.ts | ✓ | ✓ | ✓ | n/a | Interface and types. |
| src/services/CdfAssetDataService.ts, instanceProperties.ts | ✓ | ✓ | ✓ | ✓ | `instances.query` / `instances.search`; batched trends. |
| src/state/appState.ts, appStateContext.ts, AppStateProvider.tsx | ✓ | ✓ | ✓ | ✓ | |
| src/viewmodels/useAsset360ViewModel.ts, useTrendViewModel.ts | ✓ | ✓ | ✓ | ✓ | Context DI; no `useState`. |
| src/__mocks__/cogniteClient.ts | ✓ | ✓ | n/a | n/a | Shared SDK test double. |
| vite.config.ts, vitest.config.ts, vitest.setup.ts, eslint.config.mjs | ✓ | ✓ | n/a | n/a | No production paths excluded from coverage. |

## Vendored third-party code (from the `integrate-file-viewer` skill)

| File | Structure | Quality | Patterns | Tests | Notes |
| ---- | --------- | ------- | -------- | ----- | ----- |
| src/cognite-file-viewer/CogniteFileViewer.tsx | ✓ | ~ | ~ | ✓ | 423 lines; PDF engine stubbed in tests. |
| src/cognite-file-viewer/DocumentAnnotationOverlay.tsx | ✓ | ✓ | ~ | ✓ | |
| src/cognite-file-viewer/fileResolution.ts, mimeTypes.ts | ✓ | ✓ | ✓ | ✓ | |
| src/cognite-file-viewer/useDocumentAnnotations.ts, useFileResolver.ts, useViewport.ts | ✓ | ✓ | ~ | ✓ | Touch gestures in `useViewport` untested. |
| src/cognite-file-viewer/types.ts, index.ts | ✓ | ✓ | n/a | n/a | Barrel has unused exports. |

## Test files (17)

Same set as round 2. `src/App.test.tsx` gained two tests for the clear button (170 tests in total).
