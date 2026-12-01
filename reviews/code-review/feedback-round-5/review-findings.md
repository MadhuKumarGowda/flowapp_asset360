# Findings: Asset 360 (round 5)

Pulled `flows-review-checks` and `code-quality` from `cognitedata/builder-skills` with `npx @cognite/cli@latest apps skills pull --skill …` on 2026-12-01 before scoring. Searches were run with the ripgrep-based search tool and PowerShell (Bash `find` / `sort` are blocked on this machine). `code-quality` fix steps were not applied.

## Config inspected

- Coverage config file(s): `vitest.config.ts`
- Production paths excluded from coverage: none (excludes are `node_modules/`, `dist/`, `.claude/`, `.agents/`, `vitest.setup.ts`, `**/*.config.ts`, `**/*.d.ts`)
- Tests excluded from the test run: `.claude/**`, `.agents/**` (tooling folders only) plus Vitest defaults

## Searches

| Check | Hits (file:line or none) |
| ----- | ------------------------ |
| ErrorBoundary | src/components/AppErrorBoundary.tsx:10-17; used at src/App.tsx:77 |
| TODO / FIXME / HACK / XXX | none |
| useEffect (app code) | src/App.tsx:61 (cancel cleanup); others only in vendored src/cognite-file-viewer/ (CogniteFileViewer.tsx:50,188,286,312; useDocumentAnnotations.ts:227; useFileResolver.ts:47; useViewport.ts:209,230) |
| useQuery / loading / error | every data section renders through src/components/SectionBoundary.tsx (loading, error with Retry, empty) |
| coverage/test exclude | no production paths excluded |
| CDF Raw | none (2.6 N/A) |
| instances.list/query/search | src/services/CdfAssetDataService.ts:142 (search), :219 (query); vendored useDocumentAnnotations.ts:96 (query, annotations off). No `instances.list`. |
| QueuedTaskRunner / 429 | src/lib/queryRetry.ts:15-32 (429 / 5xx / network, 3 retries, exponential backoff with full jitter); no task runner; no `Retry-After` |
| any / as unknown as | none |
| vi.mock | src/cognite-file-viewer/CogniteFileViewer.test.tsx:13, src/components/CdfFileViewer.test.tsx:16,19 — all with justification comments |
| hooks/contexts dirs | `src/hooks/` and `src/contexts/` do not exist; DI contexts live in src/viewmodels/useAsset360ViewModel.ts:27, src/state/appStateContext.ts:14-15, src/components/fileViewerContext.ts:11 |
| lint / tsc | `npm run lint`: 0 problems · `npx tsc --noEmit`: clean |
| CogniteClient / DI / ViewModel | `new CogniteClient` only in src/App.test.tsx:399,406 (test deps); service class src/services/CdfAssetDataService.ts:138 implements `AssetDataService`; ViewModels in src/viewmodels/ |
| unused files / console.log | none / none |
| routes | none (single view) |
| components > 150 lines | app code: none (largest src/App.tsx 89 lines). Vendored: src/cognite-file-viewer/CogniteFileViewer.tsx 481, DocumentAnnotationOverlay.tsx 231 |
| coverage (full src scope) | 95.07% lines, 93.48% statements, 87.05% branches, 95.25% functions; 172/172 pass on re-run |
| test stability | src/App.test.tsx:131 failed once in the first full coverage run (`findByText` default 1 s timeout; DOM still showed "Loading asset details" skeletons); passed alone (20/20) and on a full coverage re-run (172/172) |
| package audit | **1 critical** (`cross-spawn` 7.0.6 via `eslint`, also reachable through `@cognite/aura`), 0 high, 0 moderate, 8 low |

## Must / should / nice

### Must fix

- [ ] Critical advisory GHSA-ghv9-86vm-4v8m in `cross-spawn` 7.0.6, pulled in by `eslint` 9.39.4 directly and through `@cognite/aura` 1.51086.0 (production tree). Patched in 7.1.0, inside the existing range — update the lockfile (`npm update cross-spawn`), then confirm `npm audit` shows 0 critical — package-lock.json — 1.3
  _Impact:_ A command-injection flaw on Windows sits in the app's install tree, and certification blocks on any critical advisory regardless of whether the code reaches the browser.

### Should fix

None.

Not counted: kebab-case file naming from `code-quality`. The project standard (`CLAUDE.md` §6) names files `*Service.ts` / `use*ViewModel.ts`, and project standards take precedence; the reasoning is recorded in SPEC.md. An external reviewer applying only `code-quality` may still raise it.

### Nice to fix

- [ ] Make the section-error test robust under load: give `findByText` a longer timeout or await the asset title first — src/App.test.tsx:131 — 1.4
- [ ] Confirm in the running app that the four views are populated in the project and that a real PDF renders in the Files tab (tests stub pdf.js) — src/services/CdfAssetDataService.ts, src/cognite-file-viewer/ — 1.1
- [ ] Search results are capped at 25 with no "showing first N" notice — src/services/CdfAssetDataService.ts:34, src/components/AssetSearch.tsx — 2.3
- [ ] `Retry-After` is not honoured and there is no explicit concurrency cap — src/lib/queryRetry.ts — 2.5
- [ ] Queries request all view properties (`['*']`) — src/services/CdfAssetDataService.ts — 2.2
- [ ] Custom pieces outside Aura: plain page shell, SVG sparkline, token-based border class on `InputGroup` — src/components/Asset360Page.tsx, TimeSeriesTrendRow.tsx, AssetSearch.tsx — 3.1
- [ ] Package updates: `@cognite/aura` 1.51410.0 (minor), `@cognite/sdk` 10.22, `@cognite/app-sdk` 0.11, `react-pdf` 11 with React 19, dev tooling majors; 8 low advisories via Aura's `katex` / `mermaid` — package.json — 1.3
- [ ] Trim unused vendored barrel exports; test touch gestures in `useViewport.ts` — src/cognite-file-viewer/ — 1.5 / 1.4
