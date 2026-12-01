# Asset 360 — Flows code review

This document is the platform review for Asset 360, conducted as part of the Cognite Flows app certification process.

## Path to approval

This review found **0 must-fix item(s)** that block approval. No should-fix items remain; the app can proceed to `flows-design-review`.

### Reviewed commit
`f7e1b052ab682b1ea76df88ed53d02e82a7ac2d2`

Note: the app's code is not committed yet (the repository has only the initial commit). This review covers the working tree, including uncommitted changes.

## Checks performed

- Pulled `flows-review-checks` and `code-quality` from `cognitedata/builder-skills` with `npx @cognite/cli@latest apps skills pull` before scoring. The pulled files were identical to rounds 1–3. `code-quality` fix steps were not applied.
- Read `vitest.config.ts`: no production files excluded from coverage, no tests excluded from the run.
- Ran every hunt in `flows-review-checks` Step 1 (results in `review-findings.md`), `npm run lint`, `npx tsc --noEmit`, `npm run build`, `npm outdated`, `npm audit`, a deprecation check on `react-pdf`, and `npx vitest run --coverage` over all of `src/`.
- Read the files changed since round 3 (listed in `review-files.md`).

Searches were run with PowerShell because Bash is unreliable on this machine.

## Changes since round 3

- `react-pdf` upgraded 9.2.1 → 10.5.0 and `@cognite/aura` restored 0.3.5 → 1.51086.0 (latest). One vendored type import was updated for the react-pdf 10 layout.
- CDM property names checked against the Core Data Model reference. Two bugs fixed: asset class and type are direct relations and were read as text (badges never showed); text and state time series are now excluded from the batched trend request, so they cannot fail it, and their rows explain why there is no trend.
- File naming kept as the project standard (`CLAUDE.md` §6), with the reasoning recorded in SPEC.md.

## Test coverage

- Framework: Vitest 4.1.12 with happy-dom 21. 17 test files, 172 tests, all passing.
- **Scope:** all `src/**/*.ts(x)`; nothing excluded from coverage (full-scope run used `--coverage.include='src/**/*.{ts,tsx}'`).
- Result at full scope: **95.07% lines**, 93.48% statements, 87.05% branches, 95.25% functions. Only `src/main.tsx` is at 0% (allowed).
- Hard gate (≥ 80%): **met**.

## Scores

| Area | Criterion | Score | Notes |
| ---- | --------- | ----- | ----- |
| User & customer | 1.1 Known bugs | 4/5 | ErrorBoundary, loading / error-with-retry / empty states everywhere, "asset not found" handled, property names verified against the CDM schema (two bugs fixed). Not yet confirmed in the running app: which properties are populated in the project, and real PDF rendering. |
| User & customer | 1.3 Packages | 4/5 | Aura current; no production dependency 2+ majors behind or deprecated; 0 critical / high / moderate advisories. `react-pdf` and React are 1 major behind; 8 low advisories via Aura. |
| User & customer | 1.4 Tests & coverage | 4/5 | Honest 95.07% line coverage at full scope. Real PDF rendering stubbed; touch gestures untested. |
| User & customer | 1.5 Dead code | 4/5 | Lint and `tsc` clean, no `any`, no unused files. Minor: unused vendored barrel exports. |
| User & customer | 1.6 Patterns & testability | 4/5 | DI through context, interface-based service with factory, stateless ViewModels, three justified `vi.mock` calls, no app component over 150 lines. Vendored viewer imports its dependencies directly. |
| Cognite services | 2.1 DMS query patterns | 5/5 | `instances.query` and `instances.search` only. |
| Cognite services | 2.2 Server-side filter | 4/5 | Filtering and sorting in the request; all view properties returned. |
| Cognite services | 2.3 Limits & pages | 4/5 | Explicit limits with a "showing first 100" notice; batched trends limited to numeric series; per-tab loading. No cursor paging; search capped at 25 with no notice. |
| Cognite services | 2.4 Call rate | 4/5 | Query caching, search on submit only, one batched trend request per range change. |
| Cognite services | 2.5 429 backoff | 4/5 | Bounded retries on 429 / 5xx / network errors with exponential backoff and jitter; no `Retry-After`, no explicit concurrency cap. |
| Cognite services | 2.6 CDF Raw | N/A | No Raw usage. |
| Brand | 3.1 Aura | 4/5 | Aura 1.x components throughout (Button variants, Card, Tabs, InputGroup, Alert, Skeleton, EmptyState, Badge). Custom pieces: SVG sparkline, plain page shell, one token-based border class on `InputGroup`. |

## Must Fix

None.

## Should Fix

None.

Not counted: kebab-case file naming from `code-quality`. It conflicts with the project standard in `CLAUDE.md` §6 (`*Service.ts`, `use*ViewModel.ts`), which takes precedence; see SPEC.md. An external reviewer applying only `code-quality` may still raise it.

## Nice Fix

- [ ] Confirm data presence for the four views in the running app and that a real PDF renders in the Files tab — 1.1
- [ ] Add a "showing first N" notice (or paging) to search results capped at 25 — src/services/CdfAssetDataService.ts:34, src/components/AssetSearch.tsx — 2.3
- [ ] Honour `Retry-After` and add an explicit concurrency cap — src/lib/queryRetry.ts — 2.5
- [ ] Select only displayed properties instead of `['*']` — src/services/CdfAssetDataService.ts — 2.2
- [ ] Reduce custom pieces outside Aura (page shell, `InputGroup` border class) — src/components/Asset360Page.tsx, src/components/AssetSearch.tsx — 3.1
- [ ] Package updates (`react-pdf` 11 with React 19, `@cognite/app-sdk` 0.11, dev tooling majors) and the 8 low advisories via Aura — package.json — 1.3
- [ ] Trim unused vendored barrel exports; test touch gestures in `useViewport.ts` — src/cognite-file-viewer/ — 1.5 / 1.4

## Summary

- Must Fix open: 0
- Should Fix open: 0
- Nice Fix open: 7
