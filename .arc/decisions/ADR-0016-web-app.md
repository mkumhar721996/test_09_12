---
id: ADR-0016
category: component
title: Web App
status: accepted
superseded_by: null
component_id: comp_web_app
responsibility: 'Browser UI with role-based views: HR administration, payroll processing,
  manager approvals, and the employee self-service portal (records, attendance, leave,
  payslips). Today the built screens are defect view, edit and attachments.'
kind: web_ui
serves:
- TEST-09-12-EPIC-003
- TEST-09-12-EPIC-004
- TEST-09-12-EPIC-005
- TEST-09-12-EPIC-006
- TEST-09-12-EPIC-007
- TEST-09-12-EPIC-012
- TEST-09-12-EPIC-033
- TEST-09-12-EPIC-034
- TEST-09-12-STORY-017
- TEST-09-12-STORY-018
- TEST-09-12-STORY-019
- TEST-09-12-STORY-020
split_reason: 'Already built: the React and Vite browser UI in apps/web.'
talks_to:
- component_id: comp_hr_payroll_api
  interaction: sync
  evidence: apps/web/src/defects/defect-api.ts
- component_id: comp_identity_provider
  interaction: sync
  evidence: 'Accepted: Okta'
rule: All user-facing screens live in the Web App and reach data only through the
  HR Payroll API.
evidence:
- type: scan
  ref: apps/web/src/defects/defect-api.ts
  lines: 10-11
basis: derived
supersedes:
- ADR-0001
draft_key: components|web app
---

## Context

Kept separate because Already built: the React and Vite browser UI in apps/web.

Grounded in the codebase scan (apps/web/src/defects/defect-api.ts).

Serves: TEST-09-12-EPIC-003, TEST-09-12-EPIC-004, TEST-09-12-EPIC-005, TEST-09-12-EPIC-006, TEST-09-12-EPIC-007, TEST-09-12-EPIC-012, TEST-09-12-EPIC-033, TEST-09-12-EPIC-034, TEST-09-12-STORY-017, TEST-09-12-STORY-018, TEST-09-12-STORY-019, TEST-09-12-STORY-020.

## Decision

**Rule.** All user-facing screens live in the Web App and reach data only through the HR Payroll API.

Browser UI with role-based views: HR administration, payroll processing, manager approvals, and the employee self-service portal (records, attendance, leave, payslips). Today the built screens are defect view, edit and attachments.

## Talks to

- **HR Payroll API** (sync) — apps/web/src/defects/defect-api.ts
- **Identity Provider** (sync) — Accepted: Okta

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

The reason it is kept separate no longer holds (Already built: the React and Vite browser UI in apps/web).

## Evidence

Basis: derived.
- Code: [`apps/web/src/defects/defect-api.ts` lines 10-11](../../apps/web/src/defects/defect-api.ts#L10-L11)
