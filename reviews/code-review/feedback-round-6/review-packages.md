## Package audit: Asset 360 (round 6)

Source: `npm outdated --json`, `npm audit --json` and `npm ls cross-spawn --all` at the app root on 2026-12-01, after the round 5 Must Fix (`cross-spawn` 7.0.6 → 7.1.2 in `package-lock.json`).

### Dependencies

| Package | Used version | Latest | Deprecated | CVEs | Health |
| ------- | ------------ | ------ | ---------- | ---- | ------ |
| @cognite/aura | 1.51086.0 | 1.51410.0 | no | 8 low via `katex` / `mermaid` / `@streamdown/*` | Pass (minor behind; low only) |
| react-pdf | 10.5.0 | 11.1.0 | no | 0 | Warn (1 major behind; 11 needs React 19) |
| react, react-dom | 18.3.1 | 19.3.1 | no | 0 | Warn (1 major behind) |
| @cognite/app-sdk | 0.9.0 | 0.11.51330 | no | 0 | Warn (0.x, 2 minors behind) |
| @cognite/sdk | 10.20.0 | 10.22.0 | no | 0 | Pass (minor behind) |
| @tabler/icons-react | 3.53.0 | 3.54.0 | no | 0 | Pass (minor behind) |
| @tanstack/react-query, clsx, tailwind-merge | current | | | 0 | Pass |

No production dependency is 2 or more majors behind, deprecated, or carrying a critical / high / moderate advisory.

### Transitive fix from round 5

| Package | Lockfile | Installed locally | Advisory |
| ------- | -------- | ----------------- | -------- |
| cross-spawn (via `eslint` 9.39.4, also through `@cognite/aura`) | **7.1.2** (patched) | 7.0.6 | GHSA-ghv9-86vm-4v8m, resolved in the lockfile |

`npm audit` reads the lockfile and reports 0 critical. Every fresh install (`npm ci`, CI, deploy) gets 7.1.2. The copy in this machine's `node_modules` is still 7.0.6, because OneDrive blocked npm from replacing it (EPERM / EBADF). Run `npm ci` once sync is paused or the project is moved out of OneDrive.

### devDependencies (informational)

| Package | Used | Latest | Notes |
| ------- | ---- | ------ | ----- |
| eslint, @eslint/js | 9.39.4 | 10.x | 1 major behind |
| vitest, @vitest/ui, @vitest/coverage-v8 | 4.1.12 | 5.1.2 | 1 major behind |
| vite | 7.3.8 | 8.4.0 | 1 major behind |
| typescript | 5.9.3 | 7.0.2 | 2 majors behind |
| @types/react, @types/react-dom | 18.x | 19.x | 1 major behind |
| @vitejs/plugin-react | 5.2.0 | 6.3.0 | 1 major behind |
| @testing-library/jest-dom | 6.9.1 | 8.0.0 | 2 majors behind |
| autoprefixer, postcss | 10.7.0, 8.5.33 | 10.7.1, 8.5.34 | patch behind |

### Security audit

| Severity | Count |
| -------- | ----- |
| Critical | 0 |
| High | 0 |
| Moderate | 0 |
| Low | 8 |

#### Vulnerabilities

| Package | Severity | Title | Patched in | Advisory |
| ------- | -------- | ----- | ---------- | -------- |
| @cognite/aura, @streamdown/math, @streamdown/mermaid, katex, mermaid, micromark-extension-math, rehype-katex, remark-math | Low | KaTeX prototype pollution bypassing trust restrictions | via a newer `katex` in a future Aura release | GHSA-238p-pmpm-9mq7 |

`npm audit fix --force` would resolve these only by downgrading Aura to 0.3.5, so they are accepted until Aura ships a fixed `katex`.
