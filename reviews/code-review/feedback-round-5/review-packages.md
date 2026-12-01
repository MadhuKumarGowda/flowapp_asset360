## Package audit: Asset 360 (round 5)

Source: `npm outdated --json` and `npm audit --json` at the app root on 2026-12-01. `package.json` and `package-lock.json` are unchanged since round 4; the new critical item comes from an advisory published since then.

### Dependencies

| Package | Used version | Latest | Deprecated | CVEs | Health |
| ------- | ------------ | ------ | ---------- | ---- | ------ |
| @cognite/aura | 1.51086.0 | 1.51410.0 | no | 8 low via `katex` / `mermaid` / `@streamdown/*`; pulls `eslint` → `cross-spawn` 7.0.6 (critical) into the production tree | **Fail** (critical advisory in its tree) |
| react-pdf | 10.5.0 | 11.1.0 | no | 0 | Warn (1 major behind; 11 needs React 19) |
| react, react-dom | 18.3.1 | 19.3.1 | no | 0 | Warn (1 major behind) |
| @cognite/app-sdk | 0.9.0 | 0.11.51330 | no | 0 | Warn (0.x, 2 minors behind) |
| @cognite/sdk | 10.20.0 | 10.22.0 | no | 0 | Pass (minor behind) |
| @tabler/icons-react | 3.53.0 | 3.54.0 | no | 0 | Pass (minor behind) |
| @tanstack/react-query, clsx, tailwind-merge | current | | | 0 | Pass |

No production dependency is 2 or more majors behind or deprecated.

### devDependencies (informational)

| Package | Used | Latest | Notes |
| ------- | ---- | ------ | ----- |
| eslint, @eslint/js | 9.39.4 | 10.x | 1 major behind; **direct path to `cross-spawn` 7.0.6** |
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
| Critical | 1 |
| High | 0 |
| Moderate | 0 |
| Low | 8 |

#### Vulnerabilities

| Package | Severity | Title | Patched in | Advisory |
| ------- | -------- | ----- | ---------- | -------- |
| cross-spawn 7.0.6 (via `eslint` 9.39.4, both directly and through `@cognite/aura`) | Critical | Command injection on Windows when spawning batch files (CWE-78) | 7.1.0 (inside `eslint`'s `^7.0.6` range; `npm audit` reports `fixAvailable: true`) | GHSA-ghv9-86vm-4v8m |
| @cognite/aura, @streamdown/math, @streamdown/mermaid, katex, mermaid, micromark-extension-math, rehype-katex, remark-math | Low | KaTeX prototype pollution bypassing trust restrictions | via a newer `katex` in a future Aura release | GHSA-238p-pmpm-9mq7 |

`npm ls cross-spawn --omit=dev --all` shows `@cognite/aura@1.51086.0 → eslint@9.39.4 → cross-spawn@7.0.6`, so the package is in the production install tree, not only in dev tooling. It runs only in Node (ESLint spawning processes) and is not part of the browser bundle, which limits real exposure to developer and CI machines — on Windows, which is this project's platform. Because the patched version is inside the existing semver range, a lockfile-only update (`npm update cross-spawn`) should resolve it without changing `package.json`. Do not run `npm audit fix --force`: it previously downgraded Aura (before round 2).
