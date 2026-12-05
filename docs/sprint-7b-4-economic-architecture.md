# Sprint 7B.4 — Economic pilot architecture decision

Review and public-price consultation: **2026-11-08, America/Sao_Paulo**.
Status: proposal for approval; **no implementation or purchase authorized/performed**.
Only this report is added. Application source, Dockerfiles and Azure Terraform
remain unchanged. No account, service, identity, database, deployment, plan,
clinical read/import, commit or push was created/executed.

## 1. Executive decision

| Stage | Recommendation | Reason and release condition |
| --- | --- | --- |
| Synthetic demonstration | **Railway Hobby**, or Pro if its features/eligibility are required | Lowest modelled resource bill; existing images and Entra flow can be reused after explicit production-profile/private-transport adaptations. No real health records. |
| Pilot with real clinical data | **No provider is currently cleared. Among these three, an operated VPS is the candidate that permits the complete verified-TLS/private-database design under our control.** | Requires a named competent operator, funded maintenance, encrypted storage, tested WAL recovery, contractual/legal approval and application audit controls. Without that owner/evidence, do not choose a VPS: retain synthetic-only status and reassess managed Azure or a clarified Railway offer. |
| Future growth | **Prefer managed PostgreSQL/operations; keep Azure as the migration target when residency, SLO or governance justifies its reviewed cost.** | Fifty low-traffic users alone do not justify Azure, HA or Kubernetes. Railway Pro remains a cheaper growth candidate if its support/TLS/audit gaps are resolved. Render is conditional on solving its private database TLS limitation without downgrading peer verification. |

This is a security/operations decision, not a statement that a VPS is intrinsically
safer or cheaper in total than a managed platform. Its invoice is predictable,
but its operator is responsible for the database and operating system. If managed
service assurance is mandatory, none of the three reviewed baseline offers is a
ready, approved replacement for the Azure design; obtain a qualifying quote.

Two findings prevent a price-only recommendation for clinical production:

- Current [Render PostgreSQL documentation](https://render.com/docs/postgresql-creating-connecting#ssl-modes-for-internal-connections)
  explicitly says private/internal connections use self-signed certificates and
  do not support `verify-ca`/`verify-full`. `require` encrypts but does not provide
  equivalent certificate/hostname verification. Do not silently change that setting
  or expose the database publicly to make the current images work.
- [Railway's database support scope](https://docs.railway.com/databases#database-support-scope)
  covers its maintained templates, but changes to database configuration through
  SQL, including roles, are listed as taking the database outside that scope.
  Least-privilege SQL role provisioning and custom TLS need written clarification
  or explicit acceptance of self-management; never solve this by giving the app
  the database administrator credential.

No assumption that free plans permit sensitive data, supply adequate backups or
meet LGPD is made. Public Entra sign-up blocking remains a real-pilot release blocker.

## 2. Evidence, exchange rate and modelling boundaries

Official tariffs below were read from public provider pages, not account-specific
quotes. Render's JavaScript page was also checked through its public HTML tables;
search snippets with old workspace prices/storage allowances were not used as the
current baseline. Prices are USD before taxes, card spread, IOF, contract discounts
and professional/legal fees. No pricing calculator account was created.

**FX:** Banco Central PTAX selling rate for **2026-11-06** is **BRL 5.5013/USD**,
returned at `2026-11-06 13:06:13.966362`. The review is on Sunday, 8 November, so
this is a dated business-day reference, not a live payment/card rate.
[Official BCB query](<https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/CotacaoDolarDia(dataCotacao=@dataCotacao)?@dataCotacao=%2711-06-2026%27&$format=json>).
BRL estimates equal USD × 5.5013, rounded once at the end to two places.

### Verified tariff inputs

| Input | Public rate consulted | Source |
| --- | --- | --- |
| Railway plan floors | Hobby $5; Pro $20, with included usage rather than adding the floor twice | [Railway pricing](https://railway.com/pricing) |
| Railway containers | RAM $10/GB-month; CPU $20/vCPU-month; volume $0.15/GB-month; service egress $0.05/GB | [Official monthly rate table](https://docs.railway.com/pricing/plans#resource-usage-pricing) |
| Railway volume backup | Incremental/COW exclusive bytes, at volume-storage rates | [Backups](https://docs.railway.com/volumes/backups#pricing) |
| Railway PITR bucket | Object storage $0.015/GB-month; additional compute/WAL transfer must be modelled separately | [Pricing](https://railway.com/pricing) |
| Render workspace | Hobby $0; Pro $25 flat/month, not the old $19/member model | [2026 plan update](https://render.com/changelog/updated-plans-for-render-workspaces) |
| Render web/private compute | 512 MB: $7/service-month; 2 GB: $25/service-month | [Pricing tables](https://render.com/pricing) |
| Render PostgreSQL compute | 1 GB: $19/month; 2 GB: $40/month | [Pricing tables](https://render.com/pricing) |
| Render database storage | $0.30/allocated GB-month; budget all allocated storage, no assumed obsolete included-GB allowance | [Pricing](https://render.com/pricing) |
| Render egress | Hobby includes 5 GB; Pro 25 GB; excess $0.15/GB | [Current workspace plans](https://render.com/docs/new-workspace-plans) |
| Render backup scheduler | Cron minimum $1/month/job; runtime above the minimum is metered | [Cron billing](https://render.com/docs/cronjobs#compute-plans-and-billing) |
| Reference VPS: DigitalOcean Basic regular | 2 vCPU / 4 GiB / 80 GiB boot disk: $24/month; 4 vCPU / 8 GiB / 160 GiB: $48/month | [Droplet pricing](https://www.digitalocean.com/pricing/droplets) |
| VPS weekly OS backup | 20% of Droplet cost; daily is 30%, not included in this model | [Backup pricing](https://docs.digitalocean.com/products/backups/details/pricing/) |
| Encrypted PostgreSQL block volume | $0.10/GiB-month; model 10/20 GiB | [Volume pricing](https://docs.digitalocean.com/products/volumes/details/pricing/) |
| External backup object store reference | Spaces $5/month includes 250 GiB and 1,024 GiB outbound; extra storage $0.02/GiB-month | [Spaces pricing](https://docs.digitalocean.com/products/spaces/details/pricing/) |

These are tariffs, **not official Humantria bundle prices**. Railway is usage
metered, not a reservation: published rounded monthly rates and billing seconds
can differ slightly. GB and GiB are provider billing units; estimates retain each
provider's unit and are not byte-identical capacity comparisons. Public availability
of a rate does not confirm stock, offer eligibility, backup entitlements or contract.

### Workload assumptions (not measurements)

| Model input | Idle but retained/available | Two-user pilot | Initial growth: 50 registered users |
| --- | --- | --- | --- |
| Concurrency/request profile | No normal user activity | Usually one active session | Model five simultaneous sessions; not 50 concurrent users |
| Railway average total resident RAM | 1 GB | 1.5 GB | 3 GB |
| Railway average total CPU | 0.02 vCPU | 0.05 vCPU | 0.20 vCPU |
| Railway live billed storage / incremental backup bytes | 1 / 2 GB | 2 / 4 GB | 10 / 20 GB |
| Outbound service traffic | 1 GB/month | 5 GB/month | 50 GB/month |
| Render Web / API / PostgreSQL capacity | 0.5 / 0.5 / 1 GB | 0.5 / 0.5 / 1 GB | 2 / 2 / 2 GB |
| Render allocated PostgreSQL disk | 5 GB | 5 GB | 20 GB |
| VPS capacity | 4 GiB / 2 vCPU | Same | 8 GiB / 4 vCPU |
| VPS encrypted data volume | 10 GiB | 10 GiB | 20 GiB |
| External retained backup footprint | At most 20 GiB | At most 20 GiB | At most 100 GiB |

RAM/CPU totals include the private TLS helper and scheduled backup workload. Backup
footprints, maintenance time and growth sizes are planning assumptions, not tested
claims. Growing to 50 users does not itself require larger instances: those rows
budget headroom; synthetic load tests may justify retaining smaller sizes. This
sprint did not benchmark the providers. No archives, attachments, large imports,
analytics SaaS, SMS or HA replica costs are hidden in those assumptions.

## 3. Monthly comparison and formulas

All scenarios retain the database and backups; idle is not shutdown. Unprovisioned
resources cost $0 here because **nothing is provisioned**, not because an operating
idle application would be free.

| Alternative / plan | Idle USD / approximate BRL | Two users USD / approximate BRL | 50 users USD / approximate BRL |
| --- | --- | --- | --- |
| Railway Hobby, synthetic only | **$15.90 / R$87.47** | **$22.15 / R$121.85** | Not modelled: Pro chosen for storage/operations |
| Railway Pro | $25.00 / R$137.53 | $25.00 / R$137.53 | $46.00 / R$253.06 |
| Render Pro workspace + paid compute | $65.50 / R$360.34 | $65.50 / R$360.34 | $130.75 / R$719.29 |
| VPS + encrypted volume + OS backup + external backup + domain budget | $36.05 / R$198.32 | $36.05 / R$198.32 | $65.85 / R$362.26 |

Railway: `U = 10×RAM + 20×CPU + .15×live_GB + .15×incremental_backup_GB + .05×egress_GB`;
`total = max(plan_floor, U) + 5 external_backup`. Idle U=$10.90; pilot U=$17.15;
growth U=$41.00. Do not add the $5/$20 again after including usage. Native snapshot
availability must be checked on the selected plan; the snapshot line is a budget,
not an assertion of Hobby entitlement. External logical backups provide the
synthetic baseline if native backups are unavailable. Hobby's 5-GB volume limit
requires headroom; the model uses 2 GB of live data, not a full 5-GB database.

The Railway figures do not claim PITR already enabled: for a real-data candidate,
add the measured WAL/base-backup archive workload. A **hypothetical** 20-GB PITR
bucket adds $0.30/month storage at the quoted rate, plus any compute/service egress
not already modelled. Do not assume WAL size from patient count or bucket egress
rules eliminate upload costs. This conditional delta does not purchase managed
SQL-role/TLS support or governance features unavailable in Pro.

Render pilot: `25 workspace + 7 Web + 7 private API + 19 DB + 5×.30 disk + 5 offsite + 1 cron = 65.50`.
Growth: `25 + 25 + 25 + 40 + 20×.30 + 5 + 1 + (50−25)×.15 = 130.75`.
Paid DB standard PITR is documented; no separate PITR fee was listed for this
configuration, but contract/retention extras still need confirmation. Cron budget
assumes short dumps within its $1 minimum. Hobby workspace with the same paid
pilot instances is $40.50/R$222.80, but has shorter recovery/admin-audit coverage;
it is not equivalent to the Pro clinical-governance candidate. Free PostgreSQL
without recovery is excluded.

VPS verified-rate subtotal: `24 + 4.80 weekly_OS_backup + 10×.10 volume + 5 offsite = 34.80`;
growth `48 + 9.60 + 20×.10 + 5 = 64.60`. Add **$1.25/month domain planning
allowance** in the table: this assumes $15/year, **not a verified registrar price**.
Replace it with a real renewal quote, or $0 incremental cost for an already-owned
suitable domain. This is explicitly the only unquoted line in those totals.
Railway/Render use their native HTTPS domain, $0 additional domain in this model;
a migration-stable custom domain would add the separately approved renewal cost
there too. TLS software/certificates need no certificate purchase in the proposed
ACME design, but operation and domain ownership still cost time.

Entra External ID core sign-in is modelled at $0 marginal for 2/50 MAU under its
[documented first-50,000-MAU core allowance](https://learn.microsoft.com/en-us/entra/external-id/customers/faq-customers).
No paid add-ons/SMS/M2M features are assumed, and this does not confirm the actual
tenant's billing configuration. No Entra change was made.

### Costs not solved by a small hosting bill

Builds/image storage follow plan limits; keep images private and secret-free.
Render Pro includes 1,000 pipeline minutes; excess is $5/1,000. Existing local
images may be pushed only after explicit approval to a separately approved private
registry. If that registry costs money, add its actual quote; no free private
registry entitlement is assumed. The table assumes included provider builds or
an already-approved registry, not Azure ACR billing for every option.

Standard included platform/local logs are used without paid log drains. Retention
is short/bounded; durable application access audit, alerting and security evidence
must be designed and sized before real use, not silently promised as free. Third
party monitoring, paid SLA, legal review, incident response, backups beyond the
allowance, credential-manager subscriptions and support contracts need quotes.
Taxes, IOF and exchange spread are additional. Add 20% **planning contingency** to
usage budgets if desired; it is not a provider fee or a spending cap.

### Operational cost sensitivity

Illustration only: price the owner's time at **R$150/hour**, not a market quote.
Estimated recurring effort: Railway 1–2 hours/month; Render .5–1; VPS 2–4. That
covers basic updates, backup checks, restore drills and incident triage, not an
on-call SLA or major version migration. Initial platform adaptation/setup is extra.

| Two-user comparison | Cash estimate + assumed recurring labor (BRL/month) |
| --- | --- |
| Railway Pro | R$137.53 + R$150–300 = R$287.53–437.53, before PITR/support extras |
| Render Pro | R$360.34 + R$75–150 = R$435.34–510.34; private verified-TLS gap still unresolved |
| VPS | R$198.32 + R$300–600 = R$498.32–798.32 |

VPS is not the cheapest total-operation choice if staff time has that value. A
Railway support/transport solution could change the real-data recommendation;
written evidence is preferable to a permanent provider preference.

## 4. Alternative A — Railway

Proposed synthetic topology: one project/environment, Next.js Web, private FastAPI
BFF, maintained PostgreSQL template with a persistent volume, and a scheduled
external encrypted backup job. Only Web receives public HTTPS; no API public
hostname/TCP proxy and no public database. Same-region services use Railway's
[encrypted WireGuard private network](https://docs.railway.com/networking/private-networking).
Managed public TLS and platform variables do not replace application auth or
secret-rotation controls. Verify regional availability and deploy-time features.

Railway now documents [maintained database templates](https://docs.railway.com/databases),
security image updates and optional PITR/HA flows. It should **not** be described
as categorically unmanaged or unable to do PITR. The user enables recovery and
retains schema/tuning responsibilities; custom roles/configuration can change its
support scope. Availability targets are not a signed workload SLA.

[Volume recovery](https://docs.railway.com/volumes/backups) is incremental, has
schedule-based retention and same-project restore limits; wiping the volume can
also remove backups. Keep a separate encrypted logical backup and prove recovery.
Native PITR is a different control: [the documented PostgreSQL flow](https://docs.railway.com/volumes/point-in-time-recovery)
uses pgBackRest base backups/WAL in a bucket, roughly four weeks of archives.
Validate shipped-image compatibility and archive health; it is not automatically
provided by a volume or account plan.

The existing clients reject HTTP to non-loopback private hostnames. Preserve
private HTTPS with a verified internal CA/TLS listener, or propose a separate
review explicitly treating authenticated WireGuard as the transport security
boundary; no `NODE_TLS_REJECT_UNAUTHORIZED=0` or implicit plaintext exception.
The conservative minimum design here retains verified TLS. Customizing the stock
DB to achieve least privilege/CA requirements requires a support-scope decision.

Risks: variable RAM/CPU charges, unbounded egress/retries, Hobby volume headroom,
recovery feature eligibility, incomplete admin-audit coverage, single-region failure
and external transfer terms. Pro supplies a useful paid baseline, not proof of
clinical-data suitability. The [Railway DPA](https://railway.com/legal/dpa) and
[trust center](https://trust.railway.com/) must be reviewed for this controller,
health-data purpose and selected plan; gated reports were not downloaded.

## 5. Alternative B — Render

Proposed topology: paid Next.js Web Service, paid FastAPI Private Service, paid
managed PostgreSQL in the same region, and a cron export to encrypted offsite
storage. No disk is needed on the two stateless apps; PostgreSQL storage is the
persisted data. [Private networking](https://render.com/docs/private-network) is
regional. [Native HTTPS certificates](https://render.com/docs/tls) cover the public
Web domain; they do not automatically create a verified TLS listener for a private
API. A TLS listener/CA and health-probe design must be reviewed for that API.

[Paid DB recovery](https://render.com/docs/postgresql-backups) provides PITR:
Hobby workspace has three days; Pro has seven. Recovery creates another instance,
which can temporarily increase cost; restore testing is still the customer's work.
The free DB tier has no recovery. Logical offsite exports protect against account
or provider failures that same-account PITR does not address.

Two hardening findings from [the actual connection documentation](https://render.com/docs/postgresql-creating-connecting):
external DB access defaults to all IPs with valid credentials and must be disabled;
internal TLS does not support verify-ca/verify-full. The baseline therefore **does
not meet the existing verified-peer database requirement**. A public hostname and
allowlist are not the same as a private database. Do not recommend a silent
sslmode=require downgrade. A provider-supported authenticated private transport
alternative requires explicit security review; otherwise reject this option for
real records while retaining it for synthetic evaluation.

Render Pro's predictable bill, workspace audit feature and managed DB are attractive,
but SOC/ISO/HIPAA features do not prove LGPD compliance. Confirm processing terms,
support access, encryption/key management, exclusion/retention and selected-plan
limits via [DPA](https://render.com/dpa) and
[shared responsibility](https://render.com/docs/shared-responsibility-model).
No signed agreement or protected security report was inspected.

## 6. Alternative C — VPS + Docker Compose

Reference bill uses DigitalOcean to make the comparison reproducible; it is not a
claim of the cheapest worldwide VPS or a procurement selection. One Linux server
hosts separate non-root application containers, PostgreSQL, a reverse proxy and
backup task. Use prebuilt images; do not build Next.js on the small runtime VPS.
One server, one database and one region are **not high availability**.

```mermaid
flowchart LR
  U[Browser] -->|HTTPS only| P[Public reverse proxy]
  U <-->|OIDC Code and PKCE| E[Existing Entra External ID]
  P --> W[Next.js]
  W -->|Verified private TLS| A[FastAPI BFF]
  A -->|Private PostgreSQL TLS verify-full| D[PostgreSQL]
  D --> V[Encrypted persistent block volume]
  J[Backup task / WAL archive] -->|Private TLS read| D
  J -->|Client-encrypted HTTPS upload| S[Separate-account offsite object store]
```

- Publish only Web HTTPS; port 80 can be ACME/redirect only, not clinical content.
  API/5432 have no published host ports. Use separate app/database Docker networks;
  database network has no Internet route. Permit administration only from approved
  addresses/keys. Review host nftables/DOCKER-USER and cloud firewall together;
  Docker published ports can bypass simplistic UFW expectations.
- Use Caddy/ACME for public HTTPS and a reviewed internal CA for the API/database,
  trusted explicitly by Node/psycopg. Caddy [supports internal CA issuance](https://caddyserver.com/docs/automatic-https#local-https),
  but CA lifecycle/trust and TLS listeners remain operator work. Mount private keys
  with narrow permissions; never commit them or put them in images.
- Put PostgreSQL data and protected secret/certificate storage on the separately
  budgeted [encrypted block volume](https://docs.digitalocean.com/products/volumes/details/features/).
  Do not infer that a boot disk or arbitrary Docker volume is encrypted because
  the provider encrypts its block-storage product. Root compromise can still read
  mounted data: disk encryption is not application authorization.
- Use SCRAM and least-privilege application/migration roles, verified TLS and
  approved secret files/credential manager; no fixed password in Compose or .env
  committed to Git. Docker Compose secrets are file mounts, not an encrypted
  cloud vault by themselves. Avoid exposing the Docker socket to applications.
- Weekly Droplet backup is OS recovery only:
  [it excludes attached volumes](https://docs.digitalocean.com/products/backups/details/features/).
  Run PostgreSQL-consistent encrypted dumps and, for a stricter real-data RPO,
  WAL/base backups such as pgBackRest with tested restore. A disk snapshot is not
  proof of database consistency or complete backup coverage.
- Offsite repository uses a separate account/region and a separate encryption key
  with approved escrow. Using another DigitalOcean account/region still shares
  vendor risk; independently quote another provider if that is unacceptable.
  Immutability/object-lock support is not assumed for the $5 store. Restrict backup
  deletion separately and test total-host loss, not just a local restore.
- Owner handles OS/container/PostgreSQL patches, disk/certificate/backup monitoring,
  bounded technical logs, restore drills, rollback and incident response. Operator
  administrative MFA is distinct from the app's unchanged MVP MFA policy.

The VPS candidate is conditional on that ownership. The [DigitalOcean DPA](https://www.digitalocean.com/legal/data-processing-agreement)
is public, but its applicability/mechanisms for this Brazilian controller and health
purpose need legal confirmation. No contract was accepted. If those conditions
cannot be funded, do not use self-managed health storage to reduce the invoice.

## 7. Security, location and responsibility comparison

| Criterion | Railway | Render | VPS + Compose |
| --- | --- | --- | --- |
| Public exposure | Web only; keep API/PG without public endpoints | Web only; Private Service; explicitly remove external PG allowlist | Reverse proxy only; API/PG unpublished plus host/cloud firewall |
| Private transport | Documented authenticated WireGuard; application TLS/trust still needs review | Regional private network; private PG has the verified-TLS limitation above | Operator-controlled private TLS/CA and Docker network segmentation |
| Rest encryption | Obtain current volume/backup/key evidence for the chosen plan | Provider documents PG/backups AES-256; contract/key scope still reviewed | Explicit encrypted block volume plus client-encrypted offsite; boot/log/secret paths reviewed separately |
| DB maintenance | Maintained template; modifications/roles alter support scope | Managed paid DB; app schema/roles/migrations still customer-owned | Operator owns PostgreSQL, OS and all recovery procedures |
| Recovery | Snapshots and optional PITR, enable/test; independent export | Paid PITR 3/7-day workspace window plus independent export | Implement WAL/dumps, offsite, key recovery and full restore test |
| Secrets | Protected runtime variables/secret handling; restrict project access | Protected env/secret files; restrict workspace access | Protected secret mounts/manager and host/account access; not plain Git files |
| Audit | Plan-specific; do not infer Enterprise audit controls in Pro | Pro workspace audit does not equal clinical access audit | Must implement/preserve application and operator audit without clinical payloads |
| Geographic model | US East for price scenario; EU option exists | Virginia for model; Frankfurt alternative exists | NYC for model; backup location separately selected |
| Failure domain | Baseline single region/instance | Baseline single region/DB; HA not included | One host/volume; no automatic failover |
| Operations | Low–medium, higher after DB customization | Low–medium if transport/support fit | Highest; requires a named capable operator |

[Railway regions](https://docs.railway.com/deployments/regions) include US, Netherlands
and Singapore; [Render regions](https://render.com/docs/regions) include US, Germany
and Singapore. The priced examples do not provide Brazilian residency. Verify
actual compute, primary DB, backups, logs, identity tenant and support/subprocessor
locations independently; selecting one application region does not locate all data.
Do not assume a European primary removes every international-transfer issue.

### LGPD and health-data release gates

Health data is sensitive personal data under the [ANPD's LGPD guidance](https://www.gov.br/anpd/pt-br/acesso-a-informacao/perguntas-frequentes).
Hosting with HTTPS/encryption is not a legal-compliance determination. Controller,
operator and clinician responsibilities depend on actual purposes/contracts, not
PATIENT/CLINICIAN application role names. Legal review must select an appropriate
Article 11 basis, assess medical confidentiality/recordkeeping, notices, minimization,
subject rights, access authorization and whether an impact assessment is required.
No generic consent checkbox or legitimate-interest assumption is substituted.

For foreign hosting/support/backups, assess both the legal basis and a valid
international transfer mechanism under [ANPD Resolution 19/2024](https://www.gov.br/anpd/pt-br/acesso-a-informacao/institucional/atos-normativos/regulamentacoes_anpd/resolucao-cd-anpd-no-19-de-23-de-agosto-de-2024).
Review current adequacy decisions, applicable Brazilian contractual clauses,
subprocessors/onward transfers, government access, breach notice, assistance,
deletion/export and termination terms. EU GDPR SCCs or a public DPA alone do not
prove that this Brazilian transfer is covered. No legal/contract sign-off is claimed.

Before real use approve retention separately for measurements, sessions, access
audit, logs and backups; honor deletion/hold obligations and restore-time deletion
reconciliation. Deleting the live database does not delete retained backups.
Restore processes must not silently reactivate revoked sharing or expired sessions:
expire restored sessions and reconcile current authorizations against approved
records before serving traffic. Never recover just the measurements and lose consent.

Assign incident owners and evidence handling. ANPD [incident communication guidance](https://www.gov.br/anpd/pt-br/canais_atendimento/agente-de-tratamento/comunicado-de-incidente-de-seguranca-cis)
sets a three-business-day rule for relevant notices, subject to the applicable
requirements/exceptions; counsel must determine triggers and deadlines. Do not
assume small scale exempts sensitive health processing or that a provider's incident
notice discharges the controller's obligation.

## 8. Minimum recommended architecture and recovery targets

For the **first synthetic deployment**, select Railway Hobby provisionally, not as
a real-data approval: Web + private BFF + persistent private PostgreSQL, private
verified TLS, runtime secrets, bounded logs and independent encrypted daily backup.
Pro is the alternative if required recovery/usage/governance features are unavailable
on Hobby. Keep one region, one replica each, and no Redis/Kubernetes/new auth system.
Confirm image compatibility, measured RAM and feature entitlements before paying.

For a **real-data candidate**, the operated VPS architecture above preserves full
peer verification under operator control. Approve it only with a named owner,
funded maintenance and contractual/operational proof. Railway Pro is a meaningful
cheaper alternative if written support/role/TLS/audit evidence resolves its gates;
Render remains technically conditional, not rejected just because it costs more.
If none passes, keep synthetic data and reassess Azure managed PostgreSQL instead
of inventing a secure exception. No provider is currently cleared for real data.

Proposed acceptance targets, not promises: synthetic RPO <=24h/RTO <=1 working day;
real candidate RPO <=15 minutes/RTO <=4h, requiring monitored WAL/PITR and a measured
full-host/account restore. Owners must approve the targets and funding. If this
service needs emergency-care availability or tighter recovery, the single-instance
baseline is unsuitable and a separately costed HA design is needed.

For future growth first measure database growth, concurrency, latency, memory,
backup duration and incident burden. Reconsider managed Azure when regional
residency, private verified endpoints, MI/governance or RPO/RTO demand it. Fifty
users can remain inexpensive on the smaller platform if measured SLOs pass;
there is no automatic migration or capacity claim tied to user count.

## 9. Entra preservation and portability blockers from Sprint 7B.3

Keep the existing external tenant/current app IDs, Authorization Code + PKCE,
FastAPI BFF, opaque __Host cookies, session expiry, CSRF exact Origin, ID/access-token
separation, JWKS/issuer/aud/tenant/scope checks, local tid+oid allowlist and sharing
revocation. Only the public Web origin is a browser callback; private API addresses
are never registered as public redirects. Exact new callback/logout URI registration
is a separate tenant write requiring approval; no tenant change occurs here.

A stable custom Web domain reduces future callback/cookie churn but is optional
on the PaaS model. On any hostname change expire/re-login sessions; do not widen
cookie Domain or disable Secure/SameSite. Separate synthetic and real identities,
instances/databases, client configurations and secrets. Changing hosting does not
authorize clinical access, public registration or new user provisioning.

Inspection of current code found these **future code tasks, not changes in this sprint**:

- APP_ENV accepts only local/azure. Azure requires MI and native Azure PG host.
  Add an explicit provider-neutral production profile after approval; require
  complete OIDC/secret/HTTPS/DB TLS settings and deny demo/imports. Do not deploy
  with APP_ENV=local to bypass those checks or remove the working Azure profile.
- Next's API clients reject non-loopback HTTP regardless of a cosmetic profile
  name. Provide verified private TLS/CA and validate allowlisted service origins;
  any WireGuard-based transport alternative needs a deliberate security design.
- PostgreSQL generic DSN support exists for local development, but that is not
  yet hardened non-Azure production support. Add strict password/SCRAM, verified
  CA/hostname, timeout, least-privilege roles and safe rotation/pool tests. Do not
  require Managed Identity for the economic pilot or delete its Azure implementation.
- Bind to provider-required host/port and adapt private TLS health probes without
  exposing clinical data. Current /health is liveness, not DB/OIDC readiness.
- Key Vault-specific secret references become approved provider secrets/secure
  mounts outside Azure. No Client Secret, DSN password or session key in Git,
  Docker layers, build args, logs, browser storage or infrastructure state.

## 10. Revised Sprint 7B.3 backlog

This is the forward backlog; prior validation evidence is retained as history.

| Priority | Item | Treatment / acceptance |
| --- | --- | --- |
| Keep | Non-root, pinned production Dockerfiles/locks, webpack standalone, health and graceful shutdown | Portable; rerun image/artifact tests on selected provider |
| Keep | BFF/PKCE/JWT/cookie/CSRF/patient-sharing logic and no import runtime | Portable; do not reimplement login or clinical interpretation |
| Keep | Synthetic unit/browser/integration fixtures and secure logging | Portable; independent production-profile and transport-negative tests |
| P0 after approval | Generic production profile and private TLS/DB auth | Required for any non-Azure choice; fail closed, no local-mode workaround |
| P0 after approval | SQL roles, runtime secret rotation and controlled migrations | Separate application/migration/backup permissions; no app admin credential |
| P0 after approval | Backups/WAL, restore/key recovery and consent/session reconciliation | Prove proposed RPO/RTO with synthetic data before any real import |
| P0 before real data | Clinical access/consent audit sufficiency and incident process | Existing minimal sharing history is not an immutable audit trail |
| External blocker | Disable public signup and approve HTTPS redirects | Separate Graph/tenant approval; GET evidence and unchanged associations |
| Deferred to Azure | Managed Identity acquisition/renewal, Azure PG host/CA and Key Vault binding | Preserve code/tests; not an economic pilot dependency |
| Deferred to Azure | Azure SKU, RG/subscription, private DNS/operator access and budgets | Terraform unchanged; no resources created |
| P1 after measurements | Memory/load limits, cost alerts, longer audit retention and managed database/HA choice | Actual workload/SLO-driven, not user-count guesses |

No backlog row is implemented or externally configured by this report.

## 11. Infrastructure organization and future Azure migration

Preserve humantria-infrastructure and its current Azure Terraform roots/lock/state
boundaries. Do not rename/move resources or make Azure state manage a PaaS project.
After approval, use a **new independent repository** such as
humantria-pilot-operations for a chosen Compose/PaaS manifest, runbooks and tests.
Keep separate provider credentials, environment IDs, state backends and deployment
approvals. Do not create dev/staging/prod directories merely for hypothetical use.
No new repo/manifest/state or remote backend is created in this sprint.

Future migration, separately approved:

1. Reprice and validate the existing Azure root, regions, quotas, tenants and
   security gates. Explicitly authorize resource creation and private operator path.
2. Build the same audited app revision for Azure, select its strict profile and
   MI path, and prove a synthetic private database/secret/HTTPS integration.
3. Approve a consistent export/restore or replication method with a rollback
   point and compatible PostgreSQL version/extensions. Encrypt export transport
   and temporary storage; use approved retention/deletion and legal transfer basis.
4. Restore the whole authorized application state, not just observations; reconcile
   grants/revocations, expire sessions and test access before opening traffic.
   Migrations are a restricted one-shot task, never every replica startup.
5. Cut over the approved stable domain/callbacks, verify cookies/logout/revocation,
   monitor and retain the old system read-only only for the approved rollback period.
6. Separately approve decommissioning and deletion of old databases, volumes,
   secrets, backups and accounts. Do not run destroy or delete a shared RG as a
   cost shortcut. Keep encryption-key retention consistent with required restores.

## 12. First synthetic deploy checklist and real-data blockers

Before implementation: obtain the user's explicit architecture/code-scope approval.
Before the first synthetic deployment, separately approve deployment/purchases and:

- Reconfirm tariffs, plan eligibility, renewal/domain quote, region, taxes, budgets
  and named cost/operations owners. Trial credits do not substitute for a budget.
- Implement/test only the approved production profile, private transport/CA, SQL
  permissions, runtime secret handling and Docker/probe settings. Existing Azure
  code and Terraform remain independently preserved.
- Use isolated synthetic records/accounts with no personal exports. Confirm no
  public API/database and no permissive default PG allowlist/TCP proxy.
- Register exact approved HTTPS callbacks/logout, verify cookies/CSRF, bad token,
  wrong patient/doctor, revoked sharing, logout and failed-backend states. No new auth.
- Schedule encrypted backups; prove restore on a clean host/database with key
  recovery and preserved authorization. Test failed WAL/archive/disk-full cases.
- Verify no clinical/tokens/callback queries in logs, image layers or diagnostics;
  cap technical logs and alert on failed backup/cert/disk without health payloads.
- Record rollback/stop/delete procedures. PaaS floors, retained DB/volumes/buckets
  and stopped VPS disks can keep billing; a cost cap may cause service downtime.

**Real data is blocked** until current authorization/retention, controller/operator
contracts and international transfer mechanism are signed off; public signup is
GET-confirmed false; private peer-verified transport is proven; roles/audit and
incident process are adequate; restoration/SLOs and operator funding are accepted;
and real-data access plus deployment receive explicit separate approval. None of
those approvals is inferred from this financial report or the existing allowlist.

## 13. Validation of this report and limits

Only public research, source inspection, Decimal arithmetic and file verification
were executed. Financial rates were kept distinct from workload/domain/labor
assumptions. Prices do not establish eligibility to host sensitive data. No protected
contract/security report or provider account was accessed. Legal review is a gate,
not a compliance certification made here.

Public sources are linked next to their claims, all consulted 2026-11-08. The BCB
response was read from its public API. A fingerprint baseline covers 181 existing
application/infrastructure source/document files; those remain unchanged. No
application tests/builds, Docker services or Terraform commands were needed/run
for a documentation-only decision. No implementation, tenant mutation, purchase,
provisioning, deploy, real clinical access, commit or push occurred.

Await explicit approval of the selected architecture and its engineering backlog
before starting a new implementation sprint; deployment and real-data approvals
remain separate.

Final local verification: all 181 baseline file hashes matched; the nine USD/BRL
entries and component formulas were independently checked with Decimal arithmetic;
Markdown fences/whitespace passed. Only this new decision report was written.
