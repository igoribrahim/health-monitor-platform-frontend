# Sprint 7B.1 — Humantria public sign-up control

Inspection date: 2026-11-08 (America/Sao_Paulo).
Status: **blocked during read-only inspection; no tenant change requested or sent**.

## Observed state and evidence boundary

`command -v` and Python `shutil.which` found neither Azure CLI (`az`) nor Microsoft
Graph CLI (`mgc`) on PATH. Executables were also absent from the usual
`/opt/homebrew/bin` and `/usr/local/bin` locations. `m365` and PowerShell (`pwsh`)
were unavailable on PATH. No CLI installation, login, token-cache inspection,
credential file access or Graph authentication was attempted.

| Item | Result |
| --- | --- |
| Expected tenant | `humantria`, external tenant — user-reported, not remotely verified |
| Actual active tenant / tenant ID | Unknown; authenticated CLI unavailable |
| Expected user flow | `humantria-signin` — user-reported |
| Flow resource ID / type | Unknown; no authenticated Graph GET |
| Current `onInteractiveAuthFlowStart.isSignUpAllowed` | Unknown; do not infer `true`, `false` or a default |
| Desired value | Boolean `false` |
| Humantria Web application association / current client ID | User-reported; not independently verified |
| Email with password / MFA policy | User-reported; not independently verified or modified |
| Mutation / post-change verification | Not performed |

No old Default Directory application ID was read or reused. No medical data,
PostgreSQL, Humantria API, tenant policies, apps, users or infrastructure were
modified. No Terraform, commit, push or deployment was run. No credentials were
printed or saved. Only this local documentation was added.

## Official API and least-privilege requirements

The [Microsoft disable-sign-up guide](https://learn.microsoft.com/en-us/entra/external-id/customers/how-to-disable-sign-up-user-flow)
uses an authentication events flow and illustrates a beta endpoint. Current
[stable update documentation](https://learn.microsoft.com/en-us/graph/api/authenticationeventsflow-update?view=graph-rest-1.0)
and the [stable handler schema](https://learn.microsoft.com/en-us/graph/api/resources/oninteractiveauthflowstartexternalusersselfservicesignup?view=graph-rest-1.0)
also document the update and `isSignUpAllowed`. The proposed request therefore
uses `v1.0`; unsupported operations must be reported, not bypassed or silently
retried against a different API version.

- Flow GET/list: `EventListener.Read.All` (or existing `EventListener.ReadWrite.All`).
- Flow PATCH: `EventListener.ReadWrite.All`; for delegated administration, the
  least-privileged documented role is **External ID User Flow Administrator**.
- App discovery GET: `Application.Read.All`, if discovering the current Web app
  through Graph. This permission is not needed merely to PATCH an already
  independently verified flow ID.
- Organization identity GET: delegated `User.Read` can return ID, display name and
  verified domains; additional organization fields need `Organization.Read.All`.

These permissions refer to **Microsoft Graph**, not Humantria API's `Health.Read`.
The reported administrative consent for `Health.Read` does not establish Graph
administrative permission. No additional permission/role/consent was granted.

References: [list flows](https://learn.microsoft.com/en-us/graph/api/identitycontainer-list-authenticationeventsflows?view=graph-rest-1.0),
[get flow](https://learn.microsoft.com/en-us/graph/api/authenticationeventsflow-get?view=graph-rest-1.0),
[list applications](https://learn.microsoft.com/en-us/graph/api/application-list?view=graph-rest-1.0),
[get organization](https://learn.microsoft.com/en-us/graph/api/organization-get?view=graph-rest-1.0).
Documentation consulted on the inspection date; effective permissions remain unverified.

## Read-only inspection to resume

Use an administrator-controlled authenticated CLI/session. Do not paste tokens,
inspect cache files, enable debug/verbose HTTP logging or write credentials to
files. The following are **prepared commands, not executed commands**:

```sh
az account show --query '{tenantId:tenantId,tenantDisplayName:tenantDisplayName}' --output json
az account list --all --query '[].{tenantId:tenantId,tenantDisplayName:tenantDisplayName,isDefault:isDefault}' --output json
az rest --method get --url 'https://graph.microsoft.com/v1.0/organization?$select=id,displayName,verifiedDomains'
az rest --method get --url 'https://graph.microsoft.com/v1.0/applications?$filter=displayName%20eq%20%27Humantria%20Web%27&$select=id,appId,displayName'
az rest --method get --url 'https://graph.microsoft.com/v1.0/identity/authenticationEventsFlows'
```

CLI context alone is insufficient. Compare the Graph organization ID and verified
domain with the external tenant's administrator-confirmed directory ID; confirm
external tenant type in the Entra tenant overview. Do not accept the display name
alone, or continue if the session belongs to Default Directory. A subscription
listing is not complete evidence of all accessible external tenants.

Follow Graph pagination as needed. Identify the exact `humantria-signin` flow,
record its resource ID and `@odata.type`, and verify
`conditions.applications.includeApplications[].appId` contains the **current**
Humantria Web client ID retrieved from this same tenant. Reject duplicate or
ambiguous matches; do not substitute the application object ID for its client ID.
The official list-flows documentation also supports filtering by associated app ID.

Then read the identified resource (replace the placeholder only after verification):

```http
GET https://graph.microsoft.com/v1.0/identity/authenticationEventsFlows/<VERIFIED_FLOW_ID>
```

Capture its configuration as a credential-free in-memory baseline, including the
interactive handler, application associations, authentication methods/providers
and existing MFA-related settings if returned. Resolve provider references with
read-only Graph requests when necessary; a provider ID alone does not establish
that Email with password remains configured. Missing/omitted properties must be
reported as unverified. Preserve all pages and stop on insufficient permission.

## Proposed mutation — NOT EXECUTED; approval required

```http
PATCH https://graph.microsoft.com/v1.0/identity/authenticationEventsFlows/<VERIFIED_FLOW_ID>
Content-Type: application/json

{
  "@odata.type": "#microsoft.graph.externalUsersSelfServiceSignUpEventsFlow",
  "onInteractiveAuthFlowStart": {
    "@odata.type": "#microsoft.graph.onInteractiveAuthFlowStartExternalUsersSelfServiceSignUp",
    "isSignUpAllowed": false
  }
}
```

The type annotations are Graph's documented polymorphic type discriminators, not
additional policy changes. Verify the returned resource types before preparing a
resource-bound approval. No other property, collection, provider, app association
or MFA setting is included. No new flow is created.

Expected impact: the targeted flow permits existing-account sign-in and prevents
public sign-up. Every application using that flow is affected; inspect associations
before approval. Other flows are outside scope. The expected impact is documented
behavior, not a claim that this tenant has been changed or UI-tested.

Rollback: after separately approved reversal, send the same typed PATCH to the
same verified flow with the **exact previously observed Boolean** instead of
`false`, then GET and compare. Do not assume the baseline was `true`. If already
`false`, report a no-op rather than issue an unnecessary write. If baseline is
missing/unknown, do not mutate or promise a precise rollback.

## Mandatory resource-bound approval gate

Before any tenant mutation, present all of:

- Verified tenant name, directory ID and external-tenant evidence.
- Verified flow name, resource ID and type; associated current Web client ID.
- Actual returned `isSignUpAllowed`, desired `false`, full method/endpoint/body.
- Required Graph permission and effective administrative role/access evidence.
- Applications affected, expected impact and baseline-specific rollback.

**Stop and obtain explicit user approval of those concrete values.** This report
is a template, not an approval request for an unidentified resource. Authentication,
permission consent or installation assistance does not authorize the PATCH. Re-read
the resource before executing an approved change; if the baseline changed, return
for review. Do not execute PATCH, PUT, DELETE, consent grants or any tenant write
until expressly approved. On unsupported API behavior or insufficient permissions,
stop and report the block without bypassing security controls.

After approval only: issue the minimal PATCH, then GET the same resource and
require an explicit returned `isSignUpAllowed = false`. A 204 alone is insufficient.
Compare before/after values structurally, excluding only transport annotations
such as `@odata.context`; confirm unchanged associated app IDs, providers/methods,
MFA configuration and every other returned policy value. Report any difference,
omission or unverified external setting instead of asserting nothing else changed.

## Validation and Sprint 7B.2 pending work

No live Graph validation or UI validation was possible in this environment.
To unblock read-only diagnosis, make an authorized CLI/session available for the
confirmed external tenant, or provide credential-free outputs from the documented
GETs. Never provide access/refresh tokens, client secrets or credential files.
Then complete the resource-specific approval gate before any mutation.

After the HTTPS Redirect URI and application are available, test separately:

1. A previously enabled synthetic account can begin and complete sign-in.
2. A visitor cannot register through the targeted user flow, including direct
   attempts to reach its sign-up path; avoid creating a real account during tests.
3. An authenticated identity absent from the local allowlist cannot read clinical
   endpoints, including direct API requests with a correctly issued API token.
4. A clinician with sharing can read the synthetic patient; after revocation the
   next request is denied, even while the clinician session remains valid.

Use only synthetic clinical fixtures and test identities. Provider sign-up policy,
local identity authorization and sharing revocation are distinct controls. Do not
claim UI success before those tests, and do not claim sign-up disabled without the
confirming Graph GET. Sprint 7B.2 remains pending authenticated inspection, explicit
change approval/application, Graph verification and subsequent HTTPS UI validation.
