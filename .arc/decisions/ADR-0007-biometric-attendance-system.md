---
id: ADR-0007
category: component
title: Biometric Attendance System
status: accepted
superseded_by: null
component_id: comp_biometric_attendance_system
responsibility: Customer-owned biometric attendance devices or systems that are the
  source of attendance records imported into the system.
kind: managed_service
serves:
- TEST-09-12-EPIC-005
split_reason: Third-party systems the project only imports from; it neither builds
  nor runs them.
rule: Attendance records from biometric systems enter only through the Payroll Worker's
  import.
evidence:
- type: human
  ref: Biometric attendance systems for attendance import
basis: stated
draft_key: components|biometric attendance system
---

## Context

Kept separate because Third-party systems the project only imports from; it neither builds nor runs them.

Grounded in the person's words ("Biometric attendance systems for attendance import").

Serves: TEST-09-12-EPIC-005.

## Decision

**Rule.** Attendance records from biometric systems enter only through the Payroll Worker's import.

Customer-owned biometric attendance devices or systems that are the source of attendance records imported into the system.

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

The reason it is kept separate no longer holds (Third-party systems the project only imports from; it neither builds nor runs them).

## Evidence

Basis: stated.
- Stated in the architecture conversation on 2026-12-21: "Biometric attendance systems for attendance import"
