# Findings: Asset 360 (round 4)

Searches were run with PowerShell (`Select-String -CaseSensitive`) using the patterns in `flows-review-checks`; Bash is unreliable on this machine. The pulled checks were identical to rounds 1–3.

## Config inspected

- Coverage config file(s): `vitest.config.ts`
- Production paths excluded from coverage: none
- Tests excluded from the test run: `.claude/**`, `.agents/**` (tooling folders only)

## Searches

| Check | Hits (file:line or none) |
| ----- | ------------------------ |
| ErrorBoundary | src/components/AppErrorBoundary.tsx:10-13; used at src/App.tsx:77 |
| TODO / FIXME / HACK / XXX | none |
| useEffect (app code) | src/App.tsx:61 (has cancel cleanup); others only in vendored viewer |
| CDF Raw | none (2.6 N/A) |
| instances.list / query / search | src/services/CdfAssetDataService.ts:142 (search), :219 (query); vendored useDocumentAnnotations.ts:96 (query, annotations off). No `instances.list`. |
| QueuedTaskRunner / 429 / backoff | src/lib/queryRetry.ts:15-32; no task runner |
| any / as unknown as | none |
| vi.mock | src/cognite-file-viewer/CogniteFileViewer.test.tsx:13, src/components/CdfFileViewer.test.tsx:16,19 (all justified) |
| new CogniteClient / console.log | none in production |
| routes | none (single view) |
| lint | 0 problems |
| tsc | clean |
| production build | passes (pdf.js worker is a separate 1 MB lazy asset) |
| unused files | none |
| components > 150 lines | none in app code (largest TimeSeriesTrendRow.tsx 85) |
| coverage (full src scope) | 95.07% lines, 93.48% statements, 87.05% branches, 95.25% functions; 172 tests pass |
| package audit | 0 critical / high / moderate, 8 low (all via `@cognite/aura`) |
| CDM property names | checked against the Core Data Model reference (docs.cognite.com/cdf/dm/dm_reference/dm_core_data_model); `assetClass` / `type` fixed to read direct relations; series `type` now read |

## Must / should / nice

### Must fix

None.

### Should fix

None.

Not counted: component and hook file names are PascalCase / camelCase rather than the kebab-case `code-quality` suggests. The project standard (`CLAUDE.md` §6) defines requirements by `*Service.ts` and `use*ViewModel.ts` file names, and project standards take precedence; the reasoning is recorded in SPEC.md. An external reviewer applying only `code-quality` may count this as a Should Fix.

### Nice to fix

- [ ] Confirm in the running app that the four views are populated in `publicdatacdm` (names are verified against the schema; data presence is not) and that a real PDF renders in the Files tab (tests stub pdf.js) — src/services/CdfAssetDataService.ts, src/cognite-file-viewer/ — 1.1
- [ ] Search results are capped at 25 with no "showing first N" notice — src/services/CdfAssetDataService.ts:34, src/components/AssetSearch.tsx — 2.3
- [ ] `Retry-After` is not honoured and there is no explicit concurrency cap — src/lib/queryRetry.ts — 2.5
- [ ] Queries request all view properties (`['*']`) — src/services/CdfAssetDataService.ts — 2.2
- [ ] Custom pieces outside Aura: plain page shell, SVG sparkline, the token-based border class on `InputGroup` (still needed on Aura 1.x, whose border is transparent until hover) — src/components/Asset360Page.tsx, TimeSeriesTrendRow.tsx, AssetSearch.tsx — 3.1
- [ ] Package updates: `react-pdf` 11 (needs React 19), React 19, `@cognite/app-sdk` 0.11, dev tooling majors; 8 low advisories via Aura's `katex` / `mermaid` — package.json — 1.3
- [ ] Trim unused vendored barrel exports; test touch gestures in `useViewport.ts` — src/cognite-file-viewer/ — 1.5 / 1.4
