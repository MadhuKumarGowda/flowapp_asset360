# Findings: Asset 360 (round 2)

Searches were run with the Grep tool and PowerShell because Bash is unreliable on this machine. Patterns are those in `flows-review-checks`; the pulled checks were identical to round 1.

## Config inspected

- Coverage config file(s): `vitest.config.ts`
- Production paths excluded from coverage: none. `coverage.exclude` = `node_modules/`, `dist/`, `.claude/`, `.agents/`, `vitest.setup.ts`, `**/*.config.ts`, `**/*.d.ts`.
- Tests excluded from the test run: `.claude/**`, `.agents/**` (tooling folders only).

## Searches

| Check | Hits (file:line or none) |
| ----- | ------------------------ |
| ErrorBoundary | src/components/AppErrorBoundary.tsx:10-17; used at src/App.tsx:77-81 |
| TODO / FIXME / HACK / XXX | none |
| useEffect (app code) | src/App.tsx:61 (has cancel cleanup). Others only in vendored src/cognite-file-viewer. |
| Loading / error / empty states | src/components/SectionBoundary.tsx (all data sections), src/components/TimeSeriesTrendRow.tsx, src/components/AppErrorBoundary.tsx |
| CDF Raw | none (2.6 is N/A) |
| instances.list / query / search | src/services/CdfAssetDataService.ts:138 (search), :215 (query); vendored useDocumentAnnotations.ts:96 (query, unused: annotations are off). **No `instances.list`.** |
| QueuedTaskRunner / 429 / backoff | src/lib/queryRetry.ts:15-32 (429 retry, exponential backoff with jitter, bounded). No task runner. |
| any / as any / as unknown as | none |
| vi.mock | src/cognite-file-viewer/CogniteFileViewer.test.tsx:13, src/components/CdfFileViewer.test.tsx:16,19. All have a justification comment. |
| createContext / useContext | src/viewmodels/useAsset360ViewModel.ts:27, src/state/appStateContext.ts:14-15, src/components/fileViewerContext.ts:11, FilesTab.tsx:13, useTrendViewModel.ts:14 |
| new CogniteClient / console.log | none in production; src/App.test.tsx:346,353 (test factory) |
| class *Service / interface | src/services/CdfAssetDataService.ts implements `AssetDataService`; created through a factory |
| pages with useQuery/SDK and no ViewModel | none |
| routes | none (single view) |
| lint | `npm run lint`: clean |
| tsc | `npx tsc --noEmit`: clean |
| production build | `npm run build`: passes |
| unused files | none. (`src/lib/utils.ts` is now used; the stray `fileViewerContext.tsx` is gone.) |
| components > 150 lines | none. Largest: AssetPanel.tsx 83, App.tsx 79, TimeSeriesTrendRow.tsx 78. (Vendored CogniteFileViewer.tsx is 423 lines.) |
| coverage (full src scope) | 95.01% lines, 93.39% statements, 86.43% branches, 95.19% functions. 168 tests pass. Only `src/main.tsx` is at 0% (allowed). |
| package audit | 0 critical, 0 high, 0 moderate, 4 low. See `review-packages.md`. |

## Must / should / nice

### Must fix

None.

### Should fix

- [ ] **`react-pdf` is 2 major versions behind** (9.2.1; latest 11.1.0) in `dependencies`. Version 11 needs React 19, which the app (Flows template) does not use, so the plan is `react-pdf@^10.5.0` (supports React 18, 1 major behind). The plan is recorded in TASKS.md (T022). — package.json:34 — 1.3
- [ ] **`@cognite/aura` was downgraded from `^1.46104.0` to `^0.3.5`** (latest 1.51086.0), apparently by `npm audit fix`. The project standard in `CLAUDE.md` is to keep Aura on its latest version. Restore with `npm install @cognite/aura@latest` and re-check the audit. — package.json:27 — 1.3 / 3.1
- [ ] Confirm the CDM property names for asset details, children, activities and files against `publicdatacdm`. Time series listing is confirmed by real use (series from `valhall-tags` loaded); the other four are not (TASKS T010) — src/services/CdfAssetDataService.ts — 1.1
- [ ] Naming: component and hook files are PascalCase / camelCase; `code-quality` Step 7 expects kebab-case. Recorded as an accepted exception in SPEC.md (follows the Flows template and `CLAUDE.md`), but it is still a miss against the review's convention — src/components/*, src/viewmodels/* — code-quality

### Nice to fix

- [ ] Search results are capped at 25 with no "showing first N" notice (lists use `TruncationNotice`) — src/services/CdfAssetDataService.ts:34, src/components/AssetSearch.tsx — 2.3
- [ ] `Retry-After` is not honoured and there is no explicit concurrency cap. Batching keeps datapoint requests sequential, so the practical risk is low — src/lib/queryRetry.ts — 2.5
- [ ] Queries request all view properties (`properties: ['*']`); select only the fields shown — src/services/CdfAssetDataService.ts:224 — 2.2
- [ ] A few custom pieces outside Aura: plain `<main>` / `<h1>` in the page shell, the SVG sparkline — src/components/Asset360Page.tsx, src/components/TimeSeriesTrendRow.tsx — 3.1
- [ ] Non-critical package updates: `@cognite/app-sdk` 0.9.0 → 0.11.x, `react` 18 → 19, dev tooling majors (eslint, vite, typescript, vitest 5, `@types/react`) and the 4 low advisories that arrive through Aura's `mermaid` / `katex` — package.json — 1.3
- [ ] Trim unused exports from the vendored barrel; touch-gesture code in `useViewport.ts` is untested — src/cognite-file-viewer/ — 1.5 / 1.4
