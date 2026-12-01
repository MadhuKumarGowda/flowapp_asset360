# Findings: Asset 360 (round 7)

Pulled `flows-review-checks` and `code-quality` from `cognitedata/builder-skills` with `npx @cognite/cli@latest apps skills pull --skill …` on 2026-12-01 before scoring (both pulls exit 0; content identical to round 6). Searches were run with the ripgrep-based search tool, PowerShell and Node. `code-quality` fix steps were not applied. Reviewed commit `dde3a1d`, clean working tree.

## Config inspected

- Coverage config file(s): `vitest.config.ts`
- Production paths excluded from coverage: none
- Tests excluded from the test run: `.claude/**`, `.agents/**` (tooling folders only) plus Vitest defaults

## Searches

| Check | Hits (file:line or none) |
| ----- | ------------------------ |
| ErrorBoundary | src/components/AppErrorBoundary.tsx:10-17; used at src/App.tsx:77 |
| TODO / FIXME / HACK / XXX | none |
| useEffect (app code) | src/App.tsx:61 (cancel cleanup); others only in vendored src/cognite-file-viewer/ |
| useQuery / loading / error | every data section renders through src/components/SectionBoundary.tsx |
| coverage/test exclude | no production paths excluded |
| CDF Raw | none (2.6 N/A) |
| instances.list/query/search | src/services/CdfAssetDataService.ts:142 (search), :219 (query); vendored useDocumentAnnotations.ts:96. No `instances.list`. |
| QueuedTaskRunner / 429 | src/lib/queryRetry.ts:15-32; no task runner; no `Retry-After` |
| any / as unknown as | none |
| vi.mock | src/cognite-file-viewer/CogniteFileViewer.test.tsx:13, src/components/CdfFileViewer.test.tsx:16,19 — all justified |
| hooks/contexts dirs | not present; DI contexts in src/viewmodels/useAsset360ViewModel.ts:27, src/state/appStateContext.ts:14-15, src/components/fileViewerContext.ts:11 |
| lint / tsc | `npm run lint`: 0 problems · `npx tsc --noEmit`: clean |
| CogniteClient / DI / ViewModel | `new CogniteClient` only in src/App.test.tsx:415,422 (test deps); new `ParentButton` receives its action from `useAsset360ViewModel` |
| unused files / console.log | none / none |
| routes | none (single view) |
| components > 150 lines | app code: none (largest src/components/AssetPanel.tsx 104). Vendored: CogniteFileViewer.tsx 481, DocumentAnnotationOverlay.tsx 231 |
| coverage (full src scope) | 95.09% lines, 93.5% statements, 87.05% branches, 95.29% functions; 173/173 pass |
| package audit | 0 critical, 0 high, 0 moderate, 8 low (via `@cognite/aura`) |

## Must / should / nice

### Must fix

None.

### Should fix

None.

Not counted: kebab-case file naming from `code-quality`. The project standard (`CLAUDE.md` §6) takes precedence; see SPEC.md.

### Nice to fix

- [ ] Files tab is empty for every asset tried in the design walkthrough: no `CogniteFile` in the project links to assets through `assets`. Find how documents relate to assets here (for example diagram annotations), then confirm a real PDF renders — src/services/CdfAssetDataService.ts:194 — 1.1
- [ ] Reinstall dependencies (`npm ci`) so local `node_modules` matches the lockfile's `cross-spawn` 7.1.2, once OneDrive sync allows it — package-lock.json — 1.3
- [ ] Make the section-error test robust under load (flaked once in round 5) — src/App.test.tsx:131 — 1.4
- [ ] Search results are capped at 25 with no "showing first N" notice — src/services/CdfAssetDataService.ts:34, src/components/AssetSearch.tsx — 2.3
- [ ] `Retry-After` is not honoured and there is no explicit concurrency cap — src/lib/queryRetry.ts — 2.5
- [ ] Queries request all view properties (`['*']`) — src/services/CdfAssetDataService.ts — 2.2
- [ ] Custom pieces outside Aura: plain page shell, SVG sparkline, token-based border class on `InputGroup` — src/components/Asset360Page.tsx, TimeSeriesTrendRow.tsx, AssetSearch.tsx — 3.1
- [ ] Package updates: `@cognite/aura` 1.51410.0, `@cognite/sdk` 10.22, `@cognite/app-sdk` 0.11, `react-pdf` 11 with React 19, dev tooling majors; 8 low advisories via Aura — package.json — 1.3
- [ ] Trim unused vendored barrel exports; test touch gestures in `useViewport.ts` — src/cognite-file-viewer/ — 1.5 / 1.4
