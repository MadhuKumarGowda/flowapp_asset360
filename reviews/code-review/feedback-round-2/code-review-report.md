# Asset 360 — Flows code review

This document is the platform review for Asset 360, conducted as part of the Cognite Flows app certification process.

## Path to approval

This review found **0 must-fix item(s)** that block approval. Once the should-fix items are addressed, re-run `flows-code-review` to confirm.

### Reviewed commit
`f7e1b052ab682b1ea76df88ed53d02e82a7ac2d2`

Note: the app's code is not committed yet (the repository has only the initial commit). This review covers the working tree, including uncommitted changes.

## Checks performed

- Pulled `flows-review-checks` and `code-quality` from `cognitedata/builder-skills` with `npx @cognite/cli@latest apps skills pull` before scoring. The pulled files were identical to round 1. `code-quality` fix steps were not applied.
- Read `vitest.config.ts`: no production files excluded from coverage, no tests excluded from the run.
- Ran every hunt in `flows-review-checks` Step 1 (results in `review-findings.md`), `npm run lint`, `npx tsc --noEmit`, `npm run build`, `npm outdated`, `npm audit`, deprecation checks on flagged packages, and `npx vitest run --coverage` over all of `src/`.
- Read the changed and new production files (listed in `review-files.md`).

Bash was unreliable on this machine, so searches were run with the Grep tool and PowerShell using the same patterns.

## Changes since round 1

All five round-1 Must Fix items were addressed: dependency advisories cleared (0 critical / high / moderate), coverage raised from 30.5% to 95.0%, unused files removed or put to use, and the N+1 / eager reads replaced by batched trend requests and per-tab loading. Seven of eight Should Fix items were addressed (error boundary, `AssetPanel` split, `instances.query`, 429-aware retries, truncation notice, Aura list rows and viewer messages). A bug was also fixed: a missing asset used to show a load error instead of "Asset not found".

## Test coverage

- Framework: Vitest 4.1.12 with happy-dom 21. 17 test files, 168 tests, all passing.
- **Scope:** all `src/**/*.ts(x)`; nothing excluded from coverage. (The default report omits files no test loads, so the full-scope run used `--coverage.include='src/**/*.{ts,tsx}'`.)
- Result at full scope: **95.01% lines**, 93.39% statements, 86.43% branches, 95.19% functions.
- Only `src/main.tsx` is at 0%, which is an allowed exclusion. The vendored file viewer is covered (82–100% per file) with the PDF engine stubbed, so real pdf.js rendering is not exercised.
- Hard gate (≥ 80% over all of `src/` except tests, `vite-env.d.ts`, `main.tsx`): **met**.

## Scores

| Area | Criterion | Score | Notes |
| ---- | --------- | ----- | ----- |
| User & customer | 1.1 Known bugs | 3/5 | ErrorBoundary now wraps the view (src/App.tsx:77); all data sections have loading, error-with-retry and empty states; "asset not found" is handled. Time series listing is confirmed by real use, but the property names for asset details, children, activities and files are not yet verified against the project. |
| User & customer | 1.3 Packages | 3/5 | 0 critical / high / moderate advisories, 4 low (via Aura). `react-pdf` 9.2.1 is 2 majors behind in `dependencies`, with a recorded plan (`^10.5.0`, since 11 needs React 19). `@cognite/aura` was downgraded to 0.3.5 by `npm audit fix` and must be restored to latest. See `review-packages.md`. |
| User & customer | 1.4 Tests & coverage | 4/5 | Honest 95.01% line coverage at full `src/` scope, no hidden production excludes. Gaps: real PDF rendering is stubbed; touch gestures in `useViewport.ts` are untested. |
| User & customer | 1.5 Dead code | 4/5 | Lint and `tsc` clean, no `any`, no unused files, no `console.log` or TODOs. Minor: unused exports in the vendored barrel. |
| User & customer | 1.6 Patterns & testability | 4/5 | DI through context (`Asset360ViewModelContext`, `FileViewerContext`, `AppStateProvider`); interface-based service with a factory; ViewModels hold no state; three `vi.mock` calls, each with a justification; shared typed SDK double in `src/__mocks__`. No component over 150 lines in app code. Vendored viewer imports its dependencies directly. |
| Cognite services | 2.1 DMS query patterns | 5/5 | Reads use `instances.query`; search uses `instances.search`; no `instances.list`. |
| Cognite services | 2.2 Server-side filter | 4/5 | All filtering and sorting is in the request. Minor over-fetch: all view properties are returned (`properties: ['*']`). |
| Cognite services | 2.3 Limits & pages | 4/5 | Explicit limits with a visible "showing first 100" notice; trends batched (50 series per request pair); tabs load only when opened. No cursor paging; search is capped at 25 with no notice. |
| Cognite services | 2.4 Call rate | 4/5 | Query caching (5 min stale time); search runs on submit, not per keystroke; changing the range refetches one batch. |
| Cognite services | 2.5 429 backoff | 4/5 | src/lib/queryRetry.ts retries 429, 5xx and network errors up to 3 times with exponential backoff and full jitter, and does not retry other 4xx. `Retry-After` is not read and there is no concurrency cap beyond sequential batches. |
| Cognite services | 2.6 CDF Raw | N/A | No Raw usage. |
| Brand | 3.1 Aura | 4/5 | Aura Button, Card, Tabs, Input, Alert, Skeleton, EmptyState and Badge throughout, including list rows and the viewer's messages. Custom pieces: the SVG sparkline and a plain `<main>` / `<h1>` shell. Aura is pinned at 0.3.5 after an unintended downgrade (see 1.3). |

## Must Fix

None.

## Should Fix

- [ ] **`react-pdf` is 2 majors behind** (9.2.1; latest 11.1.0). Install `react-pdf@^10.5.0` (supports React 18); version 11 needs React 19. If the reviewer counts a 2-major gap as blocking regardless of the plan, this becomes Must Fix; the one-line install clears it. — package.json:34 — 1.3
- [ ] **Restore `@cognite/aura` to the latest version.** It was downgraded from `^1.46104.0` to `^0.3.5`, apparently by `npm audit fix`; `CLAUDE.md` requires keeping Aura on its latest version. Run `npm install @cognite/aura@latest`, then re-run lint, tests, build and `npm audit` — package.json:27 — 1.3 / 3.1
- [ ] Confirm the CDM property names for asset details, children, activities and files against `publicdatacdm` (TASKS T010) — src/services/CdfAssetDataService.ts — 1.1
- [ ] Naming: component and hook files are PascalCase / camelCase while `code-quality` expects kebab-case. Recorded as an accepted exception in SPEC.md, but still a miss against the review convention — src/components/*, src/viewmodels/* — code-quality

## Nice Fix

- [ ] Add a "showing first N" notice (or paging) to search results, which are capped at 25 — src/services/CdfAssetDataService.ts:34, src/components/AssetSearch.tsx — 2.3
- [ ] Honour `Retry-After` and add an explicit concurrency cap — src/lib/queryRetry.ts — 2.5
- [ ] Select only the properties that are displayed instead of `['*']` — src/services/CdfAssetDataService.ts:224 — 2.2
- [ ] Replace the plain `<main>` / `<h1>` shell with Aura layout and typography where it fits — src/components/Asset360Page.tsx — 3.1
- [ ] Non-critical package updates (`@cognite/app-sdk` 0.11, React 19, dev tooling majors) and the 4 low advisories arriving through Aura — package.json — 1.3
- [ ] Trim unused exports from the vendored barrel and add tests for the touch gestures in `useViewport.ts` — src/cognite-file-viewer/ — 1.5 / 1.4

## Summary

- Must Fix open: 0
- Should Fix open: 4
- Nice Fix open: 6
