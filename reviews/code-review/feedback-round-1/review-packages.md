## Package audit: Asset 360 (round 1)

Source: `npm outdated --json` and `npm audit --json`, run at the app root.

### Dependencies

| Package | Used version | Latest | Deprecated | CVEs | Health |
| ------- | ------------ | ------ | ---------- | ---- | ------ |
| @cognite/app-sdk | 0.9.0 | 0.11.51080 | not checked | 0 | Warn (0.x, 2 minors behind) |
| @cognite/aura | ^1.46104.0 | not flagged by `npm outdated` | not checked | low advisories via `@streamdown/*` / `katex` / `mermaid` | Warn (low only) |
| react | 18.3.1 | 19.3.1 | not checked | 0 | Warn (1 major behind) |
| react-dom | 18.3.1 | 19.3.1 | not checked | 0 | Warn (1 major behind) |
| react-pdf | 9.1.1 (wanted 9.2.1) | 11.1.0 | not checked | pulls `pdfjs-dist` → optional `canvas` → `@mapbox/node-pre-gyp` → `tar` (critical, see below) | **Fail** (2 majors behind, in `dependencies`) |
| @cognite/sdk | not flagged by `npm outdated` | | | 0 | Pass |
| @tanstack/react-query | not flagged by `npm outdated` | | | 0 | Pass |

### devDependencies (informational; not production)

| Package | Used | Latest | Notes |
| ------- | ---- | ------ | ----- |
| happy-dom | 20.14.6 | 21.0.4 | **High** advisories (code execution, SSRF) |
| vitest, @vitest/ui, @vitest/coverage-v8, @vitest/mocker | 4.1.10 | 4.1.12 (non-major fix) / 5.1.2 | Moderate advisories (path traversal, code injection in mocks) |
| eslint, @eslint/js | 9.39.4 | 10.x | 1 major behind |
| vite | 7.3.8 | 8.3.8 | 1 major behind |
| typescript | 5.9.3 | 7.0.2 | 2 majors behind |
| @types/react, @types/react-dom | 18.x | 19.x | 1 major behind |
| @vitejs/plugin-react | 5.2.0 | 6.3.0 | 1 major behind |
| @testing-library/jest-dom | 6.9.1 | 8.0.0 | 2 majors behind |

### Security audit

| Severity | Count |
| -------- | ----- |
| Critical | 1 |
| High | 2 |
| Moderate | 4 |
| Low | 8 |

#### Vulnerabilities

| Package | Severity | Title | Patched in | Advisory |
| ------- | -------- | ----- | ---------- | -------- |
| tar | Critical | node-tar: hardlink/symlink path traversal, arbitrary file overwrite (12 advisories) | `npm audit fix` available | e.g. GHSA-34x7-hfp2-rc4v, GHSA-8qq5-rm4j-mr97 |
| @mapbox/node-pre-gyp | High | via `tar` | `npm audit fix` available | (via tar) |
| happy-dom | High | Unsanitized import alias leads to host code execution; SSRF via iframe / stylesheet | 21.0.4 (semver-major) | GHSA-834v-8h66-3h79, GHSA-c8p4-j97h-3vg8 |
| vitest, @vitest/mocker, @vitest/ui, @vitest/coverage-v8 | Moderate | Path traversal / arbitrary file read; code injection via mock registration | 4.1.12 | GHSA-82fw-gwwq-j7x9, GHSA-qxg6-89mg-rqv8 |
| @cognite/aura, @streamdown/math, @streamdown/mermaid, katex, mermaid, rehype-katex, remark-math, micromark-extension-math | Low | KaTeX prototype pollution bypassing trust restrictions | via `@cognite/aura` | GHSA-238p-pmpm-9mq7 |

Context for the critical and high items (does not change the rubric outcome):
- `tar` and `@mapbox/node-pre-gyp` are marked `optional` in `package-lock.json` and come from `canvas` (a build-time optional dependency of `pdfjs-dist`, which `react-pdf` brings in). `npm ls tar` shows `tar` is not installed in `node_modules` on this machine, so it is not part of the shipped bundle. It still appears in the audit and in the lockfile.
- `happy-dom` is a test-only dependency. It does not ship to users.
