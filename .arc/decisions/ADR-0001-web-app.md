---
id: ADR-0001
category: component
title: Web App
status: superseded
superseded_by: ADR-0016
component_id: comp_web_app
responsibility: 'Browser UI with role-based views: HR administration, payroll processing,
  manager approvals, and the employee self-service portal (records, attendance, leave,
  payslips).'
kind: web_ui
split_reason: 'Separate client runtime: a browser UI for four user roles.'
talks_to:
- component_id: comp_hr_payroll_api
  interaction: sync
  evidence: UI calls the API
- component_id: comp_identity_provider
  interaction: sync
  evidence: 'Accepted: Okta'
rule: All user-facing screens live in the Web App and reach data only through the
  HR Payroll API.
evidence:
- type: human
  ref: designed for HR administrators, payroll teams, managers, and employees through
    a self-service portal
basis: stated
draft_key: components|web app
---

## Context

Kept separate because Separate client runtime: a browser UI for four user roles.

Grounded in the person's words ("designed for HR administrators, payroll teams, managers, and employees through a self-service portal").

## Decision

**Rule.** All user-facing screens live in the Web App and reach data only through the HR Payroll API.

Browser UI with role-based views: HR administration, payroll processing, manager approvals, and the employee self-service portal (records, attendance, leave, payslips).

## Talks to

- **HR Payroll API** (sync) — UI calls the API
- **Identity Provider** (sync) — Accepted: Okta

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

The reason it is kept separate no longer holds (Separate client runtime: a browser UI for four user roles).

## Evidence

Basis: stated.
- human: designed for HR administrators, payroll teams, managers, and employees through a self-service portal
