# Sprint 4 — Medical portal frontend MVP validation

Validation date: October 26, 2026 (America/Sao_Paulo).

**Result: PASS for the synthetic demonstration MVP.** All four pages, strict
TypeScript, runtime contract validation, error states, responsive layouts and
local production build passed. No real clinical data or real-validation runtime
was accessed. The backend was not modified.

## Preparation and scope

Read the complete frontend/backend `CLAUDE.md`, backend analytics documentation,
Sprint 3 validation and the application's actual OpenAPI contracts. No `AGENTS.md`
was found in the workspace. The frontend initially contained its Git metadata and
an untracked `CLAUDE.md`; no existing application, dependency configuration or
components were overwritten. That guidance file remains unchanged. Existing
uncommitted backend work was preserved.

The backend OpenAPI document was exported through `app.openapi()` in its existing
Python environment, without starting an API, creating a database session or
writing bytecode. Only the four analytics paths were retained. Reading source
and running pure synthetic fixture-generation functions does not constitute a
live deployment or clinical-environment audit.

## Delivered structure and files

```text
health-monitor-platform-frontend/
├── README.md, CLAUDE.md
├── package.json, package-lock.json
├── .env.example, .gitignore
├── next.config.ts, next-env.d.ts, tsconfig.json
├── eslint.config.mjs, postcss.config.mjs, vitest.config.ts, components.json
├── src/
│   ├── app/
│   │   ├── layout.tsx, globals.css, page.tsx
│   │   ├── loading.tsx, error.tsx, not-found.tsx
│   │   ├── peso/page.tsx
│   │   ├── atividade/page.tsx
│   │   └── qualidade/page.tsx
│   ├── components/
│   │   ├── sidebar.tsx, analytics-ui.tsx
│   │   ├── weight-panel.tsx, weight-chart.tsx
│   │   └── ui/{button,card,badge}.tsx
│   ├── features/analytics/{demo.ts,demo.json}
│   └── lib/
│       ├── api-schema.ts, contracts.ts, validation.ts
│       └── api-client.ts, data.ts, presentation.ts, utils.ts
├── tests/
│   ├── api.test.ts, contracts.test.ts
│   ├── pages.test.tsx, presentation.test.ts
│   └── setup.ts, server-only.ts
├── scripts/{export-contracts.mjs,generate-demo.py,smoke.mjs}
└── docs/
    ├── contracts/analytics.openapi.json
    ├── screenshots/*.png
    ├── local-development.md
    └── sprint-4-validation.md
```

All application/configuration/report files above are new except the preserved
`CLAUDE.md`. Local generated artifacts (`node_modules`, `.next`, TypeScript cache)
are ignored. No backend files, migrations, Compose settings, containers, volumes,
ports or database records were changed.

Installed stack: Next.js 16.4.3 App Router, React 19.3.1, strict TypeScript 5.9.3,
Tailwind CSS 4.3.3, shadcn/ui Button/Card/Badge, Recharts 3.10.1, ESLint 9.39.5,
Vitest 5.0.5 and Testing Library. Zod validates external responses;
openapi-typescript generates contracts. Playwright is used only for a compact
local browser smoke. The lockfile fixes dependency resolution. The installation
reported zero known vulnerabilities at execution time; this is not an ongoing
security guarantee.

## Pages, components and contracts

| Local path | Delivered behavior | Fixed GET contract |
| --- | --- | --- |
| `/` | Four latest indicators, last import, weight preview and quality summary | `health-summary`, `weight-trend` |
| `/peso` | UTC date filter, line/points, API-provided absolute and percentage changes, count, source and exact-value table | `weight-trend` |
| `/atividade` | UTC date filter, coverage cards and daily steps table with visual bars, partial/missing/ambiguous explanations | `activity-summary` |
| `/qualidade` | All nine metrics, counts, first/last observations, source counts, observed day gaps, status and limitations | `data-quality` |

All API suffixes above belong to `/api/v1/patients/me/`. Generated TypeScript
comes from the backend OpenAPI snapshot. Runtime validators and every prepared
demo response are checked by tests. Native GET date forms accept only `from` and
exclusive `to`; repeated/unknown parameters, impossible dates, reversed periods
and periods longer than 366 days fail before a backend fetch. The MVP intentionally
uses whole UTC dates, a subset of the API's date/aware-instant support.

Shared components provide the responsive sidebar, portal header, persistent
synthetic-environment banner, semantic page headings, labelled period inputs,
status text/icons, indicator cards, loading skeleton, explanatory empty states,
sanitized error/retry presentation and translated limitations. The weight chart
receives only timestamps, values and provenance required for display. Exact
strings remain available in its tooltip and expandable measurement table.

## Data and security behavior

- Demonstration is the default. Its 465 precomputed September 2026 windows use
  synthetic inputs and the backend's existing pure rules, without database or
  HTTP access. The approximately 1.4 MiB fixture stays in the server module;
  the entire fixture is not a client import. Only the selected response is rendered.
- The fixed reference time is October 1, 2026. Demo date bounds and out-of-range
  errors are explicit. No API failure silently becomes a demo response.
- Decimal display uses strings rather than floating-point calculations. Only
  chart geometry converts to numbers. Null remains missing, while a genuine zero
  remains zero. No frontend weight-change calculation, step-source sum, clinical
  classification, source reconciliation or quality score was introduced.
- The chart preserves temporal order, uses linear segments between supplied
  observations, never connects across null samples and shows unconnected points
  when the API reports insufficient/ambiguous data. No new samples are generated.
- Step totals are displayed only when supplied by the API. Partial/ambiguous days
  remain without reliable totals. Coverage is labelled as record presence, not
  device wear time. Sleep remains a category, not an invented duration.
- The API client and environment access are `server-only`. Credentials have no
  `NEXT_PUBLIC_` variable. Four fixed GET methods, strict origin configuration,
  server-held bearer capability, no-store fetches, refused redirects and fixed
  error messages form the integration boundary. No arbitrary proxy or patient
  selector exists. Zod strips fields not required by the presentation contracts.
- HTML responses use `Cache-Control: no-store`. Browser storage, third-party
  analytics and external fonts are absent. No clinical values, payloads or token
  are deliberately logged by application code.

## TDD and automated validation

Presentation/API tests first failed because their modules did not exist; page
tests first failed because routes were absent. Implementation followed those red
runs. Subsequent verification caught a duplicate-heading test selector, required
OpenAPI default fields in runtime schemas and a browser selector matching both
the application alert and Next.js route announcer. Those issues were corrected;
none remains an ignored failure. No tests are skipped.

| Validation | Final result |
| --- | --- |
| `npm run lint` | PASS; zero warnings |
| `npm run typecheck` | PASS; strict TypeScript |
| `npm test` | **29 passed**, four files; 2.57 seconds |
| Demo response schema checks | PASS; summary, quality and both responses for all 465 windows |
| `npm run build` | PASS; optimized production build, four dynamic pages |
| `npm run smoke` | PASS; Chromium, production server, synthetic inputs only |
| HTTP checks | Four pages return 200, no-store and visible demonstration banner |
| Responsive checks | 16 page/viewport combinations: 1440, 1024, 768 and 390 px; no document overflow |
| Interaction checks | Period submission, invalid-period error, keyboard skip link and rendered weight line pass |
| Configured backend request trap | **0 requests** despite configured synthetic API URL and token |
| Browser network | Same-origin only; no token in request headers |
| Browser storage | No localStorage/sessionStorage entries |
| Secret-canary scan | Absent from rendered HTML and every `.next/static` file; `HEALTH_API_TOKEN` name also absent from browser assets |
| Runtime retained for review | `http://127.0.0.1:3000`, HTTP 200, demo banner and no-store confirmed |

The 29 tests cover four page renderings, loading/empty/error/retry states, missing
versus zero, exact decimals, UTC dates, quality status, ambiguous/partial activity,
invalid periods, HTTP 401/413/422/500 sanitation, fixed authorized paths, default
demo network isolation, no silent API fallback, malformed successful responses,
network failures, typed success, authorization header handling, all demo contracts,
single-observation null changes and an empty weight period.

API integration tests use a mocked fetch implementation with real response shapes;
there was no live backend integration request this sprint. The browser smoke uses
an empty local request-counting trap, never the clinical API. These checks prove
the tested default demo path and canary boundary, not exhaustive absence of all
future secret leaks or complete production security.

## Visual evidence

Screenshots were captured from the local production demo and visually inspected:

- [Overview — desktop](screenshots/overview-1440.png)
- [Overview — mobile](screenshots/overview-390.png)
- [Weight](screenshots/peso-1440.png)
- [Activity](screenshots/atividade-1440.png)
- [Data quality](screenshots/qualidade-1440.png)

Status text and icons supplement color. Keyboard focus styling, a skip link,
semantic landmarks, labels, table captions and reduced-motion loading behavior
are present. Smaller displays use a horizontally scrollable navigation strip;
wide detail tables scroll inside their own containers. The smoke checked layout
bounds; this is not a complete WCAG, screen-reader or cross-browser certification.

## Local inspection

The production demo was left running on **127.0.0.1:3000**, after confirming the
port was unused. `PORTAL_MODE=demo` is explicit and API URL/token are empty in
that inspection process. The smoke's separate temporary processes were stopped.
No existing service was stopped or reconfigured.

Reproduce from the frontend repository:

```bash
npm ci
npm run dev
```

For production inspection: `npm run build`, then `npm run start`. For validation:
`npm run lint`, `npm run typecheck`, `npm test`, and, after installing Chromium with
`npx playwright install chromium`, `npm run smoke`. See
[local development](local-development.md) for server configuration, contract export
and synthetic fixture regeneration.

## Limitations and review boundary

- No medical-user login/session exists. A server-held token is not frontend caller
  authorization: anyone reaching an API-configured frontend could see that
  capability's patient. Keep this MVP loopback-only and synthetic; it is **not
  approved for `validation_real` or real clinical use**.
- API-mode behavior was tested through mock responses, not a live backend. An
  explicitly authorized synthetic backend integration is a later review step.
- Overview's preview remains the explicit September 2026 period. Demo periods are
  bounded; patient-local calendars, production identity/roles, pagination and
  clinical reconciliation remain outside scope.
- Chart geometry uses JavaScript-number precision; exact source decimals remain
  in labels/tooltips/tables. Chromium was the only automated browser exercised.
- No framework-wide log audit, production session design or real-data deployment
  assessment was attempted. No promise of browser-memory erasure is made.

Recommended next steps are review of the UI/contracts, accessibility/browser
coverage and an authorized synthetic live integration before specifying medical
identity/session requirements. These are recommendations, not Sprint 5 work.

Real-data retention obligations from Sprint 2.4 are unchanged. No health archive,
private real-validation state, clinical database, logs or clinical container was
opened, queried, restarted, rebuilt, backed up, cleaned or modified. No commit,
push or external deployment was performed. **Stop for user review.**
