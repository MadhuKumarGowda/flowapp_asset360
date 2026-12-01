# Asset 360 — Flows code review

This document is the platform review for Asset 360, conducted as part of the Cognite Flows app certification process.

## Path to approval

This review found **0 must-fix item(s)** that block approval. No should-fix items remain; the app can proceed to `flows-design-review`.

### Reviewed commit
`dde3a1dd9977aea1b0d3a1dc5c8c2e2983b70e91`

The working tree was clean at review time.

## Checks performed

- Pulled `flows-review-checks` and `code-quality` from `cognitedata/builder-skills` with `npx @cognite/cli@latest apps skills pull --skill …` before scoring (content identical to round 6). `code-quality` fix steps were not applied.
- Read `vitest.config.ts`: no production files excluded from coverage, no tests excluded from the run.
- Ran every hunt in `flows-review-checks` Step 1 (results in `review-findings.md`), `npm run lint`, `npx tsc --noEmit`, `npm outdated --json`, `npm audit --json`, and `npx vitest run --coverage --coverage.include='src/**/*.{ts,tsx}'`.
- Read the diff since `ef97d9f` (the code round 6 reviewed) and the changed file `src/components/AssetPanel.tsx`.

## Changes since round 6

- Design review Should Fix (Q2) addressed: the asset's parent is now an Aura outline button that opens the parent asset, so the engineer can move back up the hierarchy without returning to search (`src/components/AssetPanel.tsx`). The new asset goes through the ViewModel's `selectAsset`, so it is host-synced. A regression test was added first (`src/App.test.tsx:208`), and SPEC.md has a matching acceptance scenario.
- The design walkthrough found the Files tab empty for every asset tried; recorded under 1.1 as a Nice Fix.

## Test coverage

- Framework: Vitest 4.1.12 with happy-dom 21. 17 test files, 173 tests, all passing.
- **Scope:** all `src/**/*.ts(x)`; nothing excluded from coverage (full-scope run used `--coverage.include='src/**/*.{ts,tsx}'`).
- Result at full scope: **95.09% lines**, 93.5% statements, 87.05% branches, 95.29% functions. Only `src/main.tsx` is at 0% (allowed). `AssetPanel.tsx` is at 100% lines.
- Hard gate (≥ 80%): **met**.

## Scores

| Area | Criterion | Score | Notes |
| ---- | --------- | ----- | ----- |
| User & customer | 1.1 Known bugs | 4/5 | ErrorBoundary, loading / error-with-retry / empty states for every section, "asset not found" handled; parent navigation now works. The Files tab shows its empty state for every asset tried, because no file in the project links to assets via `CogniteFile.assets`. It fails visibly, not silently, but the PDF preview remains unverified with real data. |
| User & customer | 1.3 Packages | 4/5 | 0 critical / high / moderate advisories; no production dependency 2+ majors behind or deprecated. `react-pdf` and React 1 major behind; 8 low advisories via Aura; local `node_modules` not yet reinstalled. |
| User & customer | 1.4 Tests & coverage | 4/5 | Honest 95.09% line coverage at full scope; new behavior covered by a regression test. One timing-sensitive integration test; real PDF rendering stubbed; touch gestures untested. |
| User & customer | 1.5 Dead code | 4/5 | Lint and `tsc` clean, no `any`, no unused files, no `console.log`. Minor: unused vendored barrel exports. |
| User & customer | 1.6 Patterns & testability | 4/5 | DI through context, interface-based service, stateless ViewModels; `ParentButton` is presentational and gets its action from the ViewModel; three justified `vi.mock` calls; no app component over 150 lines. The vendored viewer imports its dependencies directly. |
| Cognite services | 2.1 DMS query patterns | 5/5 | `instances.query` and `instances.search` only. |
| Cognite services | 2.2 Server-side filter | 4/5 | Filtering and sorting in the request; all view properties returned (`['*']`). |
| Cognite services | 2.3 Limits & pages | 4/5 | Explicit limits with a "showing first 100" notice; per-tab loading; parent navigation reuses cached queries. Search capped at 25 with no notice. |
| Cognite services | 2.4 Call rate | 4/5 | Query caching, search on submit only, one batched trend request per range change. |
| Cognite services | 2.5 429 backoff | 4/5 | Bounded retries with exponential backoff and full jitter; no `Retry-After`, no explicit concurrency cap. |
| Cognite services | 2.6 CDF Raw | N/A | No Raw usage. |
| Brand | 3.1 Aura | 4/5 | Aura 1.x components throughout; the new parent control is an Aura `Button` (`outline`, `sm`) with a Tabler icon. Custom pieces: SVG sparkline, plain page shell, one token-based border class on `InputGroup`. |

## Must Fix

None.

## Should Fix

None.

Not counted: kebab-case file naming from `code-quality`. It conflicts with the project standard in `CLAUDE.md` §6, which takes precedence; see SPEC.md.

## Nice Fix

- [ ] Find how documents link to assets in this project (no `CogniteFile.assets` links found) so the Files tab lists them, then confirm a real PDF renders — src/services/CdfAssetDataService.ts:194 — 1.1
- [ ] Reinstall dependencies (`npm ci`) so local `node_modules` matches the lockfile's `cross-spawn` 7.1.2 — package-lock.json — 1.3
- [ ] Make the section-error test robust under load — src/App.test.tsx:131 — 1.4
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
