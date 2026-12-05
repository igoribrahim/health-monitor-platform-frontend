# Sprint 7A — Private pilot identity and sharing

Review date: 2026-11-06 (America/Sao_Paulo).

## Scope and architecture

Next.js delegates OIDC to the FastAPI backend-for-frontend (BFF). The browser
receives an opaque session cookie, never an access token or ID token. Next server
code forwards that cookie to a fixed backend surface. FastAPI resolves the local
identity and authorizes every clinical read. Clinical metrics, graphs and fixtures
are unchanged. Public demo mode continues to display labelled synthetic fixtures;
it is not an authentication simulator and grants no API permission.

The main API now rejects the former fixed capability for clinical reads and blocks
imports for both roles. Existing isolated import-validation tooling is unchanged;
it is not a pilot entrypoint and must never be exposed with the web application.
Legacy import/analytics regression tests use an explicitly test-only legacy app;
new authentication tests exercise the actual production app. Test IdP overrides
and synthetic seeding exist only under `tests/`, excluded from the production image.
There is no production switch for synthetic authentication.

## Login, expiry and logout

1. `/auth/login` forwards to backend `/api/v1/auth/login`. The backend discovers
   authorization, token, issuer, JWKS and logout URLs from the configured tenant.
2. It creates a ten-minute, single-use database flow with random state/nonce and
   PKCE S256 verifier; a Secure/HttpOnly/SameSite=Lax `__Host` cookie binds the flow
   to the browser. Only the state digest is stored.
3. The provider returns a code to HTTPS `/auth/callback`. The backend atomically
   consumes state before exchange, verifies the cookie, exchanges code with PKCE
   and the confidential-client secret, and validates both signed tokens.
4. The access token must have the separate API audience, configured tenant, exact
   discovered issuer, v2 format, required delegated scope and the web client `azp`.
   ID tokens use the web-client audience and nonce; optional token/code hashes are
   checked. ID tokens are never accepted as API authorization.
5. An already-enabled local `(tenant ID, object ID)` identity is mandatory. Email
   is not an identity key; no account is created by login. On success a new random
   session replaces the old session, and the frontend opens `/acesso`.
6. `__Host-healthsync-session` is always Secure, HttpOnly, SameSite=Lax, Path=/,
   without Domain. PostgreSQL stores only its HMAC digest and identity/expiry.
   Absolute TTL defaults to 30 minutes (maximum 60), capped by both tokens' expiry.
   No access/ID/refresh token is persisted. Expiry requires another login.
7. Logout is POST, protected by a per-session CSRF value and exact Origin. The
   backend deletes the local session before redirecting to the discovered logout
   endpoint. Provider failure does not prevent local logout.

Next validates sessions server-side on API pages; route context is overwritten by
Proxy, not trusted from caller headers. All clinical endpoints independently check
authorization. Selected patient is a Secure/HttpOnly cookie holding an ID only;
tampering cannot bypass backend sharing checks. Invalid sessions, denied access
and provider failure use sanitized states, no token/provider error echo.

JWT verification uses PyJWT/cryptography, RS256 only, bounded cached discovery and
JWKS, signature, issuer, audience, tenant, subject/object IDs, time and scope checks.
Unknown signing keys trigger a bounded refresh. Metadata must use official HTTPS
Microsoft hosts scoped to the configured tenant; custom domains are not supported.
Provider requests do not follow redirects. API token callers must also be enabled
locally; a valid signature alone is insufficient.

## Authorization and minimal persistence

Migration `0003_private_pilot_access` adds four tables: `access_identities`,
`patient_sharing`, `web_sessions`, `oidc_login_flows`. It was applied only to a
fresh, loopback-only PostgreSQL 17 tmpfs container with a synthetic database.
No real/development clinical database or retention configuration was opened.

An identity is explicitly enabled as PATIENT (one patient FK) or CLINICIAN.
PATIENT reads only its own patient in the configured organization and can grant or
revoke sharing with an already-enabled same-tenant clinician. CLINICIAN supplies a
selected patient and can read only an active, unexpired, non-revoked grant whose
patient identity is active, in the same tenant and configured organization.
Both roles are unable to modify measurements or treatments through the pilot API.

A sharing row records patient identity, clinician identity, grant timestamp,
optional expiration and revocation timestamp. Active status is derived at every
request. Revocation blocks subsequent reads without waiting for session expiry.
The pair is unique; an explicit regrant updates its current lifecycle, not an
immutable consent audit history. No external doctor-patient relationship is treated
as permission. Mutations require cookie auth, CSRF and matching HTTPS Origin.

## Configuration and real-tenant connection (not performed)

Backend `.env.example` documents blank placeholders:
`ENTRA_TENANT_ID`, `ENTRA_CLIENT_ID`, `ENTRA_AUTHORITY`, `ENTRA_REDIRECT_URI`,
`ENTRA_LOGOUT_REDIRECT_URI`, `ENTRA_API_AUDIENCE`, `ENTRA_API_SCOPE`,
`ENTRA_REQUIRED_SCOPE`, `ENTRA_CLIENT_SECRET`, `AUTH_SESSION_SECRET`,
`AUTH_SESSION_SECONDS`. Secrets must be supplied privately; session secret needs
at least 32 random characters. No `NEXT_PUBLIC_` secrets are used.

Frontend uses server-only `PORTAL_MODE=api`, `HEALTH_API_BASE_URL` and
`HEALTH_WEB_ORIGIN` (HTTPS origin). Browser HTTPS is mandatory even locally;
there is no insecure-cookie fallback. Backchannel HTTP is accepted only on
loopback for local testing; use TLS on any remote hop. The old `HEALTH_API_TOKEN`
is not used by the application. Incoming Next URL logging and backend access logs
are disabled to keep callback codes out of application logs. Configure any future
reverse proxy/access logging likewise. Responses are no-store. Browser responses use `Referrer-Policy: strict-origin`
to transmit no path/query while preserving the Origin needed by POST CSRF checks;
backend responses use no-referrer. A browser regression reproduced the prior
no-referrer policy sending a null form Origin before this fix.

Before an authorized real-tenant connection:

1. Obtain an approved Microsoft Entra **external tenant**; register separate
   confidential web and API applications. Set the API to issue v2 access tokens,
   expose the exact delegated `Health.Read` scope and authorize the web client.
2. Register exact HTTPS web `/auth/callback` and logout `/login` URLs. Configure
   the tenant authority from its published metadata, not invented endpoint URLs.
   The discovered issuer can differ from the authority hostname and is validated
   exactly. Set the separate API application UUID as audience.
3. Configure the supported external-tenant user flow for the web app and disable
   public signup (`onInteractiveAuthFlowStart.isSignUpAllowed=false` using the
   documented Microsoft Graph process). This is a future tenant-administrator
   action: no Graph call, tenant edit, invite, MFA requirement or user creation
   was performed. Hiding a signup button alone is insufficient.
4. Separately authorize the provisioning of the two private-pilot identities.
   Manually verify tenant/object IDs and create the minimal local allowlist rows
   with correct role, patient FK and organization; there is no runtime provisioner.
   A clinician still needs a separate patient grant after login.
5. Supply secrets through approved secret management, enforce HTTPS and secure
   backend/network/database access, review logging and apply the migration only
   to a separately approved environment. Verify discovery, audience/scope/azp,
   redirects, logout, expiry, denied users and revocation with synthetic accounts
   before any real-data authorization.

Official references consulted for implementation (2026-11-06):

- [External tenant supported features](https://learn.microsoft.com/en-us/entra/external-id/customers/concept-supported-features-customers)
- [External ID migration and discovery/issuer examples](https://learn.microsoft.com/en-us/entra/external-id/customers/migrate-from-cognito-to-external-id)
- [Claims validation and stable identity](https://learn.microsoft.com/en-us/entra/identity-platform/claims-validation)
- [ID token purpose](https://learn.microsoft.com/en-us/entra/identity-platform/id-tokens)
- [OIDC and logout](https://learn.microsoft.com/en-us/entra/identity-platform/v2-protocols-oidc)
- [Disable public sign-up](https://learn.microsoft.com/en-us/entra/external-id/customers/how-to-disable-sign-up-user-flow)

## HTTP surface

Backend adds GET `/api/v1/auth/login`, `/callback`, `/session`; POST
`/api/v1/auth/logout`; GET/POST `/api/v1/access/shares`; DELETE
`/api/v1/access/shares/{id}`; POST `/api/v1/access/select`.
The eight existing clinical GET endpoints retain their contracts and enforce the
new identity/sharing dependency. Direct bearer API reads require a genuine API
access token; browser operations use the opaque session and CSRF.
Next adds fixed `/auth/{login,callback,logout}` and
`/access/{grant,revoke,select}` handlers, plus `/login` and `/acesso` pages.
No arbitrary proxy is exposed. The backend Postman collection includes sharing,
session and logout operations with empty placeholders, without saved tokens.

## Remaining pilot gates and limitations

No real tenant has been exercised. Microsoft-side registration, signup disabling,
consent and the two synthetic-to-real identity mappings need authorized review.
No real patient, medical record, `validation_real`, retention setting, invitation,
commit, push or deployment was accessed/created/changed.

Sessions expire without refresh. Disabling an IdP account or upstream session does
not immediately revoke an already-issued local session; its bounded TTL or local
identity deactivation ends access. Sharing revocation is immediate for new reads,
but cannot retract already delivered data or interrupt an in-flight read. Recheck
access before each request; a public health check conveys no clinical permission.

This minimal model has no immutable consent audit/event history, admin interface,
automatic provisioning, refresh-token lifecycle or distributed abuse throttling.
Assess those operational needs, secret rotation, backup/database encryption,
identity offboarding, tenant policies and privacy/retention authorization before
approving a real pilot. These are pending deployment controls, not clinical rules
or a new architecture workstream. No MFA enforcement is added by this sprint.

## Validation and local review

See the final verification table below. Synthetic provider/browser code is test
infrastructure only; no real Microsoft requests or identities are involved.

| Check | Result |
| --- | --- |
| Backend Ruff lint and format | PASS |
| Backend mypy | PASS (54 source files) |
| Complete backend pytest | 257 passed, no skipped tests |
| Frontend lint / typecheck | PASS |
| Frontend unit/integration tests | 71 passed across 15 files (67 baseline preserved) |
| OpenAPI export / TypeScript generation | PASS |
| Demo production webpack build | PASS |
| Existing demo browser smoke | PASS: four routes, 16 responsive checks, weight values/gaps, no-store, no storage, no backend/external requests, secret canary absent |
| Synthetic auth browser integration | PASS: actual Next/FastAPI, ephemeral RSA signatures/JWKS, PKCE verification, patient and clinician sessions, grant/select/revoke, next-read denial, logout, Secure/HttpOnly/SameSite cookies, no browser storage or external requests |
| Fresh synthetic migration / Alembic check | PASS, no pending model differences |
| Browser static asset search | No client/session secrets or synthetic credential values |
| Diff whitespace check | PASS |

TDD: four new frontend tests failed for the missing auth module before
implementation. Backend rejection/endpoint tests were added against the secured
app during implementation. An additional red test reproduced `access_denied`
being presented as an expired session; it passed after callback correction.
The browser smoke also reproduced rejection of legitimate same-origin forms due
to the old referrer policy, then passed after preserving the Origin. Coverage
includes wrong signature/issuer/audience/tenant/scope/client/version/object ID,
expired/future tokens, direct ID token/anonymous access on every clinical route,
unknown identity, different patient/organization, absent/expired/revoked sharing,
nonce mismatch, state binding/replay, provider failure, CSRF and session expiry.

For repeatable synthetic-only authentication review, Docker PostgreSQL 17,
backend development dependencies, frontend dependencies, Playwright Chromium and
OpenSSL must be available. From the frontend directory:

```sh
NEXT_TELEMETRY_DISABLED=1 PORTAL_MODE=demo npm run build -- --webpack
npm run integration
```

`integration` now runs `scripts/auth-integration.py`: it creates a uniquely named
loopback PostgreSQL container with tmpfs, applies migrations with `_env_file=None`,
starts the test-only ASGI harness and production Next on free loopback ports,
creates an ephemeral one-day self-signed HTTPS certificate for the browser test,
and removes its own container/servers/certificate on exit. Browser TLS exceptions
are enabled only in this test harness, never in runtime application code.

Playwright supplies wholly synthetic IdP pages and the backend mocks only
Microsoft discovery/JWKS/token exchange. Because route interception applies to
the first URL in a server redirect chain, the harness preserves real auth response
cookies but translates login/logout redirects to document navigations before
intercepting the synthetic provider page. No real login endpoint is faked in the
production app and no synthetic provider domain is contacted in the passing test.
The historical Sprint 5 `scripts/integration.py` remains an old fixed-capability
harness; the package command now uses the authenticated Sprint 7A replacement.

For fixture visual regression (no authentication/clinical API):

```sh
PORTAL_MODE=demo npm run dev -- --port 3187
```

Open `/login` for the private-pilot entry and generic session/provider messages,
or `/peso` for unchanged fixture charts. Demo is not an authenticated session.
Functional synthetic login/sharing/logout is checked by `npm run integration`;
normal browser login requires the separately authorized tenant setup above.
No persistent real-user seed command is supplied. No commit, push or deployment.

Cleanup: the manually allocated Sprint 7A tmpfs PostgreSQL test container was
removed after verification. Repeatable integration runs also removed their own
unique containers. No other database/container was removed or altered.
