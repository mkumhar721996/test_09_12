---
id: ADR-0020
category: cross_cutting
title: Soft-delete organizations (tenants) instead of purging them
status: accepted
superseded_by: null
component_id: null
rule: soft delete
decision: soft delete
evidence:
- type: note
  ref: 'TEST-09-12-STORY-050: ''Whether deletion is permanent (Q15)... open'''
- type: note
  ref: 'ADR-0015: shared tables with a tenant id and row-level security'
- type: note
  ref: 'The person''s answer (usr_664163e8e635): soft delete'
- type: note
  ref: 'Code check: grep for organization over apps/ finds no organization module'
contested: true
alternatives:
- option: "Hard delete the organization \u2014 irreversible, and it would destroy\
    \ payroll and payslip records and need a cascading purge across all tenant-owned\
    \ tables."
consequences:
- Organizations get a deleted marker; the API and Payroll Worker must reject a deleted
  tenant when setting the tenant under ADR-0015.
- Deleted organizations' data is retained, so any purge or retention period needs
  its own later decision.
- STORY-050 must hide a deleted organization from lists and block its users from signing
  in.
- Tests must cover a deleted tenant being denied access.
decided_by_work_item: TEST-09-12-CHORE-071
decided_by_run: run_8f1ff6715bcf
---

## The decision to make

Is deleting an organization permanent (hard delete) rather than a soft delete?

## Why it is needed

STORY-050: 'Whether deletion is permanent (Q15)... open'

## Context

STORY-050 lets a WFC Admin delete an organization after confirmation, and left open whether deletion is permanent (Q15). Under ADR-0015 an organization is the tenant: a shared database holds every tenant's rows, each carrying a tenant id and protected by row-level security. A hard delete would have to purge rows across every tenant-owned table, including payroll runs, payslips and attendance. The code has no organization module yet (no match in apps/), so no deletion behaviour exists to preserve. The person has answered: soft delete.

## Options

### Soft delete the organization (recommended)

Cost: A deleted_at or status column on the organization, a check where the tenant is set (ADR-0015), and a later purge policy.

Pros:
- Reversible if an admin deletes by mistake
- Payroll, payslip and statutory records are retained for audit
- No cascading purge across tenant-owned tables
- Deletion is one status change on the organization

Cons:
- Every tenant lookup, sign-in check and API request must refuse deleted organizations
- Data stays in the shared database, so privacy erasure needs a separate purge process
- Needs a retention rule and possibly a restore path
- Cross-tenant tests must cover deleted tenants

### Hard delete the organization

Cost: A cascading purge that must be kept in step with every new tenant table, plus backup and restore handling.

Pros:
- Data is truly gone, which simplifies privacy erasure
- No lingering rows or deleted-tenant checks

Cons:
- Irreversible after one confirmation
- Destroys payroll and payslip records that may have to be retained
- Needs a cascade across every tenant-owned table and worker data
- Background jobs may be running mid-delete

## Decision

soft delete

## Outcome

Adopted

## Rationale

Chosen by the person (usr_664163e8e635). Deletion is recoverable and keeps payroll records intact, at the cost of a deleted-tenant check wherever the tenant is set.

## Alternatives considered

- Hard delete the organization — irreversible, and it would destroy payroll and payslip records and need a cascading purge across all tenant-owned tables.

## Consequences

- Organizations get a deleted marker; the API and Payroll Worker must reject a deleted tenant when setting the tenant under ADR-0015.
- Deleted organizations' data is retained, so any purge or retention period needs its own later decision.
- STORY-050 must hide a deleted organization from lists and block its users from signing in.
- Tests must cover a deleted tenant being denied access.

## Evidence

- TEST-09-12-STORY-050: 'Whether deletion is permanent (Q15)... open'
- ADR-0015: shared tables with a tenant id and row-level security
- The person's answer (usr_664163e8e635): soft delete
- Code check: grep for organization over apps/ finds no organization module
