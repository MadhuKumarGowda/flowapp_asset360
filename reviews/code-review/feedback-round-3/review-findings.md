# Findings: Asset 360 (round 3)

Searches were run with PowerShell (`Select-String -CaseSensitive`) using the patterns in `flows-review-checks`; Bash is unreliable on this machine. The pulled checks were identical to rounds 1 and 2.

## Config inspected

- Coverage config file(s): `vitest.config.ts`
- Production paths excluded from coverage: none
- Tests excluded from the test run: `.claude/**`, `.agents/**` (tooling folders only)

## Searches

| Check | Hits (file:line or none) |
| ----- | ------------------------ |
| ErrorBoundary | src/components/AppErrorBoundary.tsx:10-13; used at src/App.tsx:77-81 |
| TODO / FIXME / HACK / XXX | none |
| useEffect (app code) | src/App.tsx:61 (has cancel cleanup); others only in vendored viewer |
| CDF Raw | none (2.6 N/A) |
| instances.list / query / search | src/services/CdfAssetDataService.ts:138 (search), :215 (query); vendored useDocumentAnnotations.ts:96 (query, annotations off). No `instances.list`. |
| QueuedTaskRunner / 429 / backoff | src/lib/queryRetry.ts:15-32; no task runner |
| any / as unknown as | none |
| vi.mock | src/cognite-file-viewer/CogniteFileViewer.test.tsx:13, src/components/CdfFileViewer.test.tsx:16,19 (all justified in comments) |
| new CogniteClient / console.log | none in production |
| routes | none (single view) |
| lint | `npm run lint`: 0 problems (Aura `no-overriding-styles` included) |
| tsc | `npx tsc --noEmit`: clean |
| production build | passes |
| unused files | none |
| components > 150 lines | none in app code (largest AssetPanel.tsx 83, AssetSearch.tsx 81); vendored CogniteFileViewer.tsx 423, DocumentAnnotationOverlay.tsx 213 |
| coverage (full src scope) | 95.03% lines, 93.43% statements, 86.7% branches, 95.21% functions; 170 tests pass |
| package audit | 0 critical / high / moderate, 4 low |

## Must / should / nice

### Must fix

None.

### Should fix

- [ ] `react-pdf` is 2 major versions behind (9.2.1; latest 11.1.0). Version 11 needs React 19; plan is `react-pdf@^10.5.0` (TASKS T022). Unchanged since round 2. — package.json:34 — 1.3
- [ ] `@cognite/aura` is still at 0.3.5 after the `npm audit fix` downgrade (latest 1.51086.0); `CLAUDE.md` requires the latest. Unchanged since round 2. — package.json:27 — 1.3 / 3.1
- [ ] Confirm the CDM property names for asset details, children, activities and files against `publicdatacdm` (TASKS T010) — src/services/CdfAssetDataService.ts — 1.1
- [ ] Naming: PascalCase / camelCase file names versus `code-quality`'s kebab-case (accepted exception recorded in SPEC.md) — src/components/*, src/viewmodels/* — code-quality

### Nice to fix

- [ ] Search results are capped at 25 with no "showing first N" notice — src/services/CdfAssetDataService.ts:34, src/components/AssetSearch.tsx — 2.3
- [ ] `Retry-After` is not honoured and there is no explicit concurrency cap — src/lib/queryRetry.ts — 2.5
- [ ] Queries request all view properties (`['*']`) — src/services/CdfAssetDataService.ts:224 — 2.2
- [ ] Custom pieces outside Aura: plain `<main>` / `<h1>` shell, the SVG sparkline, and (new) a border-colour class on Aura's `InputGroup` to keep the search border visible. The class uses an Aura token, and lint does not flag it; re-check after restoring Aura 1.x, which may make it unnecessary — src/components/Asset360Page.tsx, src/components/TimeSeriesTrendRow.tsx, src/components/AssetSearch.tsx:41 — 3.1
- [ ] Non-critical package updates (`@cognite/app-sdk` 0.11, React 19, dev tooling majors) and 4 low advisories via Aura — package.json — 1.3
- [ ] Trim unused vendored barrel exports; test the touch gestures in `useViewport.ts` — src/cognite-file-viewer/ — 1.5 / 1.4
