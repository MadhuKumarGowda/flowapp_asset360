# Tasks: Asset 360

Derived from [SPEC.md](SPEC.md). Brief: [App-Brief.md](App-Brief.md). Each task cites the requirement (FR) or success criterion (SC) it satisfies. Write tests first for new behaviour (see CLAUDE.md §6).

## Phase 1: Data foundation (done)

- [x] T001 FR-001, FR-002: asset search and details. `src/services/CdfAssetDataService.ts` (`searchAssets`, `getAsset`)
- [x] T002 FR-003: children / hierarchy. `getChildren`, Hierarchy tab in `src/components/AssetPanel.tsx`
- [x] T003 FR-004: time series mapped to the asset. `getTimeSeries`
- [x] T004 FR-005: trend with 1/7/30-day range. `getTrend`, `src/lib/sparkline.ts`, `src/components/TimeSeriesTrendRow.tsx`
- [x] T005 FR-006: activities, newest first. `getActivities`
- [x] T006 FR-007 (listing only): files. `getFiles`

## Phase 2: App behaviour (done)

- [x] T007 FR-008: host-synced state. `src/state/appState.ts`, `src/state/AppStateProvider.tsx`, `src/viewmodels/useAsset360ViewModel.ts`
- [x] T008 FR-009: loading, empty and error states. `src/components/SectionBoundary.tsx`
- [x] T009 FR-010, FR-011: read-only access, SDK through `CogniteSdkProvider`. `src/App.tsx`

## Phase 3: Verify against real data (open)

- [ ] T010 Confirm the CDM property names used in `CdfAssetDataService.ts` against `publicdatacdm` (`parent`, `assets`, `startTime`, `sourceUnit`, `assetClass`, `type`, `mimeType`). Fix mismatches and update the service tests. Needs a data-capable MCP or a running app session.
- [ ] T011 Run the app on `https://localhost` against the project. Confirm every tab shows data for a real flagged asset.
- [ ] T012 SC-003: measure time to first data after selecting an asset (target under 3 s). Trends are now batched (FR-012), so this should be much faster than before; confirm against real data.
- [ ] T013 SC-002: confirm the alarm trend is visible on first load without extra clicks (Time series is the default tab).

## Phase 4: Close spec gaps (open)

- [ ] T014 Resolve the Clarifications in `SPEC.md`: how an asset is "flagged in a shift report", what counts as an alarm, what `CogniteActivity` represents, and whether SAP/SharePoint content should appear. Update the FRs from the answers (possibly a flag filter on search).
- [x] T015 FR-007 (full): preview a file from the Files tab. Viewer vendored in `src/cognite-file-viewer/` (from the `integrate-file-viewer` skill), `src/components/CdfFileViewer.tsx` (lazy), `src/components/fileViewerContext.ts` (injection), selected file in host-synced state. Tests in `src/App.test.tsx`, `src/state/appState.test.ts`, `src/viewmodels/useAsset360ViewModel.test.tsx`. Not yet checked against a real file in CDF (see T011).
- [ ] T016 Add a "recent alarms" signal if T014 shows alarms are activities rather than time series.

## Phase 5: Quality and certification (open)

- [ ] T017 Run `/code-review` on the working tree and fix findings.
- [ ] T018 Run `flows-code-review`, then `flows-design-review` (Aura usage, accessibility: tab keyboard navigation, focus, contrast). Round 1 of the code review is in `reviews/code-review/feedback-round-1/` (5 Must Fix, 8 Should Fix). Fixes applied since: error boundary, batched trends and per-tab loading, `instances.query`, truncation notice, 429-aware retries, `AssetPanel` split, Aura list rows, viewer tests (coverage 30.5% → 95%). **Still open:** dependency upgrades (T022) and verifying the CDM property names (T010). Re-run the review as round 2 after T022.
- [ ] T022 Dependencies (needs `npm install` outside the sandbox): `npm audit fix` (removes the critical `tar` chain), upgrade `happy-dom` to 21.x and `vitest`/`@vitest/ui`/`@vitest/coverage-v8` to 4.1.12, upgrade `react-pdf` from 9.1.1 to 11.x and re-check the vendored viewer (CSS import paths, the `pdfjs-dist` worker URL, the `react-pdf/dist/esm/shared/types.js` type import).
- [ ] T019 Commit in small Conventional Commits (`feat(services)`, `feat(state)`, `feat(ui)`, `docs: add spec and app brief`, `chore: add lockfiles`). Review `git status` first. Do not commit `.agents/` or `.claude/` unless intended.
- [ ] T020 Validate the brief's assumptions with a real reliability engineer. Update `userEvidence` in `App-Brief.md`.
- [ ] T021 Deploy (`npm run deploy`) and run `flows-external-app-submit` if the app will be certified.

## Requirement coverage

| Requirement | Tasks |
| --- | --- |
| FR-001, FR-002 | T001 |
| FR-003 | T002 |
| FR-004 | T003 |
| FR-005 | T004 |
| FR-006 | T005, T016 |
| FR-007 | T006, T015 |
| FR-008 | T007 |
| FR-009 | T008 |
| FR-010, FR-011 | T009 |
| SC-001 | T011, T020 |
| SC-002 | T013 |
| SC-003 | T012 |
