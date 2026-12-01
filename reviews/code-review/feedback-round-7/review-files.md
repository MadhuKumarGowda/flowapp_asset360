# File inventory: Asset 360 (round 7)

Legend: ✓ good · ~ partial · ✗ missing · n/a not applicable. Changes since round 6 are marked **changed**.

Reviewed commit `dde3a1d` with a clean working tree. Since `ef97d9f` (the code round 6 reviewed), the source changes are `src/components/AssetPanel.tsx` and `src/App.test.tsx`. `SPEC.md` gained one acceptance scenario, and the design review round 1 report was added. The unused-file and size hunts were re-run over all 37 production files.

## Production and config files

| File | Structure | Quality | Patterns | Tests | Notes |
| ---- | --------- | ------- | -------- | ----- | ----- |
| src/main.tsx | ✓ | ✓ | n/a | n/a | Bootstrap (allowed coverage exclusion). |
| src/App.tsx | ✓ | ✓ | ✓ | ✓ | `AppErrorBoundary` around the view; `useEffect` has a cancel cleanup. |
| src/components/AppErrorBoundary.tsx, Asset360Page.tsx | ✓ | ✓ | ✓ | ✓ | |
| src/components/AssetPanel.tsx | ✓ | ✓ | ✓ | ✓ | **changed:** the parent is now an Aura outline `Button` (`ParentButton`, up-arrow icon, text "Parent: …") that calls the ViewModel's `selectAsset`. Presentational only, so no new state. 104 lines; 100% lines covered. |
| src/components/AssetSearch.tsx | ✓ | ✓ | ✓ | ✓ | |
| src/components/TimeSeriesTab.tsx, TimeSeriesTrendRow.tsx | ✓ | ✓ | ✓ | ✓ | |
| src/components/ActivitiesTab.tsx, FilesTab.tsx, HierarchyTab.tsx, ListRowButton.tsx, TruncationNotice.tsx, SectionBoundary.tsx | ✓ | ✓ | ✓ | ✓ | |
| src/components/CdfFileViewer.tsx, fileViewerContext.ts | ✓ | ✓ | ✓ | ✓ | |
| src/lib/sparkline.ts, queryRetry.ts, utils.ts | ✓ | ✓ | ✓ | ✓ | |
| src/services/AssetDataService.ts | ✓ | ✓ | ✓ | n/a | Interface and types only. |
| src/services/CdfAssetDataService.ts | ✓ | ✓ | ✓ | ✓ | `getFiles` filters `CogniteFile.assets` with `containsAny` (correct per CDM); the design walkthrough found no files linked this way in the project. |
| src/services/instanceProperties.ts | ✓ | ✓ | ✓ | ✓ | |
| src/state/appState.ts, appStateContext.ts, AppStateProvider.tsx | ✓ | ✓ | ✓ | ✓ | |
| src/viewmodels/useAsset360ViewModel.ts, useTrendViewModel.ts | ✓ | ✓ | ✓ | ✓ | |
| src/__mocks__/cogniteClient.ts | ✓ | ✓ | n/a | n/a | |
| vite.config.ts, vitest.config.ts, vitest.setup.ts, eslint.config.mjs | ✓ | ✓ | n/a | n/a | No production paths excluded from coverage. |
| package-lock.json | ✓ | ✓ | n/a | n/a | Committed with `cross-spawn` 7.1.2. |

## Vendored third-party code (from the `integrate-file-viewer` skill)

| File | Structure | Quality | Patterns | Tests | Notes |
| ---- | --------- | ------- | -------- | ----- | ----- |
| src/cognite-file-viewer/CogniteFileViewer.tsx | ✓ | ~ | ~ | ✓ | 481 lines (vendored); inline default fallbacks use `#666` / `#c00`; content image has `alt=""`. |
| src/cognite-file-viewer/DocumentAnnotationOverlay.tsx, fileResolution.ts, mimeTypes.ts | ✓ | ✓ | ✓ | ✓ | Overlay 231 lines; annotations are off. |
| src/cognite-file-viewer/useDocumentAnnotations.ts, useFileResolver.ts, useViewport.ts | ✓ | ✓ | ~ | ✓ | Touch gestures in `useViewport` untested. |
| src/cognite-file-viewer/types.ts, index.ts | ✓ | ✓ | n/a | n/a | Barrel has unused exports. |

## Test files (17)

173 tests (one added: "moves up to the parent asset when the parent is selected", src/App.test.tsx:208), all passing.
