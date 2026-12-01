# File inventory: Asset 360 (round 1)

Legend: ✓ good · ~ partial · ✗ missing · n/a not applicable. `Tests` = has a matching `*.test.ts(x)` or is covered by one.

## Production and config files

| File | Structure | Quality | Patterns | Tests | Notes |
| ---- | --------- | ------- | -------- | ----- | ----- |
| src/main.tsx | ✓ | ✓ | n/a | n/a | Bootstrap; allowed coverage exclusion. QueryClient has staleTime/gcTime, no retry config. |
| src/App.tsx | ✓ | ✓ | ✓ | ✓ | Host connect with cancel-on-unmount cleanup; seeds state from `initialState`. |
| src/components/Asset360Page.tsx | ✓ | ✓ | ✓ | ✓ | Chooses search vs panel. 14 lines. |
| src/components/AssetPanel.tsx | ~ | ✓ | ✓ | ~ | 199 lines; four tab bodies inline. No data fetching (ViewModel is used). 68% lines. |
| src/components/AssetSearch.tsx | ✓ | ✓ | ✓ | ✓ | Draft input local; submitted query host-synced. |
| src/components/SectionBoundary.tsx | ✓ | ✓ | ✓ | ✓ | Shared loading / error+retry / empty states. |
| src/components/TimeSeriesTrendRow.tsx | ✓ | ✓ | ✓ | ✓ | One trend request pair per row (see 2.3). |
| src/components/CdfFileViewer.tsx | ✓ | ✓ | ✓ | ✗ | Lazy wrapper around vendored viewer. 25% lines. Uses `useCogniteSdk` directly (injected one level up via context). |
| src/components/fileViewerContext.ts | ✓ | ✓ | ✓ | ~ | Injection point for the viewer. |
| src/components/fileViewerContext.tsx | ✗ | ✗ | n/a | n/a | Empty stub (`export {}`); superseded by `.ts`. Dead file. |
| src/lib/sparkline.ts | ✓ | ✓ | ✓ | ✓ | Pure function. |
| src/lib/utils.ts | ✗ | ✓ | n/a | ✗ | `cn()` helper from the template. Imported nowhere. Dead file. |
| src/services/AssetDataService.ts | ✓ | ✓ | ✓ | n/a | Interface and types. |
| src/services/CdfAssetDataService.ts | ✓ | ✓ | ✓ | ✓ | Class implements interface; factory export; narrow SDK slice. 5 × `instances.list`, 1 × `search`. No cursors. |
| src/services/instanceProperties.ts | ✓ | ✓ | ✓ | ✓ | Type-guard based parsers, no casts. |
| src/state/appState.ts | ✓ | ✓ | ✓ | ✓ | Parse/serialize with guards. |
| src/state/appStateContext.ts | ✓ | ✓ | ✓ | ~ | Contexts and hooks. |
| src/state/AppStateProvider.tsx | ✓ | ✓ | ✓ | ✓ | Shared state storage layer. |
| src/viewmodels/useAsset360ViewModel.ts | ✓ | ✓ | ✓ | ✓ | Context DI, no `useState`; six queries run as soon as an asset is selected. |
| src/viewmodels/useTrendViewModel.ts | ✓ | ✓ | ✓ | ✓ | Per-series trend query. |
| vite.config.ts | ✓ | ✓ | n/a | n/a | `optimizeDeps.exclude: ['pdfjs-dist']` added. |
| vitest.config.ts | ✓ | ✓ | n/a | n/a | No production paths excluded from coverage. |
| vitest.setup.ts | ✓ | ✓ | n/a | n/a | |
| eslint.config.mjs | ✓ | ✓ | n/a | n/a | Vendored `src/cognite-file-viewer` is excluded from lint. |

## Vendored third-party code (from the `integrate-file-viewer` skill)

| File | Structure | Quality | Patterns | Tests | Notes |
| ---- | --------- | ------- | -------- | ----- | ----- |
| src/cognite-file-viewer/CogniteFileViewer.tsx | ✓ | ~ | ~ | ✗ | 479 lines; hardcoded colours (`#666`, `#c00`); 0% coverage. |
| src/cognite-file-viewer/DocumentAnnotationOverlay.tsx | ✓ | ✓ | ~ | ✗ | Only used for annotations; 0%. |
| src/cognite-file-viewer/fileResolution.ts | ✓ | ✓ | ✓ | ✗ | Pure-ish logic around the SDK; 0%. |
| src/cognite-file-viewer/mimeTypes.ts | ✓ | ✓ | ✓ | ✗ | Pure functions; 0%. |
| src/cognite-file-viewer/types.ts | ✓ | ✓ | ✓ | n/a | Types only. |
| src/cognite-file-viewer/useDocumentAnnotations.ts | ✓ | ✓ | ~ | ✗ | 0%. |
| src/cognite-file-viewer/useFileResolver.ts | ✓ | ✓ | ~ | ✗ | 0%. |
| src/cognite-file-viewer/useViewport.ts | ✓ | ✓ | ~ | ✗ | 0%. |
| src/cognite-file-viewer/index.ts | ✓ | ✓ | n/a | n/a | Barrel; most exports unused by the app. |

## Test files

src/App.test.tsx, src/lib/sparkline.test.ts, src/services/CdfAssetDataService.test.ts, src/services/instanceProperties.test.ts, src/state/appState.test.ts, src/viewmodels/useAsset360ViewModel.test.tsx, src/viewmodels/useTrendViewModel.test.tsx. All use injected fakes and `Partial<T> as T` only for SDK mocks.
