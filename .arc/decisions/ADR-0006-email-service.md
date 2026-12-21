---
id: ADR-0006
category: component
title: Email Service
status: accepted
superseded_by: null
component_id: comp_email_service
responsibility: 'Sends email notifications: leave approvals, payroll completion and
  payslip delivery. Product not yet chosen.'
kind: managed_service
serves:
- TEST-09-12-EPIC-005
- TEST-09-12-EPIC-006
- TEST-09-12-EPIC-007
split_reason: A provider hosts email delivery; the project neither builds nor runs
  it.
rule: All outbound email is sent through the Email Service by the Payroll Worker.
evidence:
- type: human
  ref: Email notifications (leave approvals, payroll completion, payslip delivery)
basis: stated
draft_key: components|email service
---

## Context

Kept separate because A provider hosts email delivery; the project neither builds nor runs it.

Grounded in the person's words ("Email notifications (leave approvals, payroll completion, payslip delivery)").

Serves: TEST-09-12-EPIC-005, TEST-09-12-EPIC-006, TEST-09-12-EPIC-007.

## Decision

**Rule.** All outbound email is sent through the Email Service by the Payroll Worker.

Sends email notifications: leave approvals, payroll completion and payslip delivery. Product not yet chosen.

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

The reason it is kept separate no longer holds (A provider hosts email delivery; the project neither builds nor runs it).

## Evidence

Basis: stated.
- Stated in the architecture conversation on 2026-12-21: "Email notifications (leave approvals, payroll completion, payslip delivery)"
