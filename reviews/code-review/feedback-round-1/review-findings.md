# Findings: Asset 360 (round 1)

Searches were run with the Grep tool and PowerShell because Bash is unreliable on this machine. Patterns are the ones in `flows-review-checks`.

## Config inspected

- Coverage config file(s): `vitest.config.ts` (no `vite.config.ts` test block)
- Production paths excluded from coverage: none. `coverage.exclude` = `node_modules/`, `dist/`, `.claude/`, `.agents/`, `vitest.setup.ts`, `**/*.config.ts`, `**/*.d.ts`. No `coverage.include`, so all of `src/` is measured once files are loaded.
- Tests excluded from the test run: `.claude/**`, `.agents/**` (tooling folders only)

## Searches

| Check | Hits (file:line or none) |
| ----- | ------------------------ |
| ErrorBoundary / componentDidCatch | none |
| TODO / FIXME / HACK / XXX | none |
| useEffect (app code) | src/App.tsx:60 (has cancel cleanup). Others only in vendored src/cognite-file-viewer. |
| useQuery / loading / error states | src/viewmodels/useAsset360ViewModel.ts:79-104, src/viewmodels/useTrendViewModel.ts:15; states rendered by src/components/SectionBoundary.tsx |
| CDF Raw | none (2.6 is N/A) |
| instances.list / query / search | src/services/CdfAssetDataService.ts:125 (search), :135, :151, :161, :171, :182 (list ×5); vendored src/cognite-file-viewer/useDocumentAnnotations.ts:96 (query) |
| QueuedTaskRunner / 429 / backoff | none |
| any / as any / as unknown as | none |
| vi.mock | none (`vi.mocked` only, which is the typed accessor) |
| createContext / useContext | src/viewmodels/useAsset360ViewModel.ts:26, src/state/appStateContext.ts:14-15, src/components/fileViewerContext.ts:11, src/components/AssetPanel.tsx:33 |
| hooks importing deps directly | src/viewmodels use context for the data service; no `src/hooks/` folder |
| new CogniteClient / createCogniteClient | none in production. src/App.test.tsx:174,181 (test factory) |
| class *Service / interface | src/services/CdfAssetDataService.ts:121 implements `AssetDataService` (not exported; factory used) |
| pages with useQuery/SDK and no ViewModel | none |
| console.log / debug | none |
| routes | none (single view, no router) |
| lint | `npm run lint`: clean |
| tsc | `npx tsc --noEmit`: clean |
| unused files | src/lib/utils.ts (imported nowhere). Also src/components/fileViewerContext.tsx is an empty stub (not caught by the basename search because `fileViewerContext.ts` shares its name). |
| components > 150 lines | src/components/AssetPanel.tsx (199). Tests: src/App.test.tsx (162). Vendored: CogniteFileViewer.tsx (479, excluded from app-level review of size) |
| coverage (full src scope) | 30.51% lines. See `code-review-report.md` |
| package audit | 1 critical, 2 high, 4 moderate, 8 low. See `review-packages.md` |

## Must / should / nice

### Must fix

- [ ] Critical and high advisories in the dependency tree: `tar` (critical, via optional `canvas` ← `pdfjs-dist` ← `react-pdf`, in `package-lock.json`) and `happy-dom` (high, devDependency) — package.json / package-lock.json — 1.3
- [ ] `react-pdf` is 2 major versions behind (9.1.1; latest 11.1.0) as a production dependency — package.json:34 — 1.3
- [ ] Full-scope line coverage is 30.51%, below the 80% gate. Vendored `src/cognite-file-viewer/*` is ~1,300 lines at 0%; `CdfFileViewer.tsx` 25%; `AssetPanel.tsx` 68% — src/cognite-file-viewer/, src/components/CdfFileViewer.tsx, src/components/AssetPanel.tsx — 1.4
- [ ] Unused files: `src/lib/utils.ts` (never imported) and the empty stub `src/components/fileViewerContext.tsx` — 1.5
- [ ] N+1 and eager loading of CDF reads: every time series row issues two requests (latest datapoint, then aggregates), up to 100 rows, and six queries fire on asset selection even if their tabs are never opened — src/components/TimeSeriesTrendRow.tsx:15, src/services/CdfAssetDataService.ts:191, src/viewmodels/useAsset360ViewModel.ts:79-104 — 2.3

### Should fix

- [ ] No ErrorBoundary anywhere; a render error blanks the app — src/main.tsx / src/App.tsx — 1.1
- [ ] CDM property names and the asset-to-series link are assumed, not verified against `publicdatacdm` (TASKS T010) — src/services/CdfAssetDataService.ts — 1.1
- [ ] `AssetPanel.tsx` is 199 lines with four tab bodies inline; extract one component per tab — src/components/AssetPanel.tsx — 1.6 / code-quality
- [ ] Read paths use `instances.list` ×5; asset + children, time series, activities and files could be one `instances.query` — src/services/CdfAssetDataService.ts:135-182 — 2.1
- [ ] No concurrency cap and no 429 handling. TanStack Query's default retry (3, exponential, no jitter) is the only backoff, and it also retries non-retryable 4xx errors — src/main.tsx:9, src/services/CdfAssetDataService.ts — 2.5
- [ ] Lists are capped (100 / 25) with no cursor, so large result sets are silently truncated — src/services/CdfAssetDataService.ts:34-35 — 2.3
- [ ] Naming: component and hook files are PascalCase / camelCase; `code-quality` expects kebab-case file names (the Flows template itself uses `App.tsx`) — src/components/*, src/viewmodels/* — code-quality Step 7
- [ ] Custom controls where Aura primitives exist (plain `<button>` list rows) and hardcoded colours in the vendored viewer fallbacks (`#666`, `#c00`) — src/components/AssetSearch.tsx:42, src/components/AssetPanel.tsx, src/cognite-file-viewer/CogniteFileViewer.tsx:23-37 — 3.1

### Nice to fix

- [ ] Non-critical package updates: `@cognite/app-sdk` 0.9.0 → 0.11.x, `vitest`/`@vitest/*` 4.1.10 → 4.1.12 (moderate advisories), `react` 18 → 19 (1 major), eslint/vite/typescript majors (dev) — package.json
- [ ] Vendored barrel `src/cognite-file-viewer/index.ts` exports many symbols the app never uses (annotation overlay helpers, cache clearers)
- [ ] `QueryClient` in src/main.tsx could set `retry` to skip 4xx and add jitter (overlaps the 2.5 Should item)
