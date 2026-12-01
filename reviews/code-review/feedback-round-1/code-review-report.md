# Asset 360 — Flows code review

This document is the platform review for Asset 360, conducted as part of the Cognite Flows app certification process.

## Path to approval

This review found **5 must-fix item(s)** that block approval. Once the must-fix items are addressed, re-run `flows-code-review`.

### Reviewed commit
`f7e1b052ab682b1ea76df88ed53d02e82a7ac2d2`

Note: the app's code is not committed yet (the repository has only the initial commit). This review covers the working tree, including uncommitted changes.

## Checks performed

- Pulled `flows-review-checks` and `code-quality` from `cognitedata/builder-skills` with `npx @cognite/cli@latest apps skills pull` before scoring. `code-quality` fix steps were not applied.
- Read `vitest.config.ts`; no production files are excluded from coverage and no tests are excluded from the run.
- Ran every hunt in `flows-review-checks` Step 1 (results in `review-findings.md`), `npm run lint`, `npx tsc --noEmit`, `npm outdated`, `npm audit`, and `npx vitest run --coverage` over all of `src/`.
- Read every non-trivial production file (listed in `review-files.md`).

Bash was unreliable on this machine, so the searches were run with the Grep tool and PowerShell using the same patterns.

## Test coverage

- Framework: Vitest 4.1.10 with happy-dom. 7 test files, 53 tests, all passing.
- **Scope:** all `src/**/*.ts(x)`; nothing is excluded from coverage. (Vitest's default report omits files no test loads, so the full-scope run used `--coverage.include='src/**/*.{ts,tsx}'`.)
- Result at full scope: **30.51% lines**, 29.38% statements, 27.46% branches, 44.27% functions.
- Why it is low: the vendored `src/cognite-file-viewer/*` (~1,300 lines) has 0% coverage. App code outside it is much higher (services 100%, state ~100%, viewmodels ~96%, `App.tsx` 100%), with gaps in `src/components/AssetPanel.tsx` (68%) and `src/components/CdfFileViewer.tsx` (25%).
- Hard gate (≥ 80% over all of `src/` except tests, `vite-env.d.ts`, `main.tsx`): **not met**.

## Scores

| Area | Criterion | Score | Notes |
| ---- | --------- | ----- | ----- |
| User & customer | 1.1 Known bugs | 3/5 | No ErrorBoundary anywhere (src/main.tsx, src/App.tsx). Core flows show loading, error-with-retry and empty states (src/components/SectionBoundary.tsx), but the CDM property names are unverified against the project. |
| User & customer | 1.3 Packages | 2/5 | 1 critical and 2 high advisories in the tree (tar via optional canvas ← pdfjs-dist; happy-dom in devDependencies); `react-pdf` 9.1.1 is 2 majors behind (latest 11.1.0) in `dependencies`. See `review-packages.md`. |
| User & customer | 1.4 Tests & coverage | 2/5 | Honest full-scope line coverage is 30.51%, well below 80%, because the vendored file viewer has no tests. No production files are hidden by excludes. |
| User & customer | 1.5 Dead code | 2/5 | Unused `src/lib/utils.ts` and an empty stub `src/components/fileViewerContext.tsx`. Lint and `tsc` are clean and there is no production `any`. |
| User & customer | 1.6 Patterns & testability | 4/5 | DI through context (`Asset360ViewModelContext`, `FileViewerContext`, `AppStateProvider`), interface-based service with factory, ViewModel hooks hold no state, no `vi.mock`, no `as unknown as`. `AssetPanel.tsx` is 199 lines (inline tab bodies); vendored viewer imports its deps directly. |
| Cognite services | 2.1 DMS query patterns | 3/5 | Five read paths use `instances.list` (src/services/CdfAssetDataService.ts:135-182) where `instances.query` could combine them. Search uses `instances.search`. |
| Cognite services | 2.2 Server-side filter | 4/5 | All filtering is in the request (`equals`, `containsAny`, sort). Minor over-fetch: all view properties are returned. |
| Cognite services | 2.3 Limits & pages | 2/5 | Limits are explicit (100 / 25) but there are no cursors, so large sets truncate silently. Each time series row issues two datapoint requests (up to 100 rows), and six queries fire on asset selection regardless of the open tab. |
| Cognite services | 2.4 Call rate | 3/5 | Query caching (5 min stale time) helps, but trend requests are per row and not batched or debounced; range changes refetch every row. |
| Cognite services | 2.5 429 backoff | 3/5 | No concurrency cap or 429 handling. TanStack Query's default retry (3, exponential, no jitter) is the only backoff and also retries 4xx errors. |
| Cognite services | 2.6 CDF Raw | N/A | No Raw usage. |
| Brand | 3.1 Aura | 4/5 | Aura Button, Card, Tabs, Input, Alert, Skeleton, EmptyState and Badge used consistently. Plain `<button>` list rows, a custom SVG sparkline, and hardcoded colours in the vendored viewer fallbacks. Inputs and charts have accessible labels. |

## Must Fix

- [ ] **Critical and high advisories in the dependency tree.** `tar` (critical, 12 advisories) via optional `canvas` ← `pdfjs-dist` ← `react-pdf` (in `package-lock.json`); `happy-dom` 20.14.6 (high, devDependency). Upgrade `happy-dom` to 21.0.4 and `vitest` to 4.1.12, and remove or override the optional `canvas` → `tar` chain. — package.json, package-lock.json — 1.3
  _Impact:_ A vulnerable dependency in the supply chain can lead to arbitrary file overwrite on developer or CI machines, and a failed security scan blocks certification.
- [ ] **`react-pdf` is two major versions behind** (9.1.1 vs 11.1.0) in `dependencies`. Upgrade and re-check the PDF.js worker setup, or document an upgrade plan. — package.json:34 — 1.3
  _Impact:_ An out-of-date PDF renderer stops receiving fixes, and users opening untrusted PDFs in the Files tab are exposed to its parser bugs.
- [ ] **Full-scope line coverage is 30.51% (gate is 80%).** Add tests for the vendored viewer's logic (`mimeTypes.ts`, `fileResolution.ts`, `useViewport.ts` `computeBaseWidth`, `useFileResolver.ts`), cover `CdfFileViewer.tsx` and the remaining `AssetPanel.tsx` branches, or remove vendored parts the app does not use. Coverage excludes may not be used to hide them. — src/cognite-file-viewer/, src/components/CdfFileViewer.tsx, src/components/AssetPanel.tsx — 1.4
  _Impact:_ File preview, the one feature with no automated checks, can break silently when the SDK or PDF library changes.
- [ ] **Remove unused files.** `src/lib/utils.ts` is never imported, and `src/components/fileViewerContext.tsx` is an empty stub left over from a rename (the real file is `fileViewerContext.ts`). — src/lib/utils.ts, src/components/fileViewerContext.tsx — 1.5
  _Impact:_ Dead files confuse maintainers about which context file is real and add review and bundle noise.
- [ ] **Stop the N+1 and eager CDF reads.** Fetch trends for all visible series in one batched `retrieveLatest` and one batched `retrieve`, and load children, activities and files only when their tab is opened. — src/components/TimeSeriesTrendRow.tsx:15, src/services/CdfAssetDataService.ts:191, src/viewmodels/useAsset360ViewModel.ts:79-104 — 2.3
  _Impact:_ An asset with many series sends up to 200 datapoint requests on open, which slows the 360 view and risks throttling for every user of the project.

## Should Fix

- [ ] Add an ErrorBoundary around the app root so a render error shows a recovery message instead of a blank page — src/main.tsx, src/App.tsx — 1.1
- [ ] Verify the CDM property names and the asset-to-series link against `publicdatacdm` (TASKS T010) — src/services/CdfAssetDataService.ts — 1.1
- [ ] Split `AssetPanel.tsx` (199 lines) into one component per tab — src/components/AssetPanel.tsx — 1.6
- [ ] Replace the five `instances.list` read paths with `instances.query` where results can be combined — src/services/CdfAssetDataService.ts:135-182 — 2.1
- [ ] Add a concurrency cap and 429 handling with backoff and jitter; configure `QueryClient` to not retry 4xx errors — src/main.tsx:9, src/services/CdfAssetDataService.ts — 2.5
- [ ] Add cursor pagination (or a visible "showing first N" notice) for lists capped at 100 / 25 — src/services/CdfAssetDataService.ts:34-35 — 2.3
- [ ] Align file naming with `code-quality` Step 7 (kebab-case), or record the template's PascalCase convention as an accepted exception — src/components/*, src/viewmodels/* — code-quality
- [ ] Use Aura primitives for clickable list rows and replace hardcoded colours in the viewer fallbacks with tokens — src/components/AssetSearch.tsx, src/components/AssetPanel.tsx, src/cognite-file-viewer/CogniteFileViewer.tsx:23-37 — 3.1

## Nice Fix

- [ ] Non-critical package updates: `@cognite/app-sdk` 0.9.0 → 0.11.x, `react` 18 → 19, dev tooling majors (eslint, vite, typescript, `@types/react`) — package.json — 1.3
- [ ] Trim unused exports from the vendored barrel `src/cognite-file-viewer/index.ts` — 1.5
- [ ] Tune `QueryClient` retry options with jitter (overlaps the 2.5 Should item) — src/main.tsx

## Summary

- Must Fix open: 5
- Should Fix open: 8
- Nice Fix open: 3
