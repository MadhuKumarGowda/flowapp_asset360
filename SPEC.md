# Feature Specification: Asset 360

Source: [App-Brief.md](App-Brief.md). Tier 1: Monitoring & reporting (read-only). Customer: Cognite Bootcamp (publicdata). Not going to production.

## User Scenarios & Testing

### User Stories

1. As a reliability engineer, I want to open an asset flagged in a shift report and see its full picture in one place so that I can brief the failure in under 15 minutes without switching tools.

**Persona.** Reliability engineer at an industrial site. Works at a desk on a desktop computer in an office. Reviews shift reports and investigates flagged assets to decide whether maintenance is needed.

**Problem today.** Building the picture for one flagged asset means checking SAP and SharePoint separately. It takes about 1-2 hours and information such as the recent alarm trend gets missed.

### Acceptance Scenarios

- Given the app is open, when the engineer searches for an asset by name or description, then matching assets are listed and one can be selected.
- Given an asset is selected, when its 360 view loads, then the asset details, its hierarchy (parent and children), time series, activities and files are shown together.
- Given the selected asset has a parent, when the engineer selects the "Parent" button in the asset details, then the parent asset opens, so they can move back up the hierarchy without returning to search.
- Given an asset has linked time series, when the view loads, then the trend of those time series is shown, for the chosen range ending at each series' latest available datapoint, with the "data up to" date, so an alarm trend is visible without leaving the app.
- Given an asset has linked activities, when the view loads, then activities are listed newest first with start/end time and status.
- Given an asset has linked files, when the Files tab is open, then the files are listed with their type.
- Given the Files tab is open, when the engineer selects a file, then a preview is shown with a way back to the list, and a reload restores the same file.
- Given an asset has no time series, activities or files, when the view loads, then an empty state names what is missing.
- Given a data request fails, when the view loads, then an error state with a retry action is shown.
- Given the engineer reloads the page or opens a shared link, when the app starts, then the same asset and tab are restored.

## Requirements

### Functional Requirements

- FR-001: System MUST let the user search and select a `CogniteAsset`.
- FR-002: System MUST show core asset details: name, description, type/class, parent, and path.
- FR-003: System MUST show the asset's children and parent so the user can navigate the hierarchy.
- FR-004: System MUST list `CogniteTimeSeries` mapped to the selected asset (via the time series `assets` relation).
- FR-005: System MUST show a trend (range selectable: 24 hours, 7 days, 30 days; default 7 days) for the asset's time series, using datapoints from the CDF time series API. The range window MUST end at each series' latest available datapoint, not at the current time, so series whose data lags or stopped still show data. The row MUST state the date the data runs up to. Series with no datapoints show "No datapoints". The historian source is not treated specially in v1.
- FR-006: System MUST list `CogniteActivity` instances linked to the asset or its time series, newest first.
- FR-007: System MUST list `CogniteFile` instances linked to the asset (name and type) and let the user preview a file (PDF, image, text, Office documents) in the Files tab. The open file is part of the host-synced state.
- FR-008: System MUST persist the selected asset, active tab and time range via host-synced state (`syncInternalState` / `initialState`).
- FR-009: System MUST show loading, empty and error states for every data section.
- FR-010: System MUST be read-only. It MUST NOT write to CDF.
- FR-011: System MUST obtain the base URL, project and token from the host (`getBaseUrl`, `getProject`, `getAccessToken`) and use `CogniteSdkProvider`. Nothing is hardcoded.
- FR-012: System MUST load a tab's data only while that tab is open, and MUST fetch the trends of all listed time series in batched requests (one latest-datapoint request and one aggregate request per batch of up to 50 series), not one request pair per series.
- FR-013: System MUST read lists with `instances.query` and cap each at 100 items; when more exist it MUST tell the user the list shows only the first 100.
- FR-014: System MUST show "Asset not found" (not a load error) when a selected asset no longer exists, and MUST show a recovery message with a retry action, instead of a blank page, if a view fails to render.
- FR-015: System MUST retry throttled (429), server-error and network failures a bounded number of times with exponential backoff and jitter, and MUST NOT retry other 4xx errors.

## Success Criteria

- SC-001: A reliability engineer can analyse and brief a flagged asset's failure in under 15 minutes with the app, versus 1-2 hours manually today.
- SC-002: The recent alarm trend for a flagged asset is visible on first load of the 360 view without opening another tool.
- SC-003: Selecting an asset shows its first data (details plus first section) in under 3 seconds on a typical connection.

## Clarifications

- How is an asset "flagged in a shift report"? Is there a flag/status property on `CogniteAsset` or `CogniteActivity`, or does the engineer find it by name? v1 assumes search by name.
- Is "alarm" modelled as a time series, an activity, or a separate view? v1 treats the trend of the asset's time series as the alarm picture.
- What do `CogniteActivity` instances represent in this project (alarms, work orders, events)? Needs confirmation against real data.
- Should SAP and SharePoint content appear in the app (for example as files), or are they replaced by CDF data only?

## Assumptions

- The user need and the 1-2 hour manual effort are assumptions. There has been no user contact yet (see App-Brief `userEvidence`).
- Desktop only. Mobile is out of scope for v1.
- Read-only. No editing, annotations or work-order creation in v1.
- Data comes from the project `publicdatacdm` (org `publicdata`) through the Cognite Core Data Model.
- Naming convention (deliberate deviation from the kebab-case file names suggested by the generic code-quality review): React components use PascalCase file names (`AssetPanel.tsx`), services `*Service.ts` and ViewModel hooks `use*ViewModel.ts`. This is the project standard: `CLAUDE.md` §6 defines test requirements by exactly these file patterns ("Service (`*Service.ts`)", "ViewModel hook (`use*ViewModel.ts`)"), and the Flows app template ships `App.tsx`. Project standards take precedence over the generic review convention.
- The vendored file viewer in `src/cognite-file-viewer/` comes from the `integrate-file-viewer` skill. Diagram annotations are turned off in this app; the viewer code and its tests stay so the vendored module remains whole.

---

## Data Models & CDF Integration *(mandatory)*

### Existing views

All views are in the system space `cdf_cdm`. The properties below were **verified against the Core Data Model reference** (docs.cognite.com/cdf/dm/dm_reference/dm_core_data_model). `assetClass` and `type` on CogniteAsset are direct relations (the app shows their external IDs); CogniteTimeSeries `type` (`numeric` / `string` / `state`) decides whether a trend can be drawn. Which of these properties are populated in `publicdatacdm` is not verified.

| View | Purpose | Key properties used |
| --- | --- | --- |
| `cdf_cdm.CogniteAsset:v1` | All assets. The anchor of the 360 view. | `name`, `description`, `parent`, `root`, `path`, `assetClass`, `type` |
| `cdf_cdm.CogniteTimeSeries:v1` | All time series, mapped to assets. | `name`, `description`, `assets` (direct relations to `CogniteAsset`), `unit`, `type`, `isStep` |
| `cdf_cdm.CogniteActivity:v1` | Activities related to time series and assets. | `name`, `description`, `startTime`, `endTime`, `scheduledStartTime`, `scheduledEndTime`, `assets`, `timeSeries` |
| `cdf_cdm.CogniteFile:v1` | Files related to assets. | `name`, `description`, `mimeType`, `assets`, `directory`, `category` |

Note: the request listed `cdf_cdf: CogniteTimeseries:V1` and `CongiteActivity`. These were confirmed as typos for `cdf_cdm.CogniteTimeSeries:v1` and `cdf_cdm.CogniteActivity:v1`.

Relationships used: Asset to Asset (`parent`), TimeSeries to Asset (`assets`), Activity to Asset and TimeSeries (`assets`, `timeSeries`), File to Asset (`assets`).

### New views

None. The app is read-only and uses the Cognite Core Data Model views as they are.

### Spaces

- `cdf_cdm` (system space): holds the Cognite Core Data Model view definitions listed above.
- Instance spaces: unknown. Instances of the views above live in one or more project-specific instance spaces. Determine them from query results, and do not hardcode them. Queries should not filter by instance space unless needed.
