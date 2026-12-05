# HealthSync access architecture proposal

Status: **proposal for review, not implemented**. October 26, 2026.

HealthSync is the product identity. Repository/package names and existing endpoint
and table names remain unchanged. Trademark/name availability has not been
verified; this document makes no exclusivity claim.

## 1. Domain and boundaries

Authentication establishes a person or service identity. Authorization decides
whether that identity may perform a particular action on an explicitly scoped
resource now. A successful login, organization membership, possession of a
patient UUID or the current POC token is insufficient to grant clinical access.

An organization represents a clinic, practice or independent doctor's practice.
An independent doctor receives a single-member organization; there is no special
unscoped clinical access. A doctor may have multiple memberships and explicitly
select an active organization, subject to a server-side membership check.

A patient has a private canonical identity and may participate in several
organizations. An association is not permission to copy, merge or expose medical
records between organizations. Records belong to an organization-specific patient
relationship. Initial cross-organization record sharing remains outside the
recommended first implementation.

The same person may be a doctor and a patient. Separate profiles may link to one
UserIdentity; role selection never changes which patient records they may access.
No global patient directory, identity matching by email or automatic cross-clinic
profile discovery is proposed.

## 2. Minimal proposed data model

These are conceptual tables, **not migration instructions**. Existing patient UUIDs
and `organization_key` require an explicit future mapping/migration plan; they are
not silently reinterpreted as a universal person identifier.

| Entity | Minimum attributes / constraints | Purpose |
| --- | --- | --- |
| Organization | UUID, display_name, status, created_at | Tenant boundary; clinical practice or clinic |
| UserIdentity | UUID, issuer, subject, status, session_version; UNIQUE(issuer, subject) | Verified external or locally issued individual identity; no clinical payload |
| Doctor | UUID, identity_id UNIQUE, status; professional verification reference/status | Individual professional; registration verification policy remains a product decision |
| OrganizationMembership | organization_id, doctor_id, role, status, granted_at, revoked_at; UNIQUE(organization_id, doctor_id) | Many-to-many memberships; administrator role alone has no medical-read permission |
| Patient | UUID, identity_id nullable UNIQUE, status | Private patient identity; patients need not have an account initially |
| PatientOrganization | organization_id, patient_id, status, enrolled_at, revoked_at; UNIQUE(organization_id, patient_id) | Organization-local record scope and association; enrollment is not a reading grant |
| Consent | UUID, organization_id, patient_id, granted_by_identity_id, authority_basis, grantee_type, doctor_id nullable, purpose_code, scope, notice_version, granted_at, expires_at nullable, revoked_at nullable | Recorded sharing decision and evidence reference; recipient and purpose explicit |
| DoctorPatientAccess | UUID, organization_id, patient_id, doctor_id, consent_id, allowed_action, granted_at, expires_at nullable, revoked_at nullable | Explicit effective doctor-to-patient permission within one tenant |
| AuditEvent | UUID, occurred_at, actor_identity_id, organization_id, resource reference, action, purpose, decision, reason_code, correlation_id | Restricted, tamper-evident access/change evidence without measurement content |

Composite foreign keys bind grants to the same organization/patient as Consent,
PatientOrganization and OrganizationMembership. A doctor-targeted consent must
match the doctor's grant. An organization-targeted consent does not automatically
create access for every member; issuing named doctor grants requires an authorized
workflow. Null recipient fields are constrained by grantee type. Times are
UTC-aware, expiry follows grant time, and each grant's validity is no wider than
its consent's scope or expiry. Revoked grants are retained as historical evidence;
new authorization uses a new grant rather than overwriting history.

Identity verification and representation authority are distinct: recording a
`granted_by_identity_id` does not establish that the actor may act for the patient.
The initial implementation should accept grants only from the verified patient.
Guardians, proxies, minors and organization-issued non-consent legal bases require
an explicitly reviewed workflow before support is added.

```mermaid
erDiagram
  UserIdentity ||--o| Doctor : authenticates
  UserIdentity o|--o| Patient : authenticates
  Doctor ||--o{ OrganizationMembership : belongs_through
  Organization ||--o{ OrganizationMembership : contains
  Patient ||--o{ PatientOrganization : participates_through
  Organization ||--o{ PatientOrganization : owns_scope
  PatientOrganization ||--o{ Consent : scopes
  UserIdentity ||--o{ Consent : grants_as_verified_actor
  Consent ||--o{ DoctorPatientAccess : bounds
  OrganizationMembership ||--o{ DoctorPatientAccess : limits_doctor
  PatientOrganization ||--o{ DoctorPatientAccess : limits_patient
  UserIdentity ||--o{ AuditEvent : acts
  Organization ||--o{ AuditEvent : scopes
```

## 3. Authentication strategy

Prefer standard OIDC authorization-code flow with PKCE for a reviewed identity
service. The Next.js server acts as the browser-facing session boundary: provider
and backend credentials remain server-side. Sessions use opaque identifiers in
Secure, HttpOnly, SameSite cookies over HTTPS, explicit idle/absolute expiry,
rotation after login and privilege changes, and server-side invalidation. Validate
issuer, audience, signature, expiry, nonce and state; do not treat an arbitrary
JWT or email address as proof of a local role. Require MFA for professional
accounts, preferably phishing-resistant methods when supported and practical.

Use CSRF defenses and origin checks for state-changing requests. Do not store
access/refresh tokens in localStorage. Do not put sessions or credentials in URLs,
logs or analytics. Identity recovery, invitation acceptance, verified professional
onboarding and deprovisioning are part of the review, not optional UI details.

The backend verifies individually attributable short-lived credentials or a
reviewed trusted server session mechanism. Forwarding the existing shared POC
capability after login would not bind authorization/audit to the authenticated
person. The capability must be retired from medical-user routes when individual
access is introduced; no unverified patient headers substitute for authorization.

## 4. Authorization and IDOR protection

Proposed medical read decision, evaluated **for every request**:

1. Identity, session and Doctor are active; the credential is valid for this API.
2. Active organization is validated against the doctor's active membership.
3. PatientOrganization exists and is active for that organization.
4. A named DoctorPatientAccess permits the action, purpose and dataset scope.
5. Consent is active, unexpired, not revoked and matches that grant and recipient.
6. Every selected measurement/source/import belongs to the authorized tenant and
   patient scope; projections include only fields needed by the operation.
7. A bounded access-decision audit event is accepted under the defined policy.

Deny if any fact is absent, mismatched or unavailable. An administrator may manage
membership but cannot read medical data without an explicit clinical grant.
Initial actions should be narrowly enumerated (for example `analytics:read`);
importing, exporting and managing access require separate decisions. No emergency
break-glass access is included without a separately reviewed requirement.

Future patient-selection routes may accept a resource identifier, but it is only
a lookup input: the backend must enforce the full scope. Return consistent
not-found/forbidden behavior to reduce enumeration. Do not accept organization,
role or clinician claims from unverified browser fields. Tests must include two
patients in one tenant, two tenants, one doctor in multiple tenants and revoked
or expired links. This follows OWASP's deny-by-default and per-request validation
guidance; the concrete relationship policy above is a HealthSync design proposal.
[OWASP authorization guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).

## 5. Tenant isolation

Carry a verified organization context through API, service and parameterized
repository queries. Clinical tables need explicit ownership tied to
PatientOrganization, with composite keys preventing cross-tenant source/job links.
A shared canonical Patient ID must never imply unioning another tenant's records.
Global identity lookup must not reveal other clinic memberships to callers.

PostgreSQL RLS is defense in depth after the policy is specified and tested. Use
an unprivileged runtime role and transaction-local verified tenant/actor context;
never a superuser or BYPASSRLS role. Connection pools must not retain an earlier
request's context. Audit negative tests with missing context, connection reuse
and cross-tenant resource references. A migration/maintenance role stays separate.
These are future requirements, not controls demonstrated by Sprint 5's current
POC, whose repository SELECTs use the existing configured patient and organization.

## 6. Consent, purpose and legal basis

Consent stores the verified authorizer, recipient, specific purpose, dataset/action
scope, notice version, grant time, optional expiry and revocation time. Evidence
should be access-controlled and referenced rather than placed in ordinary logs.
New purposes or wider sharing require a new reviewed decision. A recipient
organization's consent never bypasses the named doctor grant rule.

Health information is sensitive personal data under the LGPD. Article 11 provides
specific processing grounds; consent is not the only possible ground, and health
protection has defined conditions. The product must determine controller/operator
responsibilities and the lawful basis for each processing purpose before clinical
use. Do not apply a blanket legitimate-interest justification to sensitive health
data. Consent revocation and legal retention obligations are distinct; stopping
sharing does not automatically authorize deletion of all historical records.
This is an engineering proposal requiring qualified legal/privacy review, not a
compliance certification. See the [LGPD, especially articles 5, 8, 11, 18 and 46](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm)
and [ANPD guidance on legal grounds](https://www.gov.br/anpd/pt-br/acesso-a-informacao/perguntas-frequentes).

## 7. Auditing and effective revocation

Keep access-decision auditing separate from operational logs. Audit permitted and
denied reads, grants, revocations, tenant switches and administrative changes;
store actor, resource reference, purpose and fixed reason codes, never clinical
values, bearer tokens, full URLs or request bodies. Audit references remain
sensitive metadata: restrict readers, define retention, protect integrity and
monitor tampering. Establish a bounded fail-closed policy for clinical reads if
the required audit trail cannot be recorded. Avoid uncontrolled denial-log volume.

Revocation commits an authoritative timestamp and invalidates affected grants,
server sessions or authorization versions as appropriate. Evaluate current grant
state on each read; do not rely solely on long-lived JWT role claims or eventual
cache expiry. Define the boundary: requests authorized after revocation commits
must fail; already-transmitted content cannot be recalled. Cancel future paged
reads/streams, clear relevant UI state and reject subsequent requests. If atomic
ordering with in-flight reads is required, specify locking/version checks and
response cancellation rather than promising impossible retroactive erasure.

## 8. Principal risks and decisions

| Risk | Proposed control / remaining decision |
| --- | --- |
| Shared POC token used as medical identity | Replace medical-route capability with individual sessions; no current production readiness claim |
| Membership mistaken for medical access | Require explicit patient grant and matching purpose/consent |
| Multi-tenant IDOR / pooled context leak | Composite scope, parameterized predicates, tested RLS and transaction-local context |
| Stolen sessions / account recovery takeover | MFA, rotation, expiry, recovery verification and revocation |
| Overbroad organization consent | Named doctor access; no implicit access for new clinic members |
| Revocation lag | Authoritative per-request checks; versioned sessions; explicit in-flight boundary |
| Audit trail leaking diagnoses or relationships | Minimal restricted metadata, retention and integrity controls |
| Identity-provider disclosure / lock-in | Opaque identifiers, reviewed data location/subprocessors/contracts; no clinical payload to IdP |
| Incorrect patient identity linking | Verified enrollment; no automatic matching by name/email |
| Clinical reads through unauthenticated frontend | Keep Sprint 5 synthetic/loopback; block real-use rollout until individual authorization is verified |

## 9. Implementation alternatives

| Approach | Security and operations | Cost and maintenance |
| --- | --- | --- |
| Managed standards-based identity | Established MFA/recovery/key rotation may reduce operational burden; still requires correct session integration, authorization and supplier review | Recurring usage/feature charges, regional options and contractual constraints depend on provider; application authorization remains our responsibility |
| Self-operated identity service / implementation | Greater infrastructure control; team must operate patching, recovery, abuse prevention, credential handling, signing-key rotation and incident response | Hosting, on-call and security expertise replace some provider costs; a lower total cost cannot be assumed |

Do not write password storage or token cryptography from scratch. If self-operated
identity is chosen, prefer a maintained standards-based service/library with an
explicit operational owner. Neither choice solves tenant authorization or patient
consent automatically. No provider, pricing plan, external account or service is
selected or configured in Sprint 5.

## 10. Recommendation for Sprint 6 review

Approve the domain rules first: who grants access, precise purposes/actions,
patient identity verification, organization ownership and revocation semantics.
Then compare a short provider shortlist against MFA/recovery, data location,
contracts, expected usage cost and operational capability. Prefer evaluating a
managed OIDC option to reduce credential-management work, subject to that review;
this is not automatic supplier selection.

Implement the smallest individual-authentication and named-doctor read flow with
synthetic data first. Demonstrate membership/grant/consent isolation, denial by
default, session invalidation, audit integrity, CSRF protection and revocation
before authorizing any real medical access. Plan data migrations separately after
the ownership model is approved. No Sprint 6 work, identity migration or production
authentication is implemented by this proposal.
