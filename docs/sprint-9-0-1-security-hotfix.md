# Sprint 9.0.1 — security hotfix and baseline closure

Review date: December 5, 2026 (America/Sao_Paulo).

## 1. Executive summary

**PASS WITH CONDITIONS.** Next.js was patched from 16.4.3 to the independently verified stable 16.4.5 security release. Production audit now reports zero vulnerabilities, both production builds exit zero, all unit suites pass, and the three existing browser harnesses pass with a new cross-session/no-store regression. The missing frontend local baseline is eligible under the owner's explicit execution authorization. Existing backend/infrastructure baselines are preserved, not duplicated. Full audit still exits 1 for eight pre-existing development-only findings; these are disclosed and assessed below, not suppressed or presented as fixed.

No unrelated dependency upgrade, audit fix, override, exception, check suppression, real clinical-data access, Azure operation, deployment, push, history rewrite or multi-tenant implementation occurred. Sprint 9.1 has not started.

## 2. Initial repository checkpoint

All repositories were on main. Backend HEAD was 84478d5a1972d0e06b5241e67f59b4102c46ac99 and infrastructure HEAD was 2244867afd41d8112113e16af1d575b996e79dd7, both clean. Their previous baseline commits actually existed. Frontend had an unborn main branch, no staged files and 130 reviewed untracked files after privacy remediation. Existing remotes and unrelated work were preserved. The hotfix changed package.json, package-lock.json and the synthetic auth browser harness; the final first-commit whitespace check also required removing one pre-existing blank line at EOF in scripts/export-contracts.mjs, without changing its code; newly added files are this report, the complete dependency-change inventory and the reviewed baseline manifest.

## 3. Independent advisory verification

The Next.js November 2026 security release, GitHub Advisory Database and npm registry metadata identify 16.4.5 as patched. GHSA-f3mh-rxg3-f5g2 covers affected 16.x releases through 16.4.4; GHSA-mfr8-8qww-v76h covers 16.3.0 through 16.4.4. GitHub/npm classify the reported entries as moderate; the maintainer release discusses varying impact severities. The production audit of the original lock identified next as a direct production dependency affected by these and related Next advisories.

- https://nextjs.org/blog/november-2026-security-release
- https://github.com/advisories/GHSA-f3mh-rxg3-f5g2
- https://github.com/advisories/GHSA-mfr8-8qww-v76h
- https://registry.npmjs.org/next/16.4.5

Confirmed package-version exposure is distinct from demonstrated exploitability. Source inspection found explicit no-store/dynamic rendering and no use-cache/unstable_cache combination or explicit Edge runtime route declaration in the inspected source. No security incident or exploit was demonstrated. The patch was still required; configuration observations were not used as an audit exception.

## 4. Target version and compatibility

16.4.5 was evaluated first and selected because it is the smallest verified patched stable release in the existing 16.4 line and the resulting production audit is clean. Registry metadata requires Node >=20.9.0 and supports React ^19.0.0. Existing Node 24.21.0, React/react-dom 19.3.1 remained unchanged and passed fresh installation, type checking, builds and browser regression. eslint-config-next 16.4.3 has no Next runtime peer requirement, so it was retained rather than upgraded unnecessarily.

## 5. Complete dependency change inventory

See sprint-9-0-1-security-dependency-changes.json. Exactly ten locked package entries changed from 16.4.3 to 16.4.5: next, @next/env, and the eight @next/swc platform bindings. Only next changed in the direct package manifest. All other locked versions and the graph's package-entry set were preserved. Required environment/native compiler packages follow the exact Next patch; React, ESLint, TypeScript, Recharts and all unrelated packages were not upgraded.

Registry tarball URLs and SHA-512 integrity metadata were verified. The initial npm package-lock resolution encountered EALLOWREMOTE while processing an existing optional registry tarball. No remote-policy permission was broadened: the ten targeted lock entries were regenerated from authoritative registry package metadata, retaining the rest of the graph, then accepted by an unmodified-policy fresh npm ci. No allow-remote override or audit exception was introduced.

## 6. Reproducible fresh installation

A new reviewed scratch frontend workspace contained only source/configuration examples, tests, scripts and contracts; no .env, clinical export or historical screenshots were copied. It started without node_modules and used the updated lock, an empty user npm configuration and a private task cache. npm ci exited zero and installed 513 packages. A second npm ci in the actual checkout also exited zero; installed/locked required versions match, and the checkout now runs Next 16.4.5 rather than retaining old node_modules. No fresh-install result was inferred from an existing dependency directory.

Warnings retained: ESLint 9.39.5 is deprecated/unsupported per its package notice; npm's default lifecycle policy blocked fsevents and unrs-resolver scripts. Those controls were not relaxed. Lint, tests and builds passed with that policy. Optional non-host platform packages need not be installed. Production dependency audit is zero; installation's eight-vulnerability notice belongs to the unchanged development graph, not production.

## 7. Frontend regression

ESLint PASS; TypeScript PASS; complete Vitest **83 passed, 0 failed, 0 skipped, 18 files**. Existing assertions were not weakened or removed. The new browser checks add security coverage without changing the unit-test count. No product runtime/authentication code was modified.

## 8. Production builds

- Standard npm run build in the clean installation: exit 0.
- HUMANTRIA_IMAGE_BUILD=1 npm run build: exit 0.
- Actual checkout standard build after installation: exit 0.

All identify Next 16.4.5 and complete compilation, type checking, trace collection and route generation. There was no SecurityFatalError or ignored nonzero build result. The standard standalone artifact was exercised by synthetic browser tests. The image variant validates existing build-time aliases; no Docker image was deployed, and Linux/container deployment portability is not claimed from a Darwin host build.

## 9. Security audit results and development findings

Production npm audit --omit=dev: **exit 0; zero informational, low, moderate, high or critical findings**. Full npm audit: **exit 1; seven moderate and one critical development-only package findings**. The original full audit had these same eight plus next; the hotfix removed next without introducing another vulnerable package. No full-audit PASS is claimed.

Remaining packages are cross-spawn; minimatch; typescript-eslint; @typescript-eslint/eslint-plugin, parser, type-utils, typescript-estree and utils. Dependency-path inspection found cross-spawn 7.0.6 under development ESLint, and affected minimatch 10.2.6 through the development TypeScript-ESLint/ESTree chain. Other minimatch versions in the lock are separate instances and are not conflated with that affected path.

Risk assessment: npm assigns the cross-spawn aggregate critical severity. Its published command/argument-injection issues concern Windows batch/command handling with untrusted inputs; the current validated host is Darwin, so no Windows exploitability is established. It still matters for future Windows developer/CI execution and supply-chain handling. The minimatch/TypeScript-ESLint chain can affect glob matching, resource use or literal-pattern expectations during tooling; it should not process untrusted code/patterns with privileged CI credentials without separate review. Production audit does not include these development paths; this does not make development tools risk-free.

- https://github.com/advisories/GHSA-w3gc-668g-rf8f
- https://github.com/advisories/GHSA-c859-jr93-m5j4

These pre-existing toolchain findings require a separately scoped development-tooling security update, not a concealed override or broad upgrade during the targeted Next patch. No Windows or hostile-contributor CI security certification is claimed. The owner's production-zero requirement is met; full-tree zero is not.

## 10. Authentication and Playwright

All three existing harnesses passed using only newly allocated credentialed synthetic PostgreSQL and fictional fixtures:

- Auth/treatment: HTTPS synthetic OIDC Authorization Code/PKCE, opaque HttpOnly/Secure session, patient authorization, clinician selection, sharing/revocation, logout, no browser tokens/storage or external requests, timeline metrics, dose changes, explicit phases, filters, empty/error states and responsive layouts.
- Treatment demo: six fictional administrations, selected details, observed weight/body source separation, missing muscle, independent event markers, period states and in-memory symptom reset.
- Donut demo: exact fictional masses/percentages, assessment selector, arithmetic remainder distinct from muscle/lean mass, missing/empty periods, keyboard/touch and responsive layouts.

The focused new regression warms an identical clinical SSR URL in the patient session and then requests it from an independent ungranted clinician and anonymous session. It asserts no-store headers; denied clinician HTML contains no patient marker; anonymous access reaches login; patient data remains available only to the authorized session. It also checks opaque cookie values do not appear in clinical response HTML/headers. Existing CSRF, sharing/revocation and logout checks remain; no authorization bypass was introduced. This is regression evidence for current application sessions/caching, not proof of isolation for a future multi-tenant architecture.

## 11. Backend/PostgreSQL regression

Ruff PASS, mypy PASS (68 files), full pytest **320 passed, 0 failed, 0 skipped**. Existing Starlette/httpx TestClient deprecation warning remains. A new sprint-owned PostgreSQL 17 container used tmpfs, disabled Docker logs, separate generated credentials and a random loopback port. Actual database/user and zero public tables were confirmed before running existing 0001 → 0002 → 0003 → 0004 migrations. Actual revision is **0004**, Alembic check found no drift. The E2E database/credentials were separate and independently verified before migrations.

All backend candidate hashes match the initial checkpoint; application, authentication and migration files were not altered. No real/development clinical database, persistent clinical volume, export or backup was used.

## 12. Infrastructure

HEAD 2244867afd41d8112113e16af1d575b996e79dd7 and every reviewed source hash remain unchanged. The existing sensitive-file/scope scanner passed on 22 files. Pinned Terraform 1.13.5/AzureRM 5.13.0 remain unchanged; Terraform/TFLint executables are unavailable, so no executable Terraform validation is claimed. No Azure authentication, plan, apply, provisioning, deployment or remote-state operation occurred.

## 13. Final privacy/security review

The candidate frontend tree was reviewed for private keys, concrete credentials/tokens, environment files, personal paths, clinical exports, dumps, local databases, screenshots and infrastructure state/plans. Safe examples, lockfiles, reviewed generated source contracts, independently synthetic fixtures and source remain versioned. Historical screenshots, node_modules, .next, caches and private task configuration are excluded. Fixture generator inputs and outputs were unchanged by this hotfix. The retained synthetic provenance checks and passing complete suite/browser checks remain applicable; no historical observations were reintroduced.

The updated manifest contains only reviewed relative paths, hashes, commit eligibility and existing baseline references. Its own hash is deliberately omitted to avoid self-reference. The complete staged tree must match it before committing. No npm override, suppression, audit exception, forced audit fix or dependency-security bypass was used. The remaining development audit findings are explicitly disclosed.

## 14. Local Git baseline references

Backend baseline: 84478d5a1972d0e06b5241e67f59b4102c46ac99 — chore: establish Sprint 8 validated backend baseline.

Infrastructure baseline: 2244867afd41d8112113e16af1d575b996e79dd7 — chore: establish Humantria infrastructure baseline.

Frontend: the local commit containing this report, using chore: establish Sprint 8 validated frontend baseline. Its exact resulting SHA is returned in the final delivery; it cannot be embedded in its own contents. Existing backend/infrastructure commits are preserved and no duplicate baseline commits are needed. No push, tag, remote creation/configuration or history rewrite is authorized or performed.

## 15. Working-tree preservation

The frontend first commit includes the previously reviewed/remediated source tree, the targeted dependency patch, the focused browser regression and these safe audit documents. Package.json, package-lock.json and scripts/auth-smoke.mjs changed for the hotfix; scripts/export-contracts.mjs received only the pre-existing EOF whitespace correction required by git diff --check. Backend and infrastructure remain clean and unchanged. Post-commit status, exact SHA and file count are verified in the final delivery. Ignored local environments, dependencies/build artifacts and historical screenshots remain excluded, not discarded.

## 16. Remaining risks/conditions

Eight development-only audit findings and the unsupported ESLint package notice require separately authorized toolchain maintenance. Windows/hostile CI applicability was not exhaustively tested. Terraform execution and Linux image portability remain unverified. Real-data clinical validation still requires separate current authorization/retention; none was attempted. No claim of a completely vulnerability-free dependency graph or operational deployment readiness is made.

## 17. Sprint 9.1 readiness

The local baseline is eligible for closure after production security and functional gates. Shared application/schema, clinic memberships, tenant-owned records, RLS, white-label configuration and administrator clinical-access restrictions remain future proposals. The application is still single-organization and no multi-tenancy was implemented. Sprint 9.1 requires explicit owner approval and is not started here.

## 18. Verdict

**PASS WITH CONDITIONS:** patched supported Next version, clean production audit, successful fresh installation, both successful builds, complete regression, synthetic browser validation and preserved backend/infrastructure baselines. Conditions are transparent development-toolchain findings and unavailable infrastructure/runtime portability verification, not unresolved production dependency advisories. Complete only the eligible local frontend baseline commit, report actual SHAs/status, clean up this run's synthetic resources and stop. No remote push.
