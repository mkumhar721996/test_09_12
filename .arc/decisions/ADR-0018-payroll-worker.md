---
id: ADR-0018
category: component
title: Payroll Worker
status: accepted
superseded_by: null
component_id: comp_payroll_worker
responsibility: 'Background jobs: payroll runs, statutory deduction calculation, payslip
  generation and notifications. Today only a NestJS skeleton with a status check exists;
  no payroll logic is built yet.'
kind: worker
serves:
- TEST-09-12-EPIC-005
- TEST-09-12-EPIC-006
- TEST-09-12-EPIC-007
split_reason: 'Already built as a skeleton: the NestJS application in apps/worker.'
talks_to:
- component_id: comp_relational_database
  interaction: shared-storage
  evidence: worker reads and writes payroll data
- component_id: comp_email_service
  interaction: async
  evidence: Email notifications (leave approvals, payroll completion, payslip delivery)
- component_id: comp_biometric_attendance_system
  interaction: sync
  evidence: 'Accepted: Worker pulls from the vendor API'
rule: Batch payroll runs and payslip generation execute in the Payroll Worker, never
  inside an API request.
evidence:
- type: scan
  ref: apps/worker/src/payroll.service.ts
basis: derived
supersedes:
- ADR-0003
draft_key: components|payroll worker
---

## Context

Kept separate because Already built as a skeleton: the NestJS application in apps/worker.

Grounded in the codebase scan (apps/worker/src/payroll.service.ts).

Serves: TEST-09-12-EPIC-005, TEST-09-12-EPIC-006, TEST-09-12-EPIC-007.

## Decision

**Rule.** Batch payroll runs and payslip generation execute in the Payroll Worker, never inside an API request.

Background jobs: payroll runs, statutory deduction calculation, payslip generation and notifications. Today only a NestJS skeleton with a status check exists; no payroll logic is built yet.

## Talks to

- **Relational Database** (shared-storage) — worker reads and writes payroll data
- **Email Service** (async) — Email notifications (leave approvals, payroll completion, payslip delivery)
- **Biometric Attendance System** (sync) — Accepted: Worker pulls from the vendor API

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

The reason it is kept separate no longer holds (Already built as a skeleton: the NestJS application in apps/worker).

## Evidence

Basis: derived.
- Code: [`apps/worker/src/payroll.service.ts`](../../apps/worker/src/payroll.service.ts)
