---
id: ADR-0019
category: component
title: Relational Database
status: proposed
superseded_by: null
component_id: comp_relational_database
responsibility: System of record for employees, attendance, leave, payroll runs, deductions
  and payslips; runs on PostgreSQL (proposed, Amazon RDS on AWS). The API already
  connects with the pg driver and keeps a migration for defect attachments (apps/api/migrations).
kind: infrastructure
serves:
- TEST-09-12-EPIC-004
- TEST-09-12-EPIC-005
- TEST-09-12-EPIC-006
- TEST-09-12-EPIC-007
split_reason: Backing store the project uses for transactional payroll data.
rule: Only the HR Payroll API and Payroll Worker access the Relational Database.
evidence:
- type: scan
  ref: apps/api/migrations/0001_defect_attachments.sql
basis: assumed
supersedes:
- ADR-0004
draft_key: components|relational database
---

## Context

Kept separate because Backing store the project uses for transactional payroll data.

Grounded in the codebase scan (apps/api/migrations/0001_defect_attachments.sql).

Serves: TEST-09-12-EPIC-004, TEST-09-12-EPIC-005, TEST-09-12-EPIC-006, TEST-09-12-EPIC-007.

## Decision

**Rule.** Only the HR Payroll API and Payroll Worker access the Relational Database.

System of record for employees, attendance, leave, payroll runs, deductions and payslips; runs on PostgreSQL (proposed, Amazon RDS on AWS). The API already connects with the pg driver and keeps a migration for defect attachments (apps/api/migrations).

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

A person confirms or replaces this assumption.

## Evidence

Basis: assumed.
- Code: [`apps/api/migrations/0001_defect_attachments.sql`](../../apps/api/migrations/0001_defect_attachments.sql)
