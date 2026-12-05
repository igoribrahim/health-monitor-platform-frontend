# Sprint 8 — frontend integration

See `../../health-monitor-platform-backend/docs/sprint-8-treatment-timeline.md` for the API, temporal rules, local execution and data limitations, and `../../health-monitor-platform-backend/docs/sprint-8-validation.md` for verification results and the complete file inventory.

The new API-mode /peso view uses TreatmentTimelineChart, TreatmentPeriodFilter, TreatmentEventMarkers and TreatmentLegend. It shares the server-side session client and does not send credentials to browser storage. Runtime validation is in src/features/treatment/timeline-contract.ts; the exported treatment OpenAPI contract is docs/contracts/treatment.openapi.json. Existing demo components are preserved.

All newly introduced synthetic observations live exclusively in tests; tests/treatment_seed.py in the backend is invoked only by the guarded synthetic browser harness. Production code never imports it.
