---
id: ADR-0002
category: component
title: HR Payroll API
status: superseded
superseded_by: ADR-0017
component_id: comp_hr_payroll_api
responsibility: Business logic and authorization for employee records, attendance,
  leave, payroll calculation rules, statutory deductions and payslip access.
kind: api_service
split_reason: Single API serving all clients and owning the domain rules.
talks_to:
- component_id: comp_relational_database
  interaction: sync
  evidence: API persists data
- component_id: comp_payroll_worker
  interaction: async
  evidence: API triggers payroll runs asynchronously
- component_id: comp_identity_provider
  interaction: sync
  evidence: 'Accepted: Okta'
rule: All reads and writes of HR and payroll data go through the HR Payroll API, which
  enforces role-based access.
evidence:
- type: human
  ref: manage employee records, attendance, leave, payroll processing, statutory deductions,
    and payslips
basis: stated
draft_key: components|hr payroll api
---

## Context

Kept separate because Single API serving all clients and owning the domain rules.

Grounded in the person's words ("manage employee records, attendance, leave, payroll processing, statutory deductions, and payslips").

## Decision

**Rule.** All reads and writes of HR and payroll data go through the HR Payroll API, which enforces role-based access.

Business logic and authorization for employee records, attendance, leave, payroll calculation rules, statutory deductions and payslip access.

## Talks to

- **Relational Database** (sync) — API persists data
- **Payroll Worker** (async) — API triggers payroll runs asynchronously
- **Identity Provider** (sync) — Accepted: Okta

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

The reason it is kept separate no longer holds (Single API serving all clients and owning the domain rules).

## Evidence

Basis: stated.
- human: manage employee records, attendance, leave, payroll processing, statutory deductions, and payslips
