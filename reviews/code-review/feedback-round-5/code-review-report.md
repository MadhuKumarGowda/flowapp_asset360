# Asset 360 — Flows code review

This document is the platform review for Asset 360, conducted as part of the Cognite Flows app certification process.

## Path to approval

This review found **1 must-fix item(s)** that block approval. Once the must-fix items are addressed, re-run `flows-code-review`.

### Reviewed commit
`f7e1b052ab682b1ea76df88ed53d02e82a7ac2d2`

Note: the app's code is not committed yet (the repository has only the initial commit). This review covers the working tree, including uncommitted changes.

## Checks performed

- Pulled `flows-review-checks` and `code-quality` from `cognitedata/builder-skills` with `npx @cognite/cli@latest apps skills pull --skill …` before scoring. `code-quality` fix steps were not applied.
- Read `vitest.config.ts`: no production files excluded from coverage, no tests excluded from the run.
- Ran every hunt in `flows-review-checks` Step 1 (results in `review-findings.md`), `npm run lint`, `npx tsc --noEmit`, `npm outdated --json`, `npm audit --json`, `npm ls cross-spawn` (with and without dev dependencies), and `npx vitest run --coverage --coverage.include='src/**/*.{ts,tsx}'`.
- Confirmed that no file under `src/`, and none of the build, test or lint configs, changed after round 4; re-read the main app components (listed in `review-files.md`).

## Changes since round 4

- No code or configuration changes.
- `npm audit` now reports a **critical** advisory (GHSA-ghv9-86vm-4v8m) in `cross-spawn` 7.0.6, which `eslint` 9.39.4 pulls in, both directly and through `@cognite/aura`. The lockfile is unchanged; the advisory is new.
- One integration test timed out once under coverage load and passed on re-run (see Test coverage).

## Test coverage

- Framework: Vitest 4.1.12 with happy-dom 21. 17 test files, 172 tests.
- **Scope:** all `src/**/*.ts(x)`; nothing excluded from coverage (full-scope run used `--coverage.include='src/**/*.{ts,tsx}'`).
- Result at full scope: **95.07% lines**, 93.48% statements, 87.05% branches, 95.25% functions. Only `src/main.tsx` is at 0% (allowed).
- Hard gate (≥ 80%): **met**.
- Stability: the first full coverage run failed 1 test (`src/App.test.tsx:131`, "shows an error with retry when a section fails to load"). The page was still loading when the default 1 s `findByText` timeout ran out. The test passed when its file ran alone (20/20) and on a full coverage re-run (172/172). This is a timing flake, not an app defect.

## Scores

| Area | Criterion | Score | Notes |
| ---- | --------- | ----- | ----- |
| User & customer | 1.1 Known bugs | 4/5 | ErrorBoundary (`src/components/AppErrorBoundary.tsx`), loading / error-with-retry / empty states for every section (`src/components/SectionBoundary.tsx`), "asset not found" handled. Not yet confirmed in the running app: which properties are populated, and real PDF rendering. |
| User & customer | 1.3 Packages | **2/5** | **Critical** `cross-spawn` advisory in the production install tree (`@cognite/aura` → `eslint` → `cross-spawn` 7.0.6); a fix is available inside the existing range. Otherwise no production dependency is 2+ majors behind or deprecated; `react-pdf` and React are 1 major behind; 8 low advisories via Aura. |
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

- [ ] **Critical advisory in `cross-spawn` 7.0.6 (GHSA-ghv9-86vm-4v8m, command injection on Windows).** `eslint` 9.39.4 pulls it in, both directly and through `@cognite/aura` 1.51086.0. The patched 7.1.0 is inside `eslint`'s `^7.0.6` range, so update the lockfile (`npm update cross-spawn`; do not use `npm audit fix --force`, which downgrades Aura), then re-run `npm audit` and confirm 0 critical / 0 high — package-lock.json — 1.3
  _Impact:_ The app's install tree contains a known command-injection flaw for Windows machines that run its tooling, and certification blocks on any critical advisory.

## Should Fix

None.

Not counted: kebab-case file naming from `code-quality`. It conflicts with the project standard in `CLAUDE.md` §6 (`*Service.ts`, `use*ViewModel.ts`), which takes precedence; see SPEC.md. An external reviewer applying only `code-quality` may still raise it.

## Nice Fix

- [ ] Make the section-error test robust under load (longer `findByText` timeout, or await the asset title first) — src/App.test.tsx:131 — 1.4
- [ ] Confirm data presence for the four views in the running app and that a real PDF renders in the Files tab — 1.1
- [ ] Add a "showing first N" notice (or paging) to search results capped at 25 — src/services/CdfAssetDataService.ts:34, src/components/AssetSearch.tsx — 2.3
- [ ] Honour `Retry-After` and add an explicit concurrency cap — src/lib/queryRetry.ts — 2.5
- [ ] Select only displayed properties instead of `['*']` — src/services/CdfAssetDataService.ts — 2.2
- [ ] Reduce custom pieces outside Aura (page shell, `InputGroup` border class) — src/components/Asset360Page.tsx, src/components/AssetSearch.tsx — 3.1
- [ ] Package updates (`@cognite/aura` 1.51410.0, `@cognite/sdk` 10.22, `@cognite/app-sdk` 0.11, `react-pdf` 11 with React 19, dev tooling majors) and the 8 low advisories via Aura — package.json — 1.3
- [ ] Trim unused vendored barrel exports; test touch gestures in `useViewport.ts` — src/cognite-file-viewer/ — 1.5 / 1.4

## Summary

- Must Fix open: 1
- Should Fix open: 0
- Nice Fix open: 8
