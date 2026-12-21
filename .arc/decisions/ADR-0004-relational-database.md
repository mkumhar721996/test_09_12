---
id: ADR-0004
category: component
title: Relational Database
status: superseded
superseded_by: ADR-0019
component_id: comp_relational_database
responsibility: System of record for employees, attendance, leave, payroll runs, deductions
  and payslips; runs on PostgreSQL (proposed, Amazon RDS on AWS).
kind: infrastructure
split_reason: Backing store the project uses for transactional payroll data.
rule: Only the HR Payroll API and Payroll Worker access the Relational Database.
evidence:
- type: driver
  ref: payroll and HR data is relational; AWS chosen by the human
basis: assumed
draft_key: components|relational database
---

## Context

Kept separate because Backing store the project uses for transactional payroll data.

Grounded in the driver: payroll and HR data is relational; AWS chosen by the human.

## Decision

**Rule.** Only the HR Payroll API and Payroll Worker access the Relational Database.

System of record for employees, attendance, leave, payroll runs, deductions and payslips; runs on PostgreSQL (proposed, Amazon RDS on AWS).

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

A person confirms or replaces this assumption.

## Evidence

Basis: assumed.
- driver: payroll and HR data is relational; AWS chosen by the human
