# HealthSync clinical charts POC

Review date: 2026-10-30 (America/Sao_Paulo).

## Availability inspection

Inspection used source code, existing import-validation reports and synthetic
fixtures only. No original archive, private environment files, clinical database,
or real-data endpoints were opened. The prior Sprint 2.4 aggregate report confirms
persisted sleep, ordinary/resting heart rate and step records. This confirms metric
presence at that earlier validation, not current retention, usable nightly stages,
continuous observation, or availability in every selected period/source.

| Metric | Evidence and implemented presentation | Limits |
| --- | --- | --- |
| Sleep duration per night | Persisted sleep records reported; line chart of unioned asleep intervals per source | Requires recognized asleep categories; time in bed excluded. UTC noon-to-noon buckets labelled by ending date may include naps. Conflicts, unknown categories and query-truncated nights are null. Recorded intervals do not establish complete-night monitoring. |
| Observed mean/minimum/maximum heart rate | Persisted heart-rate records reported; three daily lines per source, bpm | Arithmetic sample mean, not continuous or time-weighted mean. Unequal sampling and absent days remain visible. Valid/rejected sample counts are available. |
| Heart rate during identified exercise | Unavailable | Importer/model do not persist workout sessions. High pulse cannot identify exercise. No workout inferred and no new import process added. |
| Resting heart rate | Persisted dedicated resting-rate records reported; separate daily mean/min/max lines, bpm | Uses only the imported resting-rate metric; no inference from ordinary heart rate. Same sampling limitations. |
| Sleep stages | Conditional stacked core/deep/REM bars, hours | Historical metadata does not establish complete categories. Bars require all three stages, no conflicts and coverage of the full recorded asleep union. Unknown/incomplete nights remain null. Awake and in-bed are not added to asleep duration. |
| Daily steps by source | Persisted step records reported; selected-source line of observed subtotal | Sum only valid, non-overlapping, positive-duration intervals within one UTC day/source. Gaps mean subtotal, never complete daily activity. Cross-midnight, partial query days, overlap and unusable records have no subtotal. Separate table keeps the stricter full-day total. Sources are never combined. |

The importer recognizes sleep categories but does not guarantee they exist in any
specific export. No schema, migration, clinical infrastructure or permission
change was required. Existing authorization dependencies remain in use.

## Read API surface

The workspace already contained these four chart routes at inspection; they were
reused, not duplicated. No additional endpoint was needed during this completion.
All are GET under `/api/v1/patients/me`, with required inclusive `from`, exclusive
`to`, UTC dates/aware instants and a maximum 366-day period:

- `/heart-rate-trend`
- `/resting-heart-rate-trend`
- `/sleep-nights`
- `/steps-by-source`

They use existing patient/organization scope, bounded results and no-store/error
handling. The step chart contract now also exposes nullable `observed_steps`,
leaving the existing complete-day `steps` semantics unchanged. OpenAPI/TypeScript
contracts and the Postman collection were updated. No endpoint was called against
real data.

## Frontend behavior and completed fixes

Recharts line charts reuse `ClinicalChart`; stages use stacked bars. Each chart
shows period, explicit UTC, unit, selected source identity and an exact-value table.
Missing dates are null and lines do not connect across gaps. Sources with no usable
values now show an explicit message while retaining the table/source selection.
The step chart now shows the observed subtotal and explains partial-day coverage.
Weight percentages use the existing decimal-safe formatter capped at two places;
original values remain intact.

API-mode defaults use the latest available metric metadata and a trailing 30-day
UTC window, not fixed September dates. The heart page now selects the latest of
ordinary/resting metrics, including when only resting samples exist. Empty metrics
use the current UTC window. Explicit period parameters are validated before reads.
Apple Health demo samples remain in September. The `/peso` demo filter now also
covers the separately identified historical-assessment and treatment fixtures
from 28 August through 30 October; see the treatment follow-up report.

## Validation

- TDD: new source-empty-state and resting-only period tests failed for the expected
  missing behavior before fixes, then passed. The existing red backend subtotal
  test reproduced the absent field; implementation now passes it.
- Backend: `ruff check .`, `ruff format --check .`, `mypy` passed;
  complete `pytest -q`: **233 passed**, no skipped tests.
- Backend tests used only a newly created PostgreSQL 17 container with tmpfs,
  synthetic database and existing unique-schema/transaction fixtures. No clinical
  or development database was selected.
- Frontend: `npm run lint`, `npm run typecheck`, `npm test` passed;
  **45 tests across 9 files**. Contract export/generation passed.
- Synthetic chart fixtures regenerated from backend services without a database.
- Browser smoke passed: six demo pages, 12 desktop/mobile layout checks,
  rendered line/stage charts and exact-value tables, no-store headers, no browser
  storage, no external requests and no uncaught page errors. No screenshots saved.

No real-environment preflight is claimed. Before any future real-data request,
recheck the isolated environment, effective role/scope, access/logging/network/TLS
controls, current authorization and retention/operating lease. The historical
import authorization does not by itself authorize new chart reads or deployments.
No real-data changes, schema changes, commits, pushes or external deployments.

## Local visual review

From `health-monitor-platform-frontend`:

```sh
PORTAL_MODE=demo npm run dev -- --port 3187
```

Open `http://127.0.0.1:3187`. Review `/peso`, `/sono`,
`/frequencia-cardiaca` and `/atividade` at desktop/mobile widths. Change source,
expand exact tables and select periods within 2026-09-01 to 2026-10-01 (exclusive).
Check that exercise is explicitly unavailable and missing values stay absent.
This mode uses only labelled synthetic fixtures and makes no clinical API calls.

Optional automated browser check against this demo server:

```sh
SMOKE_ORIGIN=http://127.0.0.1:3187 node scripts/chart-smoke.mjs
```

## Treatment follow-up addition

The body-evolution page also includes a separate synthetic treatment demonstration.
See [treatment-follow-up-poc.md](treatment-follow-up-poc.md) for provenance,
medication/symptom/consultation behavior, persistence limits and local review.
