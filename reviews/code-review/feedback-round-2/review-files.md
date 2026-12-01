# File inventory: Asset 360 (round 2)

Legend: ✓ good · ~ partial · ✗ missing · n/a not applicable. `Tests` = has a matching `*.test.ts(x)` or is covered by one. Changes since round 1 are marked **new** or **changed**.

## Production and config files

| File | Structure | Quality | Patterns | Tests | Notes |
| ---- | --------- | ------- | -------- | ----- | ----- |
| src/main.tsx | ✓ | ✓ | n/a | n/a | Bootstrap (allowed coverage exclusion). **changed:** uses `createQueryClient()`. |
| src/App.tsx | ✓ | ✓ | ✓ | ✓ | **changed:** wraps the view in `AppErrorBoundary`. |
| src/components/AppErrorBoundary.tsx | ✓ | ✓ | ✓ | ✓ | **new.** Class boundary with Aura Alert and "Try again". |
| src/components/Asset360Page.tsx | ✓ | ✓ | ✓ | ✓ | 14 lines. |
| src/components/AssetPanel.tsx | ✓ | ✓ | ✓ | ✓ | **changed:** 199 → 83 lines; header and tab switcher only. |
| src/components/TimeSeriesTab.tsx | ✓ | ✓ | ✓ | ✓ | **new.** Range buttons and batched trends. |
| src/components/ActivitiesTab.tsx | ✓ | ✓ | ✓ | ✓ | **new.** |
| src/components/FilesTab.tsx | ✓ | ✓ | ✓ | ✓ | **new.** List and preview. |
| src/components/HierarchyTab.tsx | ✓ | ✓ | ✓ | ✓ | **new.** |
| src/components/ListRowButton.tsx | ✓ | ✓ | ✓ | ✓ | **new.** Aura ghost button; uses `cn` from `src/lib/utils.ts`. |
| src/components/TruncationNotice.tsx | ✓ | ✓ | ✓ | ✓ | **new.** "Showing the first 100 items". |
| src/components/AssetSearch.tsx | ✓ | ✓ | ✓ | ✓ | **changed:** results use `ListRowButton`. |
| src/components/SectionBoundary.tsx | ✓ | ✓ | ✓ | ✓ | Loading / error+retry / empty. |
| src/components/TimeSeriesTrendRow.tsx | ✓ | ✓ | ✓ | ✓ | **changed:** presentational; trends are passed in. |
| src/components/CdfFileViewer.tsx | ✓ | ✓ | ✓ | ✓ | **changed:** Aura loading/error/unsupported, annotations off. Tested with the viewer module stubbed. |
| src/components/fileViewerContext.ts | ✓ | ✓ | ✓ | ✓ | Injection point. The stray `.tsx` duplicate is gone. |
| src/lib/sparkline.ts | ✓ | ✓ | ✓ | ✓ | Pure. |
| src/lib/queryRetry.ts | ✓ | ✓ | ✓ | ✓ | **new.** Retry policy and `createQueryClient`. |
| src/lib/utils.ts | ✓ | ✓ | n/a | ✓ | Now used (`ListRowButton`). Exercised through its tests. |
| src/services/AssetDataService.ts | ✓ | ✓ | ✓ | n/a | **changed:** `ListResult`, `LIST_LIMIT`, `instanceKey`, `getTrends`, `getAsset` → `null`. |
| src/services/CdfAssetDataService.ts | ✓ | ✓ | ✓ | ✓ | **changed:** `instances.query`, truncation, batched trends. |
| src/services/instanceProperties.ts | ✓ | ✓ | ✓ | ✓ | |
| src/state/appState.ts | ✓ | ✓ | ✓ | ✓ | |
| src/state/appStateContext.ts | ✓ | ✓ | ✓ | ✓ | |
| src/state/AppStateProvider.tsx | ✓ | ✓ | ✓ | ✓ | |
| src/viewmodels/useAsset360ViewModel.ts | ✓ | ✓ | ✓ | ✓ | **changed:** per-tab loading. No `useState`. |
| src/viewmodels/useTrendViewModel.ts | ✓ | ✓ | ✓ | ✓ | **changed:** batched. |
| src/__mocks__/cogniteClient.ts | ✓ | ✓ | n/a | n/a | **new.** Shared SDK test double. |
| vite.config.ts, vitest.config.ts, vitest.setup.ts, eslint.config.mjs | ✓ | ✓ | n/a | n/a | No production paths excluded from coverage. `src/cognite-file-viewer` is excluded from lint only. |

## Vendored third-party code (from the `integrate-file-viewer` skill)

| File | Structure | Quality | Patterns | Tests | Notes |
| ---- | --------- | ------- | -------- | ----- | ----- |
| src/cognite-file-viewer/CogniteFileViewer.tsx | ✓ | ~ | ~ | ✓ | **changed:** 0% → ~94% lines (PDF engine stubbed). |
| src/cognite-file-viewer/DocumentAnnotationOverlay.tsx | ✓ | ✓ | ~ | ✓ | 100%. |
| src/cognite-file-viewer/fileResolution.ts | ✓ | ✓ | ✓ | ✓ | ~94%. |
| src/cognite-file-viewer/mimeTypes.ts | ✓ | ✓ | ✓ | ✓ | 100%. |
| src/cognite-file-viewer/types.ts | ✓ | ✓ | ✓ | n/a | Types. |
| src/cognite-file-viewer/useDocumentAnnotations.ts | ✓ | ✓ | ~ | ✓ | ~97%. |
| src/cognite-file-viewer/useFileResolver.ts | ✓ | ✓ | ~ | ✓ | 100% lines. |
| src/cognite-file-viewer/useViewport.ts | ✓ | ✓ | ~ | ✓ | ~82% (touch gestures untested). |
| src/cognite-file-viewer/index.ts | ✓ | ✓ | n/a | n/a | Barrel; several exports unused by the app. |

## Test files (17)

src/App.test.tsx, src/lib/sparkline.test.ts, src/lib/queryRetry.test.ts, src/services/CdfAssetDataService.test.ts, src/services/instanceProperties.test.ts, src/state/appState.test.ts, src/viewmodels/useAsset360ViewModel.test.tsx, src/viewmodels/useTrendViewModel.test.tsx, src/components/AppErrorBoundary.test.tsx, src/components/CdfFileViewer.test.tsx, and seven in src/cognite-file-viewer/ (`CogniteFileViewer`, `DocumentAnnotationOverlay`, `fileResolution`, `mimeTypes`, `useDocumentAnnotations`, `useFileResolver`, `useViewport`). All use injected fakes; `Partial<T> as T` appears only in SDK test doubles.
