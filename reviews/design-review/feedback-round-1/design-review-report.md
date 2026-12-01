# Design Review — Asset 360 — round 1

## User and tasks

- **Primary user:** Reliability engineer at an industrial site. Works at a desk on a desktop computer in an office; reviews shift reports and investigates flagged assets to decide whether maintenance is needed.
- **Tasks evaluated:**
  1. Find the asset flagged in the shift report by search and open it.
  2. Review its time series trends over 24 hours, 7 days and 30 days.
  3. Check its linked activities, then open a related document in the Files tab.
  4. Navigate to a child asset in Hierarchy, then back to the parent.
- **Context:** Desktop use (verified on a desktop monitor and a 13" laptop). Success means briefing a flagged asset's failure in under 15 minutes, against 1–2 hours today (App-Brief.md). Data comes from `publicdatacdm` through the Core Data Model. Read-only app, Tier 1.

## Task walkthrough findings

Walked by the builder in the running app, using asset 92533.

- **Task 1 — Search and open the flagged asset.** Worked smoothly. The asset was found and opened with no confusion.
- **Task 2 — Review trends at 24 hours / 7 days / 30 days.** Worked smoothly. Trends loaded for each range.
- **Task 3 — Activities and Files.** Activities listed correctly. The Files tab showed the "No files — No files are linked to this asset." empty state on every asset tried, so the PDF preview could not be tested. The app queries `CogniteFile.assets` (correct per the CDM), so in this project files appear not to be linked to assets through that property. This is a data or linking gap against SPEC FR-007 and the brief's "full picture in one place".
- **Task 4 — Child asset and back to parent.** Not testable: asset 92533 has no child assets. From the code, the only way out of an opened child is "Back to search". The "Parent:" badge is not clickable and there is no breadcrumb.

## Scores

| Question | Score | Rationale | Improvement note |
| --- | --- | --- | --- |
| Q1 Aura consistency | 4 | All app UI uses Aura components with per-component imports (Button, Card, Tabs, InputGroup, Alert, Skeleton, EmptyState, Badge, Loader) and semantic tokens; no hard-coded colors in app code. Exceptions: vendored viewer's inline `#666` / `#c00` defaults (not shown, app passes Aura renderers), a border class override on the search `InputGroup`, plain page shell. | Replace the vendored viewer's inline fallbacks with tokens; drop the `InputGroup` border override when Aura fixes the transparent border. |
| Q2 Navigation & hierarchy | 3 | Page title, asset title and host-synced tabs make the current location clear, and Tasks 1–2 were smooth. But after opening a child asset there is no path back to its parent except "Back to search"; no breadcrumb; the "Parent:" badge is not a link. | Make the Parent badge (or a breadcrumb of ancestors) navigate to the parent asset, and keep "Back to search". |
| Q3 Labels & language | 4 | Clear, action-oriented labels: "Search", "Back to search", "Back to files", "Retry", "Clear search", tab names, range buttons. The search input relies on a placeholder plus `aria-label` (no visible label); badges show raw external IDs ("Class: …", "Type: …"). | Show names instead of external IDs in badges where available; consider a visible search label. |
| Q4 Feedback & validation | 4 | Every data section shows a skeleton while loading, an error with Retry, and an empty state (`SectionBoundary`); trend errors include their message; "showing first 100" truncation notice. Error copy is generic ("Could not load X."); search caps at 25 with no notice. | Add a "showing first 25" notice to search; make error copy say what the user can do. |
| Q5 Clickability | 4 | All clickable rows are Aura ghost buttons with hover and focus states; no `onClick` on non-semantic elements; range toggles use `aria-pressed`. The "Parent:" badge looks like it might be clickable but is not. | Make the Parent badge a real link (see Q2), or style it clearly as static. |
| Q6 Error prevention | 5 | Read-only app with no destructive actions, so no confirmations are needed. | None. |
| Q7 Responsive | 5 | Desktop-only by design (App-Brief). Layout is `max-w-4xl` with `sm:` padding and a viewport meta tag; checked clean on a desktop and a 13" laptop. | Keep the 600px fixed file-preview height under review if smaller screens become a target. |
| Q8 Empty states | 4 | Every panel has an empty state with specific copy, and the first screen prompts "Search for an asset flagged in your shift report." The Files empty state appeared on every asset tried and gives no next step. | Resolve how files link to assets in this project; until then, make the Files empty state explain where documents can be found. |
| Q9 Performance | 5 | Main bundle about 564 KB (about 170 KB gzipped); PDF viewer (442 KB) lazy-loaded; query caching; explicit limits; search on submit; one batched trend request per range change. Tasks 1–2 felt fast. | Consider keyboard shortcuts (focus search, switch range) for repeat use. |
| Q10 Accessibility | 4 | 15 `aria-label`s, including the icon-only "Clear search" button, labelled lists, search input and sparkline (`role="img"`); `role="status"` loading regions; `aria-pressed` toggles; Aura focus styles; keyboard-reachable buttons throughout. The file preview image has `alt=""` although it is content; no axe or contrast scan was run. | Give the preview image the file name as `alt`; run an axe scan in the running app. |

## Summary

- Average score: 4.2
- Quality level: Good

## Must Fix (any score < 3)

- None.

## Should Fix (any score 3 – 3.7)

- Q2 Navigation: add a way from a child asset back to its parent (clickable Parent badge or breadcrumb) — src/components/AssetPanel.tsx:52.

## Nice to Fix (any score 3.8 – 4.4)

- Q8 / Task 3: files are not linked to assets through `CogniteFile.assets` in this project. Find out how documents relate to assets (for example diagram annotations) so the Files tab shows them, then confirm a real PDF renders — src/services/CdfAssetDataService.ts:194.
- Q8: give the Files empty state a next step — src/components/FilesTab.tsx:32-33.
- Q4: add a "showing first 25" notice to search results; make error copy actionable — src/components/AssetSearch.tsx, src/components/SectionBoundary.tsx:41.
- Q3: show readable names instead of external IDs in the Class / Type / Parent badges — src/components/AssetPanel.tsx:50-52.
- Q5: make the Parent badge a real link or style it as static — src/components/AssetPanel.tsx:52.
- Q10: set `alt` to the file name on the preview image; run an axe scan — src/cognite-file-viewer/CogniteFileViewer.tsx:156.
- Q1: replace the vendored viewer's inline color fallbacks with tokens — src/cognite-file-viewer/CogniteFileViewer.tsx:24-37.
