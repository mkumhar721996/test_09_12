---
id: ADR-0003
category: component
title: Payroll Worker
status: superseded
superseded_by: ADR-0018
component_id: comp_payroll_worker
responsibility: 'Background jobs: payroll runs, statutory deduction calculation, payslip
  generation and notifications.'
kind: worker
split_reason: Payroll runs are long, scheduled batch work with different load and
  isolation needs than interactive requests.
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
- type: human
  ref: payroll processing, statutory deductions, and payslips
basis: stated
draft_key: components|payroll worker
---

## Context

Kept separate because Payroll runs are long, scheduled batch work with different load and isolation needs than interactive requests.

Grounded in the person's words ("payroll processing, statutory deductions, and payslips").

## Decision

**Rule.** Batch payroll runs and payslip generation execute in the Payroll Worker, never inside an API request.

Background jobs: payroll runs, statutory deduction calculation, payslip generation and notifications.

## Talks to

- **Relational Database** (shared-storage) — worker reads and writes payroll data
- **Email Service** (async) — Email notifications (leave approvals, payroll completion, payslip delivery)
- **Biometric Attendance System** (sync) — Accepted: Worker pulls from the vendor API

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

The reason it is kept separate no longer holds (Payroll runs are long, scheduled batch work with different load and isolation needs than interactive requests).

## Evidence

Basis: stated.
- human: payroll processing, statutory deductions, and payslips
