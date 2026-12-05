# Sprint 5 — HealthSync branding, live integration and access architecture

Validation date: October 26, 2026 (America/Sao_Paulo).

**Result: PASS for the synthetic local scope.** HealthSync identity is implemented;
the real Next.js → FastAPI → PostgreSQL path passed with exclusively synthetic
records. The access architecture is a review proposal, not implemented medical
user authentication. This is not production or real-data readiness approval.

## Preparation and preservation

Read the complete `CLAUDE.md` in both repositories, backend analytics documentation,
Sprint 3/Sprint 4 validation reports and the four actual OpenAPI operations and
schemas. No workspace `AGENTS.md` was found. Both repositories already contained
uncommitted work; no reset, checkout, commit or push was performed.

The backend required no application change. The integration runner compared its
source/documentation fingerprints before and after execution, excluding private
environment files and generated caches: unchanged. Existing migrations, endpoints,
models, repository/package names and Postman collection remain unchanged. No new
identity table, migration, dependency or authentication provider was introduced.

No clinical archive, private clinical credential file or `validation_real`
connection was accessed. No existing backend container/network/volume was selected
for any command. This is an operation-target/source-preservation check, not a fresh
inspection or database-count audit of the clinical/development environments.

## Files changed in this sprint

All paths are relative to `health-monitor-platform-frontend`:

| Path | Sprint 5 change |
| --- | --- |
| `src/components/sidebar.tsx` | Original H/pulse SVG mark, HealthSync wordmark, preserved navigation and positioning |
| `src/app/layout.tsx` | HealthSync title/template, description, applicationName, favicon and header/footer identity |
| `src/app/icon.svg` | Original SVG favicon; no external image or brand asset |
| `src/app/page.tsx` | Requested Portuguese positioning copy |
| `src/app/globals.css` | Blue primary color and teal secondary identity; existing layouts retained |
| `src/components/analytics-ui.tsx` | Consistent HealthSync empty-state identity |
| `src/lib/decimal.ts` | Exact string expansion of scientific Decimal notation with bounded work |
| `src/lib/presentation.ts` | Formats PostgreSQL Decimal zero/scientific values without floating-point rounding |
| `src/lib/validation.ts` | Accepts the scientific Decimal notation permitted by actual API values |
| `tests/branding.test.tsx` | New identity, navigation and metadata tests |
| `tests/presentation.test.ts`, `tests/contracts.test.ts` | Scientific Decimal regression coverage |
| `scripts/integration.py` | New disposable synthetic database/runtime/check runner |
| `scripts/integration-smoke.mjs` | Real HTTP/browser checks in healthy, permission-failure and unauthorized phases |
| `scripts/smoke.mjs` | Preserved demo checks, plus branding/favicon checks; separate Sprint 5 screenshots |
| `package.json` | Adds `npm run integration`; technical package name unchanged |
| `README.md`, `docs/local-development.md` | Product name, integration instructions and security limitations |
| `docs/healthsync-access-architecture.md` | Domain model, diagram, access/consent/session proposal and alternatives |
| `docs/screenshots/sprint-5/*.png` | New synthetic demonstration and integration evidence |
| `docs/sprint-5-validation.md` | This report |

Sprint 4 screenshots and report remain intact. `CLAUDE.md`, the generated OpenAPI
snapshot/TypeScript declarations and dependency lockfile were not changed.

## Branding

The portal now uses **HealthSync** and the positioning:

> Seus dados de saúde conectados a quem cuida de você.

The SVG H/pulse symbol and typographic mark were authored for this repository.
Blue identifies the main actions/navigation, teal the secondary brand/chart
accents, and the light layout preserves the four functional Sprint 4 pages.
Metadata, favicon, navigation, overview presentation, empty-state attribution and
institutional copy share the identity. The original technical repository/package
names and backend API title remain unchanged. Commercial/trademark availability
has not been verified; no exclusivity is claimed.

## Synthetic integration environment

The reusable runner creates only new resources, with a unique `healthsync-sprint5-`
prefix. It refuses a non-local Docker endpoint and uses the existing local
`postgres:17` image; no image pull or external deployment occurs.

| Resource/control | Evidence |
| --- | --- |
| Database | New `healthsync_sprint5` in a newly created PostgreSQL 17 instance; `current_database()` checked |
| Storage | New container tmpfs, 512 MiB bound; no existing or named volume mounted |
| Network | New dedicated bridge, only the new database attached; host database publication `127.0.0.1` on an allocated port |
| API | Separate host Uvicorn `app.main` process on an allocated `127.0.0.1` port; access logs disabled, critical-only server logging |
| Frontend | Separate production Next.js process in `PORTAL_MODE=api`, loopback and newly generated server capability |
| Runtime identity | New `sprint5_reader`; effective identity queried; no SUPERUSER, CREATEDB, CREATEROLE or BYPASSRLS; no TEMP |
| Table privileges | SELECT present and INSERT/UPDATE/DELETE/TRUNCATE absent on all four application tables |
| Data setup | Existing migrations and synthetic-only generated archives through the existing import service, using the setup credential |
| Scope fixtures | Authorized patient, same-organization peer and different-organization peer; foreign weight/step records overlap the queried September period |
| Credentials | Fresh generated setup/runtime passwords and bearer capability; no private credential file read; no secret values printed |
| Logging | New PostgreSQL Docker log driver `none`, statement/error-parameter controls; process-log canary scans pass |
| Teardown | Only runner-owned processes/container/network stopped and removed; tmpfs discarded; no synthetic fixture remains in a shared database |

The initial migration's existing non-sensitive POC patient is separate from the
new authorized synthetic patient. Backend pytest cases use their existing unique
schemas and fixtures on this same new PostgreSQL instance; the live API reads the
new seeded public-schema scope. POC runtime variables are excluded from the test
subprocess so they cannot override the tests' established fixture identity.

The dedicated bridge is not an outbound firewall or protection against Docker
administrators. API/database transport is local and unencrypted in this
synthetic-only harness; no TLS or real-data security certification is implied.

## Real HTTP and browser evidence

These operations ran against the actual existing FastAPI application and new
PostgreSQL; they were not mocked API responses. The frontend's server API client
performed the authenticated calls and accepted the responses through Zod.

| Backend GET suffix under `/api/v1/patients/me/` | Backend HTTP | Frontend path | Browser result |
| --- | --- | --- | --- |
| `health-summary` | 200; no-store | `/` | Latest synthetic weight, real zero step sample, missing indicators and stale labels |
| `weight-trend?from=2026-09-01&to=2026-10-01` | 200; no-store | `/peso` | Two selected samples, original decimal precision, API-provided changes and source |
| `activity-summary?from=2026-09-01&to=2026-10-01` | 200; no-store | `/atividade` | Mixed-source day remains ambiguous/null; a separate complete zero day remains zero |
| `data-quality` | 200; no-store | `/qualidade` | Scoped counts, dates, sources, availability and limitations |

The live operations and four primary response schemas matched the local OpenAPI
snapshot exactly. All four frontend pages returned HTTP 200,
no-store headers, HealthSync metadata, and no integration error state after their
content finished rendering. Server-rendered HTTP 200 is the page transport status;
backend 401/413/500 remain visible as sanitized UI errors rather than changing the
page transport status or substituting demo data.

Additional assertions:

- A narrower one-observation weight period produces unavailable changes; an empty
  August window produces the real empty state. The native date-form submission
  remains covered by the retained demo browser smoke.
- The backend's actual 10,000-row cap was exercised with 10,001 generated January
  observations: HTTP 413 and the correct narrower-period UI message.
- Invalid backend period input returned HTTP 422. The frontend rejects invalid
  dates before fetching; its 422 response-message branch remains unit-tested.
- Missing and invalid capabilities returned HTTP 401 on each endpoint. A separate
  frontend process with a wrong capability showed unauthorized errors on all four
  pages, without silently enabling demonstration mode.
- Temporarily revoking SELECT on `patients` from **only the new synthetic role**
  exercised the existing backend boundary: real HTTP 500, fixed frontend messages
  on all four pages and no raw database exception. The grant was restored.
- Patient override queries returned 400 on every endpoint. Other-patient canaries
  were absent from API responses and rendered HTML. Exact summary/quality counts
  were 10,003 authorized weight records and 3 authorized step records; the selected
  September trend contained 2. Foreign overlapping records in the same and a
  different organization did not affect those results.
- Runtime was SELECT-only, and all four public-table row counts stayed unchanged
  across the read/error checks. Controlled grant changes were setup-only catalog
  changes in this disposable instance, not writes to application records.
- Every observed browser request stayed on its frontend origin. No browser
  Authorization header exposed the capability; HTML and `.next/static` scans
  contained neither the generated runtime token nor the credential variable name.
  Browser local/session storage remained empty.
- Temporary backend/frontend process logs contained none of the generated
  credentials or synthetic source canaries. Application telemetry was disabled
  with `NEXT_TELEMETRY_DISABLED=1`; no external font/analytics request was made.

## TDD, findings and final checks

Two new branding tests failed against the former identity before implementation.
Two Decimal regression tests then failed against `0E-12`/scientific API strings
before the precision fix. All former tests were retained; no assertion was removed
to obtain PASS.

Integration exposed an actual Sprint 4 limitation: Pydantic/SQLAlchemy Decimal
zero can serialize as `0E-12`. Plain-decimal-only formatting displayed a real zero
as unavailable, and the weight validator also rejected scientific notation.
String-based exponent expansion now preserves exact text precision, including
small nonzero decimals, and rejects excessive display expansion. No clinical
calculation or backend normalization rule changed.

Harness findings were also resolved: Docker did not publish the requested port
on an `internal` network in this local setup, so the disposable harness uses a
dedicated bridge plus loopback publication; test identity variables were separated
from runtime variables; browser assertions now wait for streamed page content and
include the indicator's unit when selecting its value. Initial failed attempts
were stopped and their runner-owned synthetic resources removed.

| Check | Final result |
| --- | --- |
| Frontend `npm run lint` | PASS; zero warnings |
| Frontend `npm run typecheck` | PASS; strict TypeScript |
| Frontend `npm test` | **33 passed**, five files; 3.56 seconds; all prior 29 retained |
| Frontend `npm run build` | PASS; four dynamic pages and original static SVG favicon |
| Frontend `npm run smoke` | PASS; four routes × four widths, filter interaction, invalid period, keyboard skip, chart, favicon and HealthSync titles |
| Demo network trap | 0 requests; demo remains the default |
| Build-time synthetic secret canary | Absent from browser assets, HTML and browser requests |
| `npm run integration` | PASS; real HTTP healthy/failure/unauthorized phases and teardown |
| Backend Ruff check | PASS |
| Backend Ruff format check | PASS; 55 files |
| Backend mypy | PASS; 40 source files |
| Backend full pytest | **204 passed**, zero skipped; final integration run 4.18 seconds |
| Existing Alembic upgrade on new synthetic database | PASS; existing revisions only |
| Alembic check on synthetic database | PASS; no new upgrade operations detected |
| Backend source/documentation fingerprint | Unchanged before/after runner |
| Effective role, scope, read-only counts and process-log scans | PASS |

The Python integration helper also passed Ruff checks/formatting. No unresolved
test, lint, build or integration failure remains.

## Screenshots

All captures use exclusively synthetic values. Current screenshots live in a
Sprint 5 subdirectory so historical Sprint 4 evidence is not overwritten.

- [HealthSync demonstration overview](screenshots/sprint-5/overview-1440.png)
- [HealthSync mobile demonstration](screenshots/sprint-5/overview-390.png)
- [Live synthetic overview](screenshots/sprint-5/integration-health-summary.png)
- [Live synthetic weight](screenshots/sprint-5/integration-weight-trend.png)
- [Live synthetic activity](screenshots/sprint-5/integration-activity-summary.png)
- [Live synthetic data quality](screenshots/sprint-5/integration-data-quality.png)

The overview/identity and live zero presentation were visually inspected. Automated
layout bounds passed at 1440, 1024, 768 and 390 px. This is not a complete WCAG or
multi-browser certification; Chromium is the exercised browser.

## Access architecture deliverable

[HealthSync access architecture](healthsync-access-architecture.md) includes the
Organization, Doctor, Patient, UserIdentity, Consent and DoctorPatientAccess model,
explicit membership/patient-organization links, an ER diagram and minimal proposed
constraints. It separates authentication from authorization; covers deny-by-
default tenant/patient scoping, individual sessions, purpose-bound grants,
revocation, auditing, IDOR, LGPD review and managed/self-operated alternatives.

The recommendation is to approve domain/consent boundaries and evaluate a managed
OIDC option against operational, privacy and cost requirements in Sprint 6.
No provider was selected or contacted and no medical authentication, identity
migration or new table was implemented. Legal/privacy references are linked in
the proposal; it is not a legal compliance opinion.

## Local review and limitations

The existing **frontend demo process only** was refreshed after verifying its PID's
working directory, and HealthSync is available on **http://127.0.0.1:3000** with
explicit demo mode and empty API URL/token. No backend service or another project's
process was restarted. The live integration processes/database were discarded;
reproduce them with `npm run integration` after `npm run build`.

- The frontend still has no end-user medical authentication. Loopback, synthetic
  records and a private server capability do not establish production readiness.
- Sharing/grants/consent/RLS architecture remains a proposal. The existing POC's
  configured patient/organization predicates provide the tested application scope;
  no new tenant RLS policy was implemented.
- The synthetic harness uses local non-TLS PostgreSQL, transient setup credentials
  and existing test helpers. It must never be repurposed to use a clinical URL,
  archive or volume. Its guarded setup always creates its own destination.
- HTTP 422 is exercised directly on the backend and mapped by unit tests; invalid
  frontend form inputs intentionally stop before the backend. Malformed successful
  API bodies remain mocked-response contract tests, not injected production routes.
- Demo's fixed September 2026 period and existing overview preview are unchanged.
  Geometry uses JavaScript numbers; exact displayed decimals remain strings.
- No claim is made about all possible external traffic, framework-wide logging
  safety or production security; the evidence covers the tested local paths.

Review the branding, live-contract behavior and proposed domain boundaries before
planning Sprint 6. Existing real-data retention obligations are unchanged. No
clinical import, clinical backup/copy/cleanup, external deployment, commit or push
was executed. **Stop for user review; Sprint 6 is not started.**
