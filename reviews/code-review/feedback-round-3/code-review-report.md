# Asset 360 — Flows code review

This document is the platform review for Asset 360, conducted as part of the Cognite Flows app certification process.

## Path to approval

This review found **0 must-fix item(s)** that block approval. Once the should-fix items are addressed, re-run `flows-code-review` to confirm.

### Reviewed commit
`f7e1b052ab682b1ea76df88ed53d02e82a7ac2d2`

Note: the app's code is not committed yet (the repository has only the initial commit). This review covers the working tree, including uncommitted changes.

## Checks performed

- Pulled `flows-review-checks` and `code-quality` from `cognitedata/builder-skills` with `npx @cognite/cli@latest apps skills pull` before scoring. The pulled files were identical to rounds 1 and 2. `code-quality` fix steps were not applied.
- Read `vitest.config.ts`: no production files excluded from coverage, no tests excluded from the run.
- Ran every hunt in `flows-review-checks` Step 1 (results in `review-findings.md`), `npm run lint`, `npx tsc --noEmit`, `npm run build`, `npm outdated`, `npm audit` and `npx vitest run --coverage` over all of `src/`.
- Read the files changed since round 2: `src/components/AssetSearch.tsx`, `src/components/TimeSeriesTab.tsx`, `src/App.test.tsx`.

Searches were run with PowerShell because Bash is unreliable on this machine.

## Changes since round 2

UI only, from the design walkthrough: the filled buttons ("Search", the selected time range) now use Aura's lighter `secondary` variant; the search box is an Aura `InputGroup` with a visible border and a clear (X) button that appears while there is text. Two tests cover the clear button. No package changes: the two dependency Should Fix items from round 2 are still open.

## Test coverage

- Framework: Vitest 4.1.12 with happy-dom 21. 17 test files, 170 tests, all passing.
- **Scope:** all `src/**/*.ts(x)`; nothing excluded from coverage (full-scope run used `--coverage.include='src/**/*.{ts,tsx}'`).
- Result at full scope: **95.03% lines**, 93.43% statements, 86.7% branches, 95.21% functions. Only `src/main.tsx` is at 0% (allowed).
- Hard gate (≥ 80%): **met**.

## Scores

| Area | Criterion | Score | Notes |
| ---- | --------- | ----- | ----- |
| User & customer | 1.1 Known bugs | 3/5 | ErrorBoundary in place; every data section has loading, error-with-retry and empty states; "asset not found" handled; clearing the search resets results and synced state. Property names for asset details, children, activities and files are still unverified against the project. |
| User & customer | 1.3 Packages | 3/5 | 0 critical / high / moderate advisories, 4 low. `react-pdf` is 2 majors behind with a recorded plan; `@cognite/aura` remains downgraded to 0.3.5. |
| User & customer | 1.4 Tests & coverage | 4/5 | Honest 95.03% line coverage at full scope. Real PDF rendering stubbed; touch gestures untested. |
| User & customer | 1.5 Dead code | 4/5 | Lint and `tsc` clean, no `any`, no unused files. Minor: unused vendored barrel exports. |
| User & customer | 1.6 Patterns & testability | 4/5 | DI through context, interface-based service, stateless ViewModels, three justified `vi.mock` calls, no component over 150 lines in app code. The search box keeps typed text and an input ref as local UI state, which `CLAUDE.md` classes as local-only. Vendored viewer imports its deps directly. |
| Cognite services | 2.1 DMS query patterns | 5/5 | `instances.query` and `instances.search` only. |
| Cognite services | 2.2 Server-side filter | 4/5 | Filtering and sorting in the request; all view properties returned. |
| Cognite services | 2.3 Limits & pages | 4/5 | Explicit limits with a "showing first 100" notice, batched trends, per-tab loading. No cursor paging; search capped at 25 with no notice. |
| Cognite services | 2.4 Call rate | 4/5 | Query caching; search on submit only; clearing unsubmitted text makes no request. |
| Cognite services | 2.5 429 backoff | 4/5 | Bounded retries on 429 / 5xx / network errors with exponential backoff and jitter; no `Retry-After`, no explicit concurrency cap. |
| Cognite services | 2.6 CDF Raw | N/A | No Raw usage. |
| Brand | 3.1 Aura | 4/5 | Aura components throughout, including `InputGroup` / `InputGroupButton` for the search box and Aura variants for button colours. Custom pieces: SVG sparkline, plain page shell, and one token-based border class on `InputGroup`. Aura is at 0.3.5 (see 1.3). |

## Must Fix

None.

## Should Fix

- [ ] **`react-pdf` is 2 majors behind** (9.2.1; latest 11.1.0). Install `react-pdf@^10.5.0` (supports React 18); version 11 needs React 19. A stricter reviewer may treat a 2-major gap as blocking — package.json:34 — 1.3
- [ ] **Restore `@cognite/aura` to the latest version** (`npm install @cognite/aura@latest`; it was downgraded to 0.3.5 by `npm audit fix`). Afterwards, re-check the button variants and the search box border, which were tuned while Aura was at 0.3.5 — package.json:27 — 1.3 / 3.1
- [ ] Confirm the CDM property names for asset details, children, activities and files against `publicdatacdm` (TASKS T010) — src/services/CdfAssetDataService.ts — 1.1
- [ ] Naming: PascalCase / camelCase file names versus kebab-case (accepted exception in SPEC.md) — src/components/*, src/viewmodels/* — code-quality

## Nice Fix

- [ ] Add a "showing first N" notice (or paging) to search results capped at 25 — src/services/CdfAssetDataService.ts:34, src/components/AssetSearch.tsx — 2.3
- [ ] Honour `Retry-After` and add an explicit concurrency cap — src/lib/queryRetry.ts — 2.5
- [ ] Select only displayed properties instead of `['*']` — src/services/CdfAssetDataService.ts:224 — 2.2
- [ ] Reduce custom pieces outside Aura: page shell, and the `InputGroup` border class (possibly unnecessary on Aura 1.x) — src/components/Asset360Page.tsx, src/components/AssetSearch.tsx — 3.1
- [ ] Non-critical package updates and the 4 low advisories via Aura — package.json — 1.3
- [ ] Trim unused vendored barrel exports; test touch gestures in `useViewport.ts` — src/cognite-file-viewer/ — 1.5 / 1.4

## Summary

- Must Fix open: 0
- Should Fix open: 4
- Nice Fix open: 6
