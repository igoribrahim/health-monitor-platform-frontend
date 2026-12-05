# InBody integration feasibility — Sprint 6.1

Consulted: **2026-10-31, America/Sao_Paulo**. Research used public manufacturer
product pages, official regional support articles, developer guidance and terms.
No login, credential request, application registration, vendor message, API data
request, clinic access or integration implementation was performed.

## 1. Executive conclusion

**An official integration offering exists. It is not established that HealthSync
can access it in Brazil under the clinic's current device/software/contract.**
InBody's product documentation describes InBody Connect, server-to-server Web API
and a Partner API offering. This is stronger evidence than merely finding a web
portal. The public developer guide describes account/key authentication; endpoint
reference documentation is login-gated. Brazil-specific eligibility, hosting,
pricing and approved clinical-data use require supplier confirmation. [S1, S2, S3]

Do not commit to API integration first. The recommended next experiment is a
**synthetic, offline structured-export mapping exercise**, once the supplier
provides an authorized schema/sample. This reduces uncertainty about fields,
units, missing values, provenance and identity before pursuing a cloud connector.
It is a proposed future task, not functionality implemented in this sprint.
Publicly readable guidance describes an access-controlled commercial API; it
does not establish an anonymous public-data API or unrestricted partner access.

## 2. Official sources consulted

Every URL below was consulted on 2026-10-31. Evidence is region-specific; a USA
or Japan feature is not automatically available under a Brazilian contract.

| ID | Official source | Evidence / access limitation |
| --- | --- | --- |
| S1 | [InBody Connect product documentation](https://inbody.com/kr/en/products/category/software/23) | Official integration and desktop-export product overview. |
| S2 | [USA WebAPI public guide](https://apiusa.lookinbody.com/Home/Document) | REST/HTTP, `Account` and `API-KEY` headers; JSON example; local UserID versus connected-location UserToken/phone search. |
| S3 | [USA API reference](https://apiusa.lookinbody.com/APIPage) | Reference requires LookinBody Web login. No credentials were supplied or requested. |
| S4 | [USA API-key onboarding](https://lbwebfaq.inbodyusa.com/support/solutions/articles/69000848771-lb-web-integration-api-key-setup) | Paid API, active subscription, application/approval, key generation, server IP and webhook setup/test. Article updated 2026-03-31. |
| S5 | [InBody LATAM LookinBody Web](https://www.inbodylatinamerica.com/lookinbody-web/) | Regional service, listed models and cloud-service condition; published basic-service price, not a Brazilian API quotation. |
| S6 | [InBody Japan integration methods](https://www.inbody.co.jp/data-cooperation-system/) | Professional Web API, subscription/fixed-IP requirement, distinct home-use OAuth consent path, local CSV/image integration. |
| S7 | [USA API Terms of Use, revision 4](https://inbodyusa.com/static/assets/files/LB%20Web%20API%20-%20Terms%20of%20Use%20%28v4%29.pdf) | Published revision dated 11/09/2023 as printed; program criteria, licensing, consent, storage and security obligations. Current applicable terms must be reconfirmed. |
| S8 | [LookinBody Web Excel export guide](https://lbwebfaq.inbodyusa.com/support/solutions/articles/69000815297-export-data-as-excel-from-lookinbody-web) | Official export by period/group/staff; one-year period limit per export; administrator password confirmation. |
| S9 | [USA integration guidance](https://lbwebfaq.inbodyusa.com/support/solutions/articles/69000873956-integration-related-guidance) | Web API and customized middleware for EHR/EMR partners; additional scoping with software support. |

Public searches also targeted Brazilian availability and Portuguese-language
software references. They did **not** establish a Brazil-specific API contract,
endpoint, tariff or supported-device matrix. This is an investigation limit, not
proof that integration is unavailable. Community reverse-engineered mobile APIs
and third-party tutorials were excluded as technical evidence. No account-gated
reference, endpoint schema or private documentation was bypassed.

## 3. Findings by confidence

### Confirmed by public documentation

- The compatibility table below consolidates the documented product capabilities;
  none alone proves HealthSync eligibility. [S1]
- The USA public guide uses `Account` and `API-KEY` request headers and illustrates
  JSON transport. It distinguishes a location-scoped UserID from a UserToken/phone
  search across connected locations. It does not expose the full assessment schema
  without reference access. [S2, S3]
- USA onboarding requires a paid service/subscription and approval, then configures
  a key, server IP and webhook details with a test. This confirms a webhook setup
  path, not a webhook event schema or reliability guarantee. [S4]
- Official structured exports exist: LookinBody120 CSV/images, plus LookinBody Web
  Excel exports. The Web export guide limits each export period to one year. [S1, S8]
- Regional clinical-system integration can involve custom middleware, so a generic
  API should not be assumed to cover every EHR workflow. [S9]

### Indications requiring validation

The LATAM product/service page supports regional cloud-service availability, but
its model list and price do not establish Brazilian API licensing. The Japan page
shows that professional API and home-use OAuth have different requirements;
HealthSync must not infer OAuth support for its intended clinical-device route.
These are leads for supplier discussion, not implementation specifications. [S5, S6]

### Not found in the accessible material

- Brazil-specific onboarding, API base URL, data region, contractual authority,
  exact pricing, supported clinic firmware/software and API feature matrix.
- Full assessment response schema, immutable assessment identifier, pagination,
  schema versions, nullable metric definitions and timestamp/timezone guarantees.
- Public proof of XML assessment export or a standardized PDF machine-readable
  ingestion contract. Result-sheet images/Excel/CSV are documented; a generic PDF
  pipeline is not established by those facts. [S1, S8]
- Public webhook signature algorithm, delivery/retry/order guarantees, replay
  handling, deletion events, incremental cursor or approved result-poll schedule.
- A published Brazilian certification/homologation checklist or SLA for HealthSync.

### Dependent on the supplier

Regional access, equipment capability, licensing, commercial terms, reference
access, consent workflow, sandbox/test-data permission, data retention/deletion
rights and production onboarding must be resolved with the authorized regional
representative. Contact information exists in the official support/onboarding
sources, but no contact was made during this sprint. [S4, S9]

## 4. Compatibility, formats, identity and limits

| Topic | Evidence and boundary |
| --- | --- |
| InBody Cloud / LookinBody Web | Official professional-device cloud route exists; internet connectivity and account/service support matter. A compatible device does not alone grant API access. [S1, S4] |
| Regional model examples | LATAM lists 270, 370S, 570, 770, 970 and BWA2.0, conditional on the device having Cloud Service. This is a regional list, not a complete global or Brazil matrix. [S5] |
| Exceptions | Japan states its current professional cloud-capable lineup except S10 can upload; subscription and a registered fixed global IP are required for that Web API route. Do not generalize this to older models or Brazil. [S6] |
| Desktop software | Global documentation describes LookinBody120 CSV/images on Windows/Mac and HL7/DICOM on Windows; Japan's local description specifies Windows. Confirm exact release, OS and firmware rather than reconciling regional claims by assumption. [S1, S6] |
| JSON | Confirmed in the public USA request/response example; metric payload fields and identifier semantics remain unverified. [S2, S3] |
| CSV / Excel / images | Official export capabilities confirmed. Encoding, delimiter, locale, units, column versions and de-identification support still need a sample/schema. [S1, S8] |
| XML / PDF | No verified generic XML or machine-readable PDF import specification was found in the consulted public material. A professional's authorized report could support manual review, with extraction separately validated. |
| Patient matching | A location UserID and a cross-location phone token are documented search concepts. Neither proves an immutable global patient identifier; phone number must not become HealthSync's patient key. [S2] |
| Assessment matching | Immutable external assessment ID and revision/deletion semantics are not verified; do not invent a deduplication key or equate patient ID with assessment ID. |
| Costs | USA setup describes paid access. LATAM advertises USD 25/month/device for the basic cloud service; this is not an API fee or Brazilian quote. Obtain a current regional proposal. [S4, S5] |
| Call limits | USA revision-4 self-serve eligibility mentions 500 daily calls per endpoint, alongside other program language. This is not a universal operational rate limit or Brazil entitlement. The effective quota and approved program require confirmation. [S7] |
| Synchronization | Webhook configuration is documented. Incremental result polling and operational webhook guarantees are not verified. Device-to-cloud synchronization is not the same as a HealthSync webhook contract. [S4] |

## 5. Comparing the alternatives

The estimates below are HealthSync engineering assessments, **not vendor
commitments or evidence that a Brazilian service has been contracted**.

| Option | Feasibility / external dependency | Estimated complexity | Traceability | Privacy considerations | MVP fit |
| --- | --- | --- | --- | --- | --- |
| A — Official API | Technically credible; depends on regional eligibility, subscription/approval, documented schema, identity mapping and permitted use. | Medium–high: credentials, bounded reads, webhooks/retries, reconciliation, revisions and deletion. No schedule promised. | Potentially strong if immutable external IDs and provenance are provided; currently unverified. | Cloud transfers, account scope, secrets, webhook authentication and deletion obligations. | Candidate after supplier gating; not chosen by default. |
| B — Official structured export | Documented CSV/Excel capability; clinic must have compatible licensed software and authorized export rights. | Low–medium for a fixed versioned sample; higher for multiple locales/devices/formats. | Preserve file provenance, row locator, original units and source timestamp; compare source records before acceptance. | Files create additional copies; minimize identifiers, restrict access and define permitted disposal before receiving any real file. | Best next synthetic mapping experiment, pending an official sample/schema and usage rights. |
| C — Authorized manual report | Possible workflow design; requires explicit patient/professional authorization and acceptable document-use terms. No upload feature implemented here. | Low for human entry/review; medium–high if OCR/extraction is later requested. | Retain document reference and reviewer decision under an approved policy; distinguish transcription from verified measurement. | Documents may carry full identifiers; validate authorization and minimize stored content. | Small-volume fallback; weakest automation, highest transcription/review burden. |

Official export capability alone does not authorize redistribution, storage or
bypassing API license conditions. Regional contractual rights for B/C must be
confirmed, especially if the application also enters an API agreement.

## 6. Security, consent and contractual gates

**Documented regional obligations:** USA terms require secret credentials,
applicable consent and deletion controls, restrict stored content and non-API
access, distinguish self-serve/vetted programs, and allow security review. They
also restrict automated profile refresh; whether a particular result-sync flow is
permitted must be clarified. Clauses 3.1(r), 4.3(d/f), 5.2 and 7.1 need review with
the applicable agreement before choosing a route. These USA terms are evidence
of gates, not a legal conclusion about a Brazilian contract. [S7]

**Proposed HealthSync safeguards for a future authorized POC:**

- Use a vendor-sanctioned test environment and synthetic assessments first.
  Do not assume an anonymous sandbox or permission to create accounts exists.
- Keep account credentials and API keys on a server, never in browser code,
  URLs, logs, screenshots or exported fixtures. Scope access to the authorized
  clinic and map each source identity to the internal patient explicitly.
- Validate permissions, legal basis/consent and withdrawal handling with the
  clinic's privacy owner, including applicable Brazilian privacy requirements,
  contractual roles, data regions and cross-border transfers. A foreign security
  or compliance claim is not proof of Brazilian compliance.
- Confirm HTTPS/TLS expectations, secret rotation, IP restrictions and revocation.
  Obtain the webhook authentication/replay contract before receiving callbacks.
- Bound input size, validate schemas/units/dates and keep absent values null.
  Retain a verification decision; never label imported/reported data as independently
  clinically verified merely because a transport or checksum validated.
- Define permitted storage, audit visibility, provenance and erasure semantics
  before accepting any clinical data. Do not change the existing real-validation
  environment or its retention period for this research.
- Preserve revisions and idempotence only after immutable assessment identifiers
  are confirmed. Treat phone-number changes/reuse and cross-location scope as
  identity risks, not automatic patient matches.

No such security infrastructure or consent workflow was implemented this sprint.

## 7. Minimal future assessment representation (design only)

This is a field discussion, **not a proposed migration or persistent entity**.

| Field | Required meaning |
| --- | --- |
| Internal assessment ID | HealthSync identifier independent of vendor identity. |
| Internal patient ID | Authorized internal patient reference; never a phone-derived key. |
| Measurement date/time | Source date; nullable time and explicit timezone/precision when known. Do not invent midnight as an observed time. |
| Weight | Nullable original value, original unit and validated kg normalization. |
| Body-fat percentage | Nullable reported value, unit %, preserved original precision. |
| Fat mass | Nullable reported value in kg; do not backfill it from the reported percentage. |
| Muscle mass | Nullable value and precise metric definition if known, e.g. skeletal versus other muscle metric. |
| BMI | Nullable reported value with source definition/unit. |
| Manufacturer/model/method | Known values only; firmware/software version if available; unknown stays null. |
| Source / external IDs | Clinic/system scope, external patient and assessment IDs when verified, source document/row reference where applicable. |
| Verification | Separate reported/transcribed, document-checked and independently verified states; actor/time/evidence when a check occurred. |
| Imported at | Import timestamp separate from measurement date/time. |
| Metric provenance | For each metric, distinguish instrument-reported/measured status if documented, manually informed/transcribed values and calculations. Vendor output is not automatically independent verification. |
| Derived remainder | Optional display calculation: weight minus fat mass, with operands and derivation; not measured muscle, water, bone or lean mass. |

No unknown metric should be replaced with zero or silently inferred from another
field. Do not equate two devices/methods when comparing assessment histories.

## 8. Questions for InBody / the authorized regional supplier

1. Is official clinical-system integration sold and supported in Brazil for this
   clinic? Which contracting entity, data region and regional endpoint apply?
2. Which exact equipment model/firmware and LookinBody release/OS are required?
   Is there a separate professional Web API, Partner API or other program?
3. What are enrollment/approval, license, fees, quota, support, SLA and certification
   requirements? Is synthetic sandbox access offered and under what restrictions?
4. Which authentication, IP allowlist, rotation, role and clinic-scoping controls
   apply? Is any OAuth route relevant to professional measurements?
5. Provide an authorized sample/schema with field definitions, units, nullability,
   timestamp/timezone, external patient IDs and immutable assessment/revision IDs.
6. Which JSON/CSV/Excel/report exports are available, versioned and licensed for
   HealthSync use? What does each muscle metric mean? Is XML/PDF supported?
7. What webhook events, authentication/signatures, retries, ordering, test delivery,
   deduplication and deletion notifications exist? Is result polling permitted?
8. What consent, access, storage, export, revocation, retention/deletion and
   international-transfer obligations apply to API versus user-supplied files?
9. How are patient merges, changed phone numbers, corrected results and device
   clock errors represented? Can data be limited to one patient/clinic?

## 9. Recommended next experiment

Start with option B **only as a schema-validation exercise**: request an official
blank specification or authorized fully synthetic export for the clinic's exact
software version. Agree the sample's permitted use first. Build a small isolated
parser test in a separately authorized future task, comparing original values,
units, dates, null muscle mass and source identifiers without a clinical database.
Include duplicate/revised records, ambiguous identity and wrong-unit cases.

Acceptance for that later experiment: deterministic mapping, no inferred metrics,
original-value provenance, explicit patient/assessment identity rules, invalid-row
rejection and a documented reconciliation of schema gaps with the supplier.
Only after those findings and the Brazil/commercial/privacy gates should the team
decide whether A, B or C deserves an implemented POC.
