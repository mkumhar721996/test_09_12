---
id: ADR-0017
category: component
title: HR Payroll API
status: accepted
superseded_by: null
component_id: comp_hr_payroll_api
responsibility: Business logic and authorization for employee records, attendance,
  leave, payroll calculation rules, statutory deductions and payslip access. Today
  the built code is the defect module (view, edit, attachments) with Okta-role guards
  and a PostgreSQL attachments store; the HR and payroll modules are not built yet.
kind: api_service
serves:
- TEST-09-12-EPIC-003
- TEST-09-12-EPIC-004
- TEST-09-12-EPIC-005
- TEST-09-12-EPIC-006
- TEST-09-12-EPIC-007
- TEST-09-12-EPIC-012
- TEST-09-12-EPIC-017
- TEST-09-12-EPIC-033
- TEST-09-12-EPIC-034
- TEST-09-12-EPIC-038
- TEST-09-12-STORY-017
- TEST-09-12-STORY-018
- TEST-09-12-STORY-019
- TEST-09-12-STORY-020
split_reason: 'Already built: the NestJS service in apps/api, serving the web client
  and owning the domain rules.'
talks_to:
- component_id: comp_relational_database
  interaction: sync
  evidence: apps/api/src/attachments/attachments.module.ts
- component_id: comp_payroll_worker
  interaction: async
  evidence: API triggers payroll runs asynchronously
- component_id: comp_identity_provider
  interaction: sync
  evidence: 'Accepted: Okta'
rule: All reads and writes of HR and payroll data go through the HR Payroll API, which
  enforces role-based access.
evidence:
- type: scan
  ref: apps/api/src/defects/defects.controller.ts
  lines: '6'
- type: scan
  ref: apps/api/src/attachments/attachments.controller.ts
basis: derived
supersedes:
- ADR-0002
draft_key: components|hr payroll api
---

## Context

Kept separate because Already built: the NestJS service in apps/api, serving the web client and owning the domain rules.

Grounded in the codebase scan (apps/api/src/defects/defects.controller.ts), the codebase scan (apps/api/src/attachments/attachments.controller.ts).

Serves: TEST-09-12-EPIC-003, TEST-09-12-EPIC-004, TEST-09-12-EPIC-005, TEST-09-12-EPIC-006, TEST-09-12-EPIC-007, TEST-09-12-EPIC-012, TEST-09-12-EPIC-017, TEST-09-12-EPIC-033, TEST-09-12-EPIC-034, TEST-09-12-EPIC-038, TEST-09-12-STORY-017, TEST-09-12-STORY-018, TEST-09-12-STORY-019, TEST-09-12-STORY-020.

## Decision

**Rule.** All reads and writes of HR and payroll data go through the HR Payroll API, which enforces role-based access.

Business logic and authorization for employee records, attendance, leave, payroll calculation rules, statutory deductions and payslip access. Today the built code is the defect module (view, edit, attachments) with Okta-role guards and a PostgreSQL attachments store; the HR and payroll modules are not built yet.

## Talks to

- **Relational Database** (sync) — apps/api/src/attachments/attachments.module.ts
- **Payroll Worker** (async) — API triggers payroll runs asynchronously
- **Identity Provider** (sync) — Accepted: Okta

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

The reason it is kept separate no longer holds (Already built: the NestJS service in apps/api, serving the web client and owning the domain rules).

## Evidence

Basis: derived.
- Code: [`apps/api/src/defects/defects.controller.ts` lines 6](../../apps/api/src/defects/defects.controller.ts#L6)
- Code: [`apps/api/src/attachments/attachments.controller.ts`](../../apps/api/src/attachments/attachments.controller.ts)
