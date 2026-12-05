# HealthSync Frontend

A Portuguese-language medical monitoring portal MVP. The default environment uses
only deterministic synthetic records. It does not require a running backend.

Requires Node.js 24 LTS and npm 12.

```bash
npm ci
npm run dev
```

Open <http://127.0.0.1:3000>. Navigation: overview (`/`), weight (`/peso`), activity
(`/atividade`) and data quality (`/qualidade`). Do not reuse a port already occupied
by another project; pass `-- --port 3001` when needed.

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run start
```

For setup, API contracts, synthetic fixtures and security boundaries, read
[local development](docs/local-development.md). Sprint evidence is recorded in
[Sprint 4 validation](docs/sprint-4-validation.md).

The HealthSync access design is a [review proposal](docs/healthsync-access-architecture.md).
See [Sprint 5 validation](docs/sprint-5-validation.md) for synthetic live integration evidence.

## Azure application runtime

The standalone Docker image runs in API mode with non-root Node 24, explicit
pre-listen configuration validation and no demo datasets. Local demo builds remain
available. See [Sprint 7B.3 evidence and deployment gates](docs/sprint-7b-3-validation.md)
for build, image integration, environment contracts and pending Azure validation.
No commit, image push or deployment is authorized by those local commands.
