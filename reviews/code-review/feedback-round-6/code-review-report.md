# Asset 360 — Flows code review

This document is the platform review for Asset 360, conducted as part of the Cognite Flows app certification process.

## Path to approval

This review found **0 must-fix item(s)** that block approval. No should-fix items remain; the app can proceed to `flows-design-review`.

### Reviewed commit
`f7e1b052ab682b1ea76df88ed53d02e82a7ac2d2`

Note: the app's code is not committed yet (the repository has only the initial commit). This review covers the working tree, including uncommitted changes.

## Checks performed

- Pulled `flows-review-checks` and `code-quality` from `cognitedata/builder-skills` with `npx @cognite/cli@latest apps skills pull --skill …` before scoring (content identical to round 5). `code-quality` fix steps were not applied.
- Read `vitest.config.ts`: no production files excluded from coverage, no tests excluded from the run.
- Ran every hunt in `flows-review-checks` Step 1 (results in `review-findings.md`), `npm run lint`, `npx tsc --noEmit`, `npm outdated --json`, `npm audit --json`, `npm ls cross-spawn --all`, and `npx vitest run --coverage --coverage.include='src/**/*.{ts,tsx}'`.
- Confirmed that `package-lock.json` is the only file changed since round 5.

## Changes since round 5

- Must Fix resolved: `cross-spawn` 7.0.6 → 7.1.2 in `package-lock.json` (patched for GHSA-ghv9-86vm-4v8m; same dependencies and engines). `npm audit` now reports 0 critical / 0 high / 0 moderate.
- The local `node_modules` copy is still 7.0.6: OneDrive blocked npm from replacing it. Fresh installs (`npm ci`, CI, deploy) get the patched version. Listed as a Nice Fix.

## Test coverage

- Framework: Vitest 4.1.12 with happy-dom 21. 17 test files, 172 tests, all passing.
- **Scope:** all `src/**/*.ts(x)`; nothing excluded from coverage (full-scope run used `--coverage.include='src/**/*.{ts,tsx}'`).
- Result at full scope: **95.07% lines**, 93.48% statements, 87.05% branches, 95.25% functions. Only `src/main.tsx` is at 0% (allowed).
- Hard gate (≥ 80%): **met**.
- Stability: the timing-sensitive test from round 5 (`src/App.test.tsx:131`) passed in this run.

## Scores

| Area | Criterion | Score | Notes |
| ---- | --------- | ----- | ----- |
| User & customer | 1.1 Known bugs | 4/5 | ErrorBoundary (`src/components/AppErrorBoundary.tsx`), loading / error-with-retry / empty states for every section (`src/components/SectionBoundary.tsx`), "asset not found" handled. Not yet confirmed in the running app: which properties are populated, and real PDF rendering. |
| User & customer | 1.3 Packages | 4/5 | 0 critical / high / moderate advisories after the `cross-spawn` lockfile fix; no production dependency 2+ majors behind or deprecated. `react-pdf` and React are 1 major behind; 8 low advisories via Aura; local `node_modules` not yet reinstalled. |
| User & customer | 1.4 Tests & coverage | 4/5 | Honest 95.07% line coverage at full scope. One timing-sensitive integration test; real PDF rendering stubbed; touch gestures untested. |
| User & customer | 1.5 Dead code | 4/5 | Lint and `tsc` clean, no `any`, no unused files, no `console.log`. Minor: unused vendored barrel exports. |
| User & customer | 1.6 Patterns & testability | 4/5 | DI through context (`Asset360ViewModelContext`, `AppStateContext`, `FileViewerContext`), interface-based service, stateless ViewModels, three justified `vi.mock` calls, no app component over 150 lines. The vendored viewer imports its dependencies directly. |
| Cognite services | 2.1 DMS query patterns | 5/5 | `instances.query` and `instances.search` only (`src/services/CdfAssetDataService.ts:142,219`). |
| Cognite services | 2.2 Server-side filter | 4/5 | Filtering and sorting in the request; all view properties returned (`['*']`). |
| Cognite services | 2.3 Limits & pages | 4/5 | Explicit limits with a "showing first 100" notice; batched trends limited to numeric series; per-tab loading. No cursor paging; search capped at 25 with no notice. |
| Cognite services | 2.4 Call rate | 4/5 | Query caching, search on submit only, one batched trend request per range change. |
| Cognite services | 2.5 429 backoff | 4/5 | Bounded retries on 429 / 5xx / network errors with exponential backoff and full jitter (`src/lib/queryRetry.ts`); no `Retry-After`, no explicit concurrency cap. |
| Cognite services | 2.6 CDF Raw | N/A | No Raw usage. |
| Brand | 3.1 Aura | 4/5 | Aura 1.x components throughout (Button variants, Card, Tabs, InputGroup, Alert, Skeleton, EmptyState, Badge, Loader), per-component imports. Custom pieces: SVG sparkline, plain page shell, one token-based border class on `InputGroup`. |

## Must Fix

None.

## Should Fix

None.

Not counted: kebab-case file naming from `code-quality`. It conflicts with the project standard in `CLAUDE.md` §6 (`*Service.ts`, `use*ViewModel.ts`), which takes precedence; see SPEC.md. An external reviewer applying only `code-quality` may still raise it.

## Nice Fix

- [ ] Reinstall dependencies (`npm ci`) so local `node_modules` matches the lockfile's `cross-spawn` 7.1.2, once OneDrive sync is paused or the project is moved out of OneDrive — package-lock.json — 1.3
- [ ] Make the section-error test robust under load (longer `findByText` timeout, or await the asset title first) — src/App.test.tsx:131 — 1.4
- [ ] Confirm data presence for the four views in the running app and that a real PDF renders in the Files tab — 1.1
- [ ] Add a "showing first N" notice (or paging) to search results capped at 25 — src/services/CdfAssetDataService.ts:34, src/components/AssetSearch.tsx — 2.3
- [ ] Honour `Retry-After` and add an explicit concurrency cap — src/lib/queryRetry.ts — 2.5
- [ ] Select only displayed properties instead of `['*']` — src/services/CdfAssetDataService.ts — 2.2
- [ ] Reduce custom pieces outside Aura (page shell, `InputGroup` border class) — src/components/Asset360Page.tsx, src/components/AssetSearch.tsx — 3.1
- [ ] Package updates (`@cognite/aura` 1.51410.0, `@cognite/sdk` 10.22, `@cognite/app-sdk` 0.11, `react-pdf` 11 with React 19, dev tooling majors) and the 8 low advisories via Aura — package.json — 1.3
- [ ] Trim unused vendored barrel exports; test touch gestures in `useViewport.ts` — src/cognite-file-viewer/ — 1.5 / 1.4

## Summary

- Must Fix open: 0
- Should Fix open: 0
- Nice Fix open: 9
