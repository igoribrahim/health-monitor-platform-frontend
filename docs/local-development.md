# Local development and synthetic validation

Use Node 24 and the exact package-lock.json. `npm ci` reproduces dependencies; do not upgrade them as part of baseline work. `npm run build` uses the existing webpack configuration and `npm start` starts the standalone server on loopback. `npm run dev` is local development only.

## Demonstration

PORTAL_MODE=demo uses deterministic, independently fictional observations. Run `python3 scripts/generate-treatment-demo.py` to reproduce treatment/body fixtures. Analytics generators remain independent. Demo symptoms are stored only in component memory. No fixture is a patient record, prescription or recommendation.

## Authentication and API

PORTAL_MODE=api uses the configured server-side HEALTH_API_BASE_URL. FastAPI is the authentication BFF using Microsoft Entra External ID Authorization Code/PKCE, validated OIDC/JWT, opaque HttpOnly/Secure cookies, bounded sessions, CSRF and logout. Next server-side bridges forward only approved cookie/header context; no access/refresh token is exposed to the browser. The backend revalidates patient access and sharing. A selected patient/header alone never authorizes access.

The centralized client supports health-summary, weight-trend, activity-summary, data-quality, heart-rate-trend, resting-heart-rate-trend, sleep-nights, steps-by-source and treatment-timeline. Treatment APIs also expose recorded administrations and phases. Cookie writes require the existing CSRF/Origin checks. Clinical requests are no-store and never fall back to demo data after an API failure.

## Verification

Run npm run lint, npm run typecheck, npm test, npm run build, and the production-image variant HUMANTRIA_IMAGE_BUILD=1 npm run build. Use the existing synthetic authentication/treatment Playwright harness with a separately verified synthetic PostgreSQL database. Scenario and donut browser scripts run only against the fictional demo build. Route screenshot output to ignored directories. No real exports, clinical database, persistent clinical volume or repository secret file is needed.

The current system is single-organization and is not multi-tenant. Future clinic memberships, RLS and tenant branding require approval and implementation. A local host build does not prove Linux image portability or Azure deployment readiness.
