# Sprint 9.3B.1 targeted security remediation and validation

Validation date: 2026-12-25. Verdict: **PASS WITH CONDITIONS**. Production and full npm audits report zero known vulnerabilities, with successful exits. The existing ESLint 9 support debt remains outside the authorized toolchain scope. Owner approval is still required for either proposed commit. Multi-clinic clinical production remains prohibited.

## 1. Executive summary

Resolved the two production blockers and all ten development-only affected package entries using supported transitive dependency resolutions. No direct dependency, package manifest, override, application source, backend dependency, schema or authorization behavior changed. Fresh isolated clean installation, 527 backend tests, 83 frontend tests, both production builds and all three existing Playwright harnesses passed. The 15 original Sprint 9.3B backend files, including its historical BLOCKED report and manifest, remain byte-for-byte intact. This report supplies subsequent acceptance evidence rather than rewriting that history.

## 2. Initial repository state

All three repositories were inspected before mutations, including branch, HEAD, index, unstaged/untracked paths, dependency manifests and the complete original backend commit manifest.

| Repository | Branch | Verified HEAD | Initial working tree |
| --- | --- | --- | --- |
| Backend | main | `75afe48babda29ea846bb94b9f3e812fd8a2dab1` | Exactly 15 reviewed 9.3B paths, unstaged/uncommitted |
| Frontend | main | `0d8a13d3049562c1ed6332337945efb408ca3bed` | Clean |
| Infrastructure | main | `2244867afd41d8112113e16af1d575b996e79dd7` | Clean |

All indexes were empty. No unexpected work was found. HEADs and indexes remain unchanged at closure.

## 3. Sprint 9.3B source preservation

Verified every original manifest path/hash at entry and closure, and independently recorded the SHA-256 of the original manifest itself. All 15 files and their hashes are unchanged. The [historical backend validation report](../../health-monitor-platform-backend/docs/sprint-9-3b-validation.md) remains its original December 23 evidence, finalized December 25. The [refreshed backend proposal](sprint-9-3b-1-backend-commit-manifest.json) contains the exact original 15 paths and their current hashes; its storage in frontend documentation avoids adding backend files or changing the historical manifest. Original 9.3B changes remain unstaged/uncommitted.

## 4. Fresh initial security audit

Fresh registry requests succeeded on December 25. `npm audit --omit=dev --json` failed with **2 affected package entries: 1 high, 1 moderate**. `npm audit --json` failed with **12 affected package entries: 8 moderate, 2 high, 2 critical**, including ten development-only entries. These represent **9 distinct advisory URLs**, not twelve independent advisories. The semver advisory has separate 6.x and 7.x range objects; six typescript-eslint entries propagate minimatch findings. `npm ls --all` and its JSON counterpart initially exited 0. Actual installed and locked versions matched. Machine-readable initial/final audit output is preserved in [audit evidence](sprint-9-3b-1-audit-evidence.json).

## 5. Verified security advisories

Official GitHub advisory pages and current npm registry package metadata were checked before selecting fixes. Ranges below describe this dependency tree; advisories may cover additional release lines.

| Package | Initial severity | Applicable range / selected fixed version | Official source |
| --- | --- | --- | --- |
| es-toolkit | High | `>=1.26.0 <1.53.1` → 1.53.1 | [GHSA-mc5p-3gj7-h877](https://github.com/advisories/GHSA-mc5p-3gj7-h877) |
| semver | Moderate | 7.x <7.8.6 and 6.x <6.3.2 → 7.8.6 / 6.3.2 | [GHSA-rfgr-cjwv-66j6](https://github.com/advisories/GHSA-rfgr-cjwv-66j6) |
| cross-spawn | Critical / high | 7.x <7.1.0, and >=7.0.4 <7.1.0 → 7.1.1 | [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m), [GHSA-m6qr-m48x-3xhh](https://github.com/advisories/GHSA-m6qr-m48x-3xhh) |
| cross-spawn | High | 7.x <7.1.1 → 7.1.1 | [GHSA-w3gc-668g-rf8f](https://github.com/advisories/GHSA-w3gc-668g-rf8f) |
| minimatch | Moderate | >=7 <11.0.1; >=7.4.0 <=11.0.7 → 11.0.10 | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249), [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) |
| minimatch (candidate-only) | Low | 11.0.6 through 11.0.9 → 11.0.10 | [GHSA-3924-r96c-gp9w](https://github.com/advisories/GHSA-3924-r96c-gp9w) |
| parse5 | High | Installed 8.0.1 affected; patch 8.1.1 | [GHSA-wp8c-jm64-5g84](https://github.com/advisories/GHSA-wp8c-jm64-5g84) |
| Vite | Critical | >=8.3.0 <8.3.7 → 8.3.7 | [GHSA-p4f5-76q4-ffq7](https://github.com/advisories/GHSA-p4f5-76q4-ffq7) |

The candidate-only low minimatch advisory is a tenth distinct advisory considered during remediation; it was absent from the initial installed 10.x tree. Candidate 11.0.8 was rejected after a real failing full audit. No application reachability or exploitability assessment was performed. Transitive/development classification does not establish harmlessness.

## 6. Production dependency remediation

`recharts@3.10.1 → es-toolkit@1.53.0` becomes **1.53.1**, supported by the parent's `^1.39.3` range. `next@16.4.5 → sharp@0.35.5 → semver@7.8.5` becomes **7.8.6**, within the existing supported 7.x range. No parent manifest change or override was needed. Next remains 16.4.5, React remains 19.3.1, Recharts remains 3.10.1. Both production advisory entries disappear from the fresh audit.

## 7. Development dependency remediation

Prioritized critical cross-spawn and Vite, then high parse5 and moderate semver/minimatch. `eslint@9.39.5 → cross-spawn` accepts **7.1.1** under `^7.0.6`; that version covers all three current advisories. `vitest@5.0.5` and `@vitejs/plugin-react@6.1.2` support **vite@8.3.7**. `jsdom@30.1.3` supports **parse5@8.1.1** under `^8.0.1`. Development semver 6.3.1 instances become **6.3.2** within existing parent ranges.

The original typescript-estree minimatch `^10.2.2` range could not accept a patched 11.x release. Updated the transitive, coordinated **typescript-eslint 8.72.1 → 8.73.0** family: that upstream release explicitly accepts minimatch `^11.0.1`. Version 8.72.2 still required 10.x; 8.72.3 was not published (registry E404, not audit unavailability). The parent `eslint-config-next@16.4.3` already accepts typescript-eslint `^8.56.0`. Selected **minimatch@11.0.10** to resolve every current advisory. No incompatible override was used. All six propagated typescript-eslint audit entries are gone.

These packages participate in lint execution/process spawning, test DOM parsing, Vitest transforms and local test/development servers; they may run with future CI credentials. Their development-only status was not used to dismiss risk. No future privileged CI safety is certified.

## 8. Dependency tree analysis

Initial `npm explain` covered es-toolkit, semver, cross-spawn, Vite, parse5, minimatch, typescript-eslint, typescript-estree and ESLint; full initial/final `npm ls --all` trees were captured. Five development semver6 paths belong to Babel core, Babel compilation targets, eslint-plugin-import, eslint-plugin-react and node-exports-info. Shared semver7 also serves parser/tooling consumers.

Vite's patched metadata requires rolldown `~1.2.18` and postcss `^8.5.32`. Rolldown requires exact OXC types 0.156.0 and matching platform bindings. parse5 requires entities `^9.0.0`. minimatch11 requires the new `@isaacs/nonrecursive-glob-match@1.1.0`; its existing brace-expansion5/balanced-match4 artifacts move with the parser subtree. These are necessary upstream child requirements. The new native TypeScript peer is explicitly optional and was not installed. Existing TypeScript5.9.3 satisfies typescript-eslint's supported `>=4.8.4 <6.1.0` range.

## 9. Selected remediation strategy

Selected supported lockfile-only transitive updates for every finding. Evaluated compatible child updates first, then the necessary upstream typescript-eslint minor; no direct parent manifest update or override remained necessary. Did not run `npm audit fix --force`, broad `npm update`, major framework migration or security suppression. Only `npm update semver` targeted its remaining compatible nested 6.x instances.

Resolution took place in an isolated reviewed source copy. Temporary exact development solver constraints were removed before validation; the final package.json is byte-identical to entry. npm12 lockfile-only inspection encountered its default remote-URL policy on an existing optional bundled package. Kept that policy active and used ordinary registry installs. Pruned unrelated solver hoisting/patch churn by restoring original compatible artifacts and scoping new parser/Vite requirements, then let npm revalidate the supported graph. A clean install reproduced it without rewriting either manifest or lock.

## 10. Exact dependency version changes

Every changed lock path, previous/new version, artifact integrity, scope, advisory, compatibility and reason is recorded in [the complete dependency inventory](sprint-9-3b-1-dependency-changes.json): **57 changed path entries across 40 package names**, all transitive. Path additions/removals include upstream subtree hoisting, not 57 newly added packages.

| Package/family | Previous | Final | Reason |
| --- | --- | --- | --- |
| es-toolkit | 1.53.0 | 1.53.1 | Production security patch |
| semver | 7.8.5 / 6.3.1 | 7.8.6 / 6.3.2 | Production/development security patches |
| cross-spawn | 7.0.6 | 7.1.1 | All current critical/high advisories |
| Vite | 8.3.5 | 8.3.7 | Critical security patch |
| parse5 | 8.0.1 | 8.1.1 | High security update |
| typescript-eslint and exact internal @typescript-eslint family | 8.72.1 | 8.73.0 | Upstream support for patched minimatch |
| minimatch (affected parser path) | 10.2.6 | 11.0.10 | All current applicable advisories |
| entities | 8.1.0 | 9.0.0 | Required by patched parse5 |
| rolldown and 15 @rolldown platform bindings | 1.2.15 | 1.2.18 | Required matching Vite child artifacts |
| @oxc-project/types | 0.155.0 | 0.156.0 | Exact rolldown requirement |
| Vite's nested postcss | 8.5.31 | 8.5.32 | Vite's patched minimum |
| @isaacs/nonrecursive-glob-match | Absent | 1.1.0 | Required minimatch child |
| brace-expansion / balanced-match / ignore | 5.0.12 / 4.0.4 / 7.0.14 | Same versions, moved paths | Supported parser/plugin subtree layout |

Unrelated minimatch3/5, root brace-expansion1.1.21, original ignore7.0.14 and Next's root postcss8.5.23 remain unchanged. Fifteen platform bindings reflect the portable lock's existing OS/CPU variants, not a Linux application-runtime test.

## 11. Package manifest and lockfile review

Reviewed the complete lockfile diff against the preserved original, including additions, deletions, moved paths, dependency/peer/engine metadata and artifact URLs/integrities. `package.json` is unchanged: zero direct version edits, no overrides or new scripts. All resolved packages remain HTTPS artifacts on registry.npmjs.org with SHA-512 integrity; no new registry, authenticated URL, secret or unexpected source. The only lock entries declaring lifecycle hooks remain original fsevents2.3.3 and unrs-resolver1.12.2. No new lifecycle hook was introduced. No application source or test assertion changed.

## 12. Clean installation validation

Removed only task-owned isolated node_modules and ran ordinary **`npm ci`**, not an ignore-scripts or force install, using npm12.0.2 and Node24.21.0. Exit0: 514 packages added, 515 audited, zero vulnerabilities. SHA-256 of package.json and package-lock.json remained identical before/after installation. `npm ls --all --json` exited0 with no invalid/extraneous/missing dependency errors.

npm12's unchanged default allowScripts policy blocked the two pre-existing fsevents/unrs-resolver hooks. No blanket lifecycle approval or policy bypass was applied; lint, tests and builds passed under that policy. npm also emitted the existing ESLint9 support warning. Reproducibility is established for this macOS environment and reviewed lock, not Linux runtime parity.

## 13. Final production audit

Fresh **`npm audit --omit=dev --json` after clean npm ci: exit0**, info0, low0, moderate0, high0, critical0, total0. Registry access succeeded. No severity filtering, suppression or omitted production packages were used. Evidence includes the complete final audit response and commands.

## 14. Final full audit

Fresh **`npm audit --json` after clean npm ci: exit0**, info0, low0, moderate0, high0, critical0, total0. This includes development dependencies. No remaining critical, high, moderate or low entries are hidden. The rejected intermediate minimatch candidate was not adopted.

## 15. Remaining vulnerabilities and blockers

No known npm vulnerabilities were reported by these successful current audits. The prior 9.3B clean-production-audit blocker is resolved by this evidence. There is no unresolved critical/high development finding requiring an exception. A clean audit is time-bound registry evidence, not proof that the application has no security vulnerabilities. Future advisories may change the result.

ESLint9.39.5 remains unsupported: [ESLint's official support table](https://eslint.org/version-support/) places the 9.x line at end of life on 2026-08-06. Its latest maintenance dist-tag does not imply ongoing support. This remains an explicit condition/debt; an ESLint10 migration and accompanying configuration/plugin compatibility review require separate scope. No complete lint/testing migration was attempted.

## 16. Frontend regression results

ESLint with zero warnings: PASS. TypeScript noEmit: PASS. Complete Vitest: **83 passed across 18 files**, no skipped/removed/weakened cases. Standard Next16.4.5 webpack production build: PASS. Image-mode production build (`HUMANTRIA_IMAGE_BUILD=1`): PASS. Image-mode build ran only after every standard-build browser harness exited. No compatibility source edits were necessary. React, Next, TypeScript, ESLint, Vitest and their direct manifest pins remain unchanged.

## 17. Backend regression results

Fresh Ruff: PASS. Strict mypy including ownership CLI: **101 source files PASS**. Complete pytest against newly allocated PostgreSQL: **527 passed**, no skips/failures, one existing TestClient deprecation warning. All PostgreSQL integration suites ran. Preserved coverage includes destination attestation (including optimized Python), read-only dry run, explicit mappings/associations, atomic five-child ownership propagation, full clinical/provenance/grant preservation, idempotency, lock contention/concurrent writers, rollback/resume/cancellation and lost-commit-acknowledgement verification. No backend source or dependency changed.

## 18. PostgreSQL and migration validation

Allocated a fresh task-labelled PostgreSQL17.11 container with random loopback port, random private credentials and tmpfs-only storage. No existing database or volume was used. New empty database upgrade through **0006** and Alembic no-drift check passed. Both migration-preservation/downgrade regression suites passed on newly created separate databases. Backfill tests used their attested task-only allocation/receipt mechanism; no destination bypass was added. Browser auth used a separate freshly allocated synthetic role/database upgraded to 0006 with no drift. Closure rechecked main revision0006/no drift.

Task-only cleanup verified the exact container ID, nonce, task labels, tmpfs and loopback binding before removal. The task container was removed and its three private credential files deleted. Sanitized audit/test/build/browser evidence and reviewed source copies remain under `/private/tmp/humantria-security93b1-1xi1a9ut`. No persistent volume or existing database was touched.

## 19. Playwright results

All three existing harnesses exited0 after the standard build completed: authentication/treatment, treatment demo and body-composition donut. Verified synthetic HTTPS OIDC/PKCE, opaque HttpOnly/Secure cookies, protected Next/API routes, patient grant and clinician selection, immediate revocation/logout, treatment timeline/provenance, chart/empty/error states and existing responsive/keyboard/touch assertions. Warmed identical-URL SSR requests stayed no-store and isolated across authorized patient, ungranted clinician and anonymous sessions. No browser token/storage or external identity/clinical request was used. Standard output was not replaced while any browser harness ran.

## 20. Security and privacy review

No real patient data, real identity provider, existing clinical database or clinical .env was accessed. Source copies excluded clinical configs and used fictional fixtures/task-only credentials. Credentials were private local artifacts and were never added to repository output. Existing PKCE/session/CSRF, patient authorization, clinic context/memberships, private/no-store responses, ownership constraints and synthetic destination attestation remain unchanged. No public backfill API, clinical authorization change, RLS, mandatory tenant_id, production migration, historical backfill, Azure operation, deployment, white-label work or Fitbit integration occurred.

## 21. Sprint 9.3B acceptance revalidation

| Original requirement | Current evidence |
| --- | --- |
| Exact 15 reviewed backend files | All original SHA-256 values, including historical report/manifest, preserved |
| Complete backend/synthetic regression | 527 passed; synthetic backfill boundary and recovery covered |
| Revision/no drift | 0006; fresh upgrade and Alembic checks passed |
| Complete frontend regression | 83 passed; lint/typecheck passed |
| Both frontend production builds | Passed sequentially with browser safety |
| All three browser harnesses | Passed, including warmed SSR cache isolation |
| Clean production dependency audit | Restored: exit0, zero findings |

The original functional/security-audit definition of done is now satisfied by the combined historical implementation and this new evidence. Historical BLOCKED statements remain accurate for their audit date and are not rewritten. Refreshed acceptance is **PASS WITH CONDITIONS**, retaining support/operational debt and the owner-review gate. This authorizes neither production clinical use nor Git operations.

## 22. Changed files by repository

Backend: exactly the same 15 original 9.3B files; **zero changes introduced by 9.3B.1**. Infrastructure: clean and unchanged. Frontend security implementation: **package-lock.json only**. Frontend documentation additions, identified separately:

- `docs/sprint-9-3b-1-security-remediation.md` (this report).
- `docs/sprint-9-3b-1-dependency-changes.json` (all lock path changes).
- `docs/sprint-9-3b-1-audit-evidence.json` (initial/final registry audit evidence).
- `docs/sprint-9-3b-1-backend-commit-manifest.json` (supplemental backend proposal).
- `docs/sprint-9-3b-1-frontend-commit-manifest.json` (frontend proposal).

A second clean `npm ci` synchronized the original frontend node_modules to the reviewed lock. Its production/full audits and installed-tree check also exited0 with zero findings. The tested source-copy bytes match the corresponding original source files. No package.json, source/test, migration, model, backend lock, infrastructure or historical report/manifest edit.

## 23. Separate proposed commit manifests

[Backend proposal](sprint-9-3b-1-backend-commit-manifest.json): `feat: add verified synthetic ownership backfill`, expected backend HEAD `75afe48`, exactly the original 15 backend paths/hashes. Stored here as supporting remediation documentation; its own hash is excluded from its self-reference. The original backend manifest remains historical and unchanged; its independently verified hash is included in the refreshed proposal.

[Frontend proposal](sprint-9-3b-1-frontend-commit-manifest.json): `fix: remediate vulnerable frontend dependencies`, expected frontend HEAD `0d8a13d`, exactly the reviewed lockfile plus five separately listed documentation files. Hashes cover all files except the frontend manifest's own self-reference. Neither proposal stages or commits anything. Separate explicit owner approval is required for either commit; no push is authorized.

## 24. Remaining technical debt

| Item | State |
| --- | --- |
| npm production/development findings | Resolved in current fresh audits; continue monitoring |
| ESLint9 support | EOL retained; separate major toolchain review needed |
| Terraform/TFLint executable validation | Outstanding; infrastructure unchanged |
| Linux application-container portability | Outstanding; macOS image-mode build is not Linux runtime validation |
| Backend TestClient | Existing deprecation retained |
| Membership role-removal audit history | Still absent |
| Platform administration revocation workflow | Still unimplemented |
| Production generated-column DDL review | Rewrite/lock/size operational review still required |
| Clinic-specific identifier uniqueness | Future reviewed schema/cutover design |
| Patient proxies/caregivers | Separate eligibility/cardinality/consent design |

## 25. Risks and limitations

Audits describe currently known advisories and cannot establish application exploitability, future safety or complete supply-chain assurance. ESLint9 remains unsupported. Validation used local macOS, task-owned Docker/PostgreSQL and fictional fixtures. It did not establish Linux application runtime parity, production maintenance/load guarantees, restoration procedures, RLS or complete tenant clinical isolation. Synthetic backfill still assumes trusted local OS/Docker and uses table-wide locks; no real cutover was attempted. Dependency major changes below patched parents (entities9/minimatch11) are supported upstream and regression-tested here, not forced across incompatible parent constraints.

## 26. Readiness for Sprint 9.2B

The dependency-audit prerequisite is restored and the existing [9.2B implementation contract](../../health-monitor-platform-backend/docs/sprint-9-2b-implementation-contract.md) remains planning only. Sprint 9.2B has not begun. Explicit owner approval is required before implementation. Tenant-aware writers/imports, explicit patient permissions/grants, operational cutover and recovery remain necessary before real backfill or mandatory ownership. RLS remains a later reviewed scope. **The application is not ready for multi-clinic clinical production use.**

## 27. Final verdict

**PASS WITH CONDITIONS**: both production/full audits are clean, all mandatory regressions/builds/browser/migration checks passed, and the original 9.3B backend scope remains intact. Retain the explicit ESLint support/operational debt and owner approval gates. No staging, commit, push, deployment or 9.2B implementation occurred. Stop here pending owner review.
