# Sprint 7B.3 — Application readiness for Azure Container Apps

Review date: 2026-11-08 (America/Sao_Paulo).
Scope: local code, builds, synthetic tests and images only. No Azure deployment,
resource creation, tenant change, real user, validation_real, clinical read/import,
remote migration, commit or push. The infrastructure repository was inspected
read-only and its source fingerprint is checked against the pre-change baseline.

## Initial diagnosis and decisions

The frontend had no Dockerfile and used a webpack production build because of the
previous Turbopack worker restriction. Local demo baseline passed 71 tests.
FastAPI already implemented the Sprint 7A BFF, PKCE, opaque cookies, JWT validation,
local tid+oid allowlist and sharing/revocation. None was reimplemented. Backend
SQLAlchemy used only a static DATABASE_URL and its Docker dependencies were not
locked. Terraform expected API Web on 3000, secured internal API on 8000,
AZURE_CLIENT_ID, three Key Vault references and HTTPS callback/logout URLs.

Decisions: standalone Next.js with the validated webpack path; hash-locked Python
runtime; explicit pre-listen/startup validation; ManagedIdentityCredential only for
Azure PostgreSQL, with local password authentication preserved; scoped pool renewal;
server-origin configuration rather than client forwarded-header trust. No clinical
metric/aggregation/chart changes. The unchanged importer metric-name catalog was
moved to a shared module solely to exclude the parser from the API image.

## Images and startup

Frontend `humantria-web:7b3-local` uses a digest-pinned official Node 24 Debian
snapshot (tested 24.22.2). Multi-stage npm ci + webpack builds standalone output;
runtime copies only traced dependencies/static assets and a small startup validator.
It runs as node (UID 1000), binds HOSTNAME=0.0.0.0 / PORT=3000, and defaults to
APP_ENV=azure / PORTAL_MODE=api. No client/session secret is supplied during build.
The explicit Node entrypoint validates environment before importing server.js:
Next instrumentation alone was found to initialize lazily in a negative container
test and did not guarantee immediate startup rejection. Instrumentation also
validates normal Next startup, and local npm start performs the same preflight.

API-image webpack aliases replace demo analytics/treatment/body exports with empty
image-only boundaries. Clinical chart components are unchanged. Output tracing also
excludes original demo JSON: the first artifact audit caught those JSONs even after
module replacement, and the final artifact audit verifies they are absent. Local
builds without HUMANTRIA_IMAGE_BUILD keep original labelled demo behavior and data.
This is a build boundary, not an authentication simulator or runtime data fallback.
The production image cannot provide the original demo datasets.

GET /health returns only status=ok, no-store, no identity/configuration/patient data.
Docker health checks use the configured port. HTTP behind managed ingress is not
proof of public HTTPS; Azure edge/certificate/forwarding tests remain pending.
The native Container Apps frontend HTTPS origin must match HEALTH_WEB_ORIGIN.

Backend `humantria-api:7b3-local` uses digest-pinned Python 3.13 (tested 3.13.18),
requirements.lock exact wheel hashes, UID/GID 10001 and configurable PORT (default
8000). Exec Uvicorn handles SIGTERM and lifespan disposes engine/identity resources.
The secured API does not register import routes (404), and its image excludes
import API/parser/services and app.validation. No startup migration is performed.
Shared metadata was separated because the first image startup exposed analytics'
dependency on the parser's METRICS constant. Full regression tests preserve values.
See [backend runtime details](../../health-monitor-platform-backend/docs/azure-runtime.md).

## Proxy, OIDC and authorization boundary

URLs and redirect destinations come from server-only configured HTTPS origins.
In Azure, Proxy overwrites Host/X-Forwarded host/proto/port from HEALTH_WEB_ORIGIN,
removes incoming Forwarded/X-Forwarded-For and overwrites the route-context header.
It deliberately preserves Origin so CSRF still rejects an attacker origin.
FastAPI does not use forwarded headers to establish auth identity or redirects;
image Uvicorn forwarded trust is empty/disabled. Only the fixed existing auth,
sharing and typed clinical read surface is forwarded. No generic proxy was added.

Secure/HttpOnly/SameSite=Lax __Host cookies, exact Origin/session-bound CSRF,
state/nonce/PKCE, discovered issuer/JWKS, signature, tenant, audience, delegated
scope and expiry validation remain. ID tokens do not authorize API reads. Local
allowlisting is not a replacement for disabling public signup: that Entra control
is still pending/unverified. No real tenant or current application IDs were used.

## PostgreSQL identity

The Azure profile requires DATABASE_AUTH_MODE=managed_identity, a selected
user-assigned AZURE_CLIENT_ID, passwordless psycopg DSN and sslmode=verify-full on
an Azure PostgreSQL native host. Image defaults supply the profile; missing or
insecure settings fail startup with a fixed message. Local source defaults keep
local/password mode, without weakening clinical auth or creating identities.

Each SQLAlchemy physical connection requests the PostgreSQL /.default token via
the official Azure Identity SDK. Only a transient driver argument receives it;
URLs, shared connection arguments, pool metadata, database, files and logs do not.
SDK caching/refresh stays in memory. Five-connection QueuePool, no overflow,
pre-ping, 300-second recycle and a 120-second expiry margin prevent aged credential
reuse on checkout. New short-lived/failed credentials fail closed. In-flight
transactions are not forcibly interrupted by token expiry after authentication.
The actual QueuePool reconnect path is tested with a fake credential/driver; no
IMDS/Microsoft endpoint is contacted. Driver/SDK errors and HTTP responses are
sanitized, including a real loopback connection-refusal test with a canary password.

Private DNS, actual Azure token acquisition, SQL principal mapping/grants, trusted
CA and Azure reconnect/expiry behavior need future authorized synthetic Azure
validation. Bootstrap and migrations use a separately approved private operator
and restricted identity, never each replica. No remote SQL/user/schema operation
was executed. Online Alembic explicitly uses the shared connection factory; a
red/green test ensures that database-only migration connections do not require
Web OIDC secrets while FastAPI startup still enforces full auth configuration.

## Environment contract and infrastructure compatibility

Frontend server-only variables: APP_ENV, PORTAL_MODE=api, HEALTH_WEB_ORIGIN,
HEALTH_API_BASE_URL and PORT/HOSTNAME. API-mode URLs in Azure must be distinct HTTPS
origins with no credentials/query/path; no loopback fallback. No NEXT_PUBLIC
secret exists. For local demo use APP_ENV=local PORTAL_MODE=demo.

Backend variables and their scope are documented in backend azure-runtime.md:
DATABASE_URL, DATABASE_AUTH_MODE, AZURE_CLIENT_ID; external ENTRA_TENANT_ID,
ENTRA_CLIENT_ID (Web), ENTRA_API_AUDIENCE (API), ENTRA_AUTHORITY, ENTRA_API_SCOPE,
ENTRA_REQUIRED_SCOPE, callback/logout URIs; runtime Key Vault client/session
secrets and organization scope. Subscription MI and external login tenant are
independent; the SDK receives no external-tenant override.

Terraform was NOT modified. Existing ports, HTTPS URL generation, AZURE_CLIENT_ID
and secret names match. New image defaults supply APP_ENV and DATABASE_AUTH_MODE.
The existing Terraform API command overrides app.run, so PORT remains fixed at
8000 there; FastAPI lifespan validation still runs and FORWARDED_ALLOW_IPS is empty.
Key Vault database-url must contain approved passwordless SQL role/host/db/TLS
metadata, not a one-time access token. The SQL role and private operator path remain
unprovisioned. Its health probes remain liveness, not database readiness. Entra
redirects, registration/consent, signup, existing group and SKU availability remain
unverified cloud prerequisites. No automatic Terraform compatibility fix was made.

## Changed files

Frontend:

- Dockerfile, .dockerignore, next.config.ts: standalone, pinned base and API-image
  fixture/tracing boundary; webpack retained.
- src/lib/runtime-config.ts/.mjs/.d.mts and src/instrumentation.ts: shared typed
  validation and direct Node preflight; scripts/container-start.mjs for Docker.
- src/app/health/route.ts; src/proxy.ts: nonsensitive health and trusted origin headers.
- src/features/image/{demo,treatment,body}.ts: empty production-only data boundaries.
- scripts/start.mjs, package.json, scripts/smoke.mjs: correct standalone startup.
- scripts/auth-smoke.mjs, scripts/auth-integration.py: optional real frontend image,
  trusted ephemeral API HTTPS, Docker health, backend image checks and cleanup.
- tests/runtime.test.ts, .env.example and this report.

Backend:

- Dockerfile, .dockerignore, pyproject.toml, requirements.lock: reproducible runtime
  dependency/image boundary and Azure Identity dependency.
- app/core/{config,database,managed_identity,runtime}.py, app/run.py: profiles,
  secure startup, MI token/pool lifecycle, port/signal handling.
- app/main.py: lifespan and no pilot import route registration.
- app/models/metrics.py and app/services/{analytics,apple_health}.py: unchanged
  shared metric catalog, no clinical behavior change.
- alembic/env.py: shared identity-aware connection factory, explicit invocation only.
- tests/test_managed_identity.py, tests/test_runtime.py, tests/test_entra.py:
  new coverage and import-route 404 expectation.
- scripts/container_smoke.py, .env.example, docs/azure-runtime.md and Postman notes.

## Validation

TDD evidence: new frontend runtime/health tests and backend MI/runtime tests first
failed with missing imports before implementation. Additional container tests
exposed parser packaging, redundant demo tracing and lazy Next startup; fixes were
followed by real-image reruns. A DB-failure test expectation was corrected to the
existing sanitized Analytics query failed contract; no safe error path was weakened.

| Check | Executed result |
| --- | --- |
| Backend Ruff lint/format and mypy | PASS; 60 source files typed |
| Complete backend pytest | 273 passed, no skips; fresh PostgreSQL 17 tmpfs on loopback, unique-schema/transaction fixtures |
| Frontend lint/typecheck/Vitest | PASS; 74 tests across 16 files, 71 baseline preserved |
| Production build | PASS with webpack, both local demo and Docker API-only builds |
| Docker build | PASS for both local production tags; digest-pinned bases, hash/npm locks |
| Preserved local demo browser smoke | PASS: four routes, 16 responsive checks, exact weight/gaps, no-store, no storage/backend/external requests |
| Synthetic OIDC integration | PASS for normal standalone startup and actual frontend image with local FastAPI test-only IdP harness + isolated PostgreSQL |
| Actual backend image | Synthetic cookie/session authorization, real PostgreSQL reads, sharing grant/revoke and import 404; actual UID/health/artifacts/SIGTERM checked |
| Artifact boundary | Actual frontend/backend images audited: no app .env/tests/docs/scenario data; backend validation/import tools absent; no canary credential in app output |
| Real Azure tenant/Managed Identity/PostgreSQL/HTTPS | NOT RUN; no real identity, IMDS token or cloud connectivity claim |

Integration layers are intentionally explicit: signed synthetic OIDC uses the
backend test-only ASGI harness, excluded from the production image, and the real
frontend image; the production backend image uses separately seeded opaque-session
fixtures on a fresh synthetic database. No production IdP bypass or test-login flag
was added. This is not a claim of end-to-end authentication against a real tenant.
Playwright provides synthetic provider pages; Node API calls verify an ephemeral
public test CA via NODE_EXTRA_CA_CERTS. Browser TLS exceptions/DNS mapping exist
only in test code; no production certificate bypass is implemented.

Known tool warnings: Starlette warns about the testclient/httpx transition; tests
pass. The locked ESLint 9 release emits an upstream support warning during image
installation; dependency/security upgrade review is a real-deploy prerequisite.
Docker's secret-name heuristic flags DATABASE_AUTH_MODE, whose literal value is
only managed_identity, not a credential. No global security check is disabled.
No vulnerability scan or bit-for-bit image reproducibility claim is made.

## Repeat local review

Install application dependencies and Playwright Chromium. Docker Desktop, OpenSSL
and the sibling backend development environment are required for synthetic image
integration on this tested macOS host (Linux images are amd64):

```sh
# Backend directory
docker build -t humantria-api:7b3-local .
# Frontend directory
docker build -t humantria-web:7b3-local .
SMOKE_FRONTEND_IMAGE=humantria-web:7b3-local SMOKE_BACKEND_IMAGE=humantria-api:7b3-local npm run integration
```

The integration command creates its own uniquely named tmpfs PostgreSQL, migrates
and seeds synthetic data only, starts ephemeral loopback services/HTTPS, exercises
front and backend image layers, then removes its own containers/certificates.
No real environment file is loaded by migration/test fixture setup. The image test
uses Docker Desktop host.docker.internal; another platform may need a separately
reviewed host-gateway mapping, not relaxed TLS or production URL checks.

For unchanged local fixture charts:

```sh
NEXT_TELEMETRY_DISABLED=1 APP_ENV=local PORTAL_MODE=demo npm run build -- --webpack
PORT=3187 APP_ENV=local PORTAL_MODE=demo npm start
```

Open http://127.0.0.1:3187/peso. npm start copies local static assets and starts
standalone on loopback; Docker instead binds its configured HOSTNAME for ingress.
Do not enable HUMANTRIA_IMAGE_BUILD for a local demo build. Build steps use no real
backend or credentials, and no data fallback is enabled for API failure.

## Mandatory first-private-deploy checklist

- Confirm active subscription, tenant separation, existing RG and correct current
  app IDs; approve region/SKU/cost/private network/state plan separately.
- Resolve and GET-confirm public-signup blocking under explicit tenant approval;
  register the exact HTTPS callback/logout. No MFA change is implied here.
- Assign the approved backend MI, bootstrap the restricted SQL principal and
  separate migration identity through authorized private operations; no app DB admin.
- Supply approved Key Vault secret values at runtime only; verify CA/private DNS,
  SQL privileges and token expiry/reconnect behavior synthetically on Azure.
- Review image/dependency advisories and signature/digest/SBOM evidence, artifact
  boundaries, reverse-proxy headers, cookie/CSRF behavior and actual HTTPS endpoint.
- Validate no logs/state/browser expose tokens, session cookies or clinical content;
  test disabled/unallowed identities, wrong patient and revoked sharing.
- Approve controlled one-shot migrations, restore/RPO/RTO and operational ownership.
- Obtain fresh clinical authorization/retention approval before any real read/import.
- Require explicit approval for deployment/push; none is granted or executed here.

Final image evidence (local OCI identities, not published ACR manifest references):

| Local tag | Local image identity | User | Engine-reported size |
| --- | --- | --- | --- |
| humantria-web:7b3-local | sha256:e3ddd15ae6832f22213f4bc99e59505e3e655faa8a938fba28af8a6dcb697cbb | node / UID 1000 | 96,562,434 bytes |
| humantria-api:7b3-local | sha256:5fb2b46b63892f45ce74cc2d41e17b3203ac1efb047e1a2e68f7f77bccca057f | 10001:10001 | 83,925,480 bytes |

Final combined image integration passed, including both unconfigured-image startup
rejections, Docker health checks, artifact audit, PostgreSQL authorization/revocation
and backend SIGTERM shutdown. Uvicorn may preserve signal exit status 143 after
its completed shutdown; the test requires the shutdown-complete marker and rejects
SIGKILL/other failures. No automatic migration is in the application startup path.
The manually allocated synthetic PostgreSQL tmpfs container was removed; integration
runs removed their uniquely named databases/services/certificates. Local image tags
remain available for review. No unrelated container/database was removed.
