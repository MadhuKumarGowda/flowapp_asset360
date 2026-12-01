## Package audit: Asset 360 (round 2)

Source: `npm outdated --json` and `npm audit --json`, run at the app root after the dependency upgrades.

### Dependencies

| Package | Used version | Latest | Deprecated | CVEs | Health |
| ------- | ------------ | ------ | ---------- | ---- | ------ |
| @cognite/app-sdk | 0.9.0 | 0.11.51080 | no | 0 | Warn (0.x, 2 minors behind) |
| @cognite/aura | **0.3.5** (was ^1.46104.0 before `npm audit fix`) | 1.51086.0 | no | low, via `@streamdown/*` / `katex` / `mermaid` | **Warn** (1 major behind; unintended downgrade) |
| react | 18.3.1 | 19.3.1 | not checked | 0 | Warn (1 major behind) |
| react-dom | 18.3.1 | 19.3.1 | not checked | 0 | Warn (1 major behind) |
| react-pdf | 9.2.1 | 11.1.0 | no | 0 (the round-1 critical `tar` chain is gone) | **Fail** (2 majors behind in `dependencies`). Version 11 needs React 19; plan is `^10.5.0` (T022). |
| @cognite/sdk, @tanstack/react-query | current | | | 0 | Pass |

### devDependencies (informational)

| Package | Used | Latest | Notes |
| ------- | ---- | ------ | ----- |
| happy-dom | 21.0.4 | 21.x | Upgraded; high advisories cleared |
| vitest, @vitest/ui, @vitest/coverage-v8 | 4.1.12 | 5.1.2 | Moderate advisories cleared; 1 major behind |
| eslint, @eslint/js | 9.39.4 | 10.x | 1 major behind |
| vite | 7.3.8 | 8.4.0 | 1 major behind |
| typescript | 5.9.3 | 7.0.2 | 2 majors behind |
| @types/react, @types/react-dom | 18.x | 19.x | 1 major behind |
| @vitejs/plugin-react | 5.2.0 | 6.3.0 | 1 major behind |
| @testing-library/jest-dom | 6.9.1 | 8.0.0 | 2 majors behind |

### Security audit

| Severity | Count |
| -------- | ----- |
| Critical | 0 |
| High | 0 |
| Moderate | 0 |
| Low | 4 |

#### Vulnerabilities

| Package | Severity | Title | Patched in | Advisory |
| ------- | -------- | ----- | ---------- | -------- |
| @cognite/aura, @streamdown/mermaid, mermaid, katex | Low | KaTeX prototype pollution bypassing trust restrictions | via a newer `katex` inside Aura | GHSA-238p-pmpm-9mq7 |

Changes since round 1: critical `tar` (via optional `canvas` ← `pdfjs-dist`), high `happy-dom` and the moderate `vitest` family are resolved; moderates and highs are now 0.
