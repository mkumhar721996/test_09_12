---
id: ADR-0020
category: cross_cutting
title: Delete an organization together with its users and data
status: accepted
superseded_by: null
component_id: null
rule: 'yes'
decision: 'yes'
evidence:
- type: note
  ref: TEST-09-12-STORY-050
- type: note
  ref: ADR-0015
- type: note
  ref: ADR-0005
- type: note
  ref: apps/api/migrations/0001_defect_attachments.sql
- type: note
  ref: usr_664163e8e635 answered yes
contested: true
consequences:
- Deleting an organization removes its users and all rows with its tenant_id
- Every new tenant-owned table must be covered by the delete, with a test
- Okta accounts of removed users must be handled by the delete flow
decided_by_work_item: TEST-09-12-CHORE-072
decided_by_run: run_7ce888425aba
---

## The decision to make

Are the organization's users and data removed together with it on delete?

## Why it is needed

STORY-050: 'whether the organization's users and data are removed with it (Q2) are open'

## Context

STORY-050 (Delete organization, WFC Admin) left open whether the organization's users and data are removed with it. ADR-0015 puts every tenant-owned row in shared tables keyed by tenant_id with row-level security, so an organization's data is identifiable by tenant_id. Today only defect_attachments carries tenant_id (apps/api/migrations/0001_defect_attachments.sql); no organization table or delete code exists yet. Users sign in through Okta (ADR-0005), so removing users also touches Okta accounts. The person has already answered yes: users and data are removed with the organization.

## Options

### Hard delete of all tenant rows in one transaction (recommended)

Cost: A tenant-purge routine plus a test that fails when a table with tenant_id is missed; backups still hold the data until they expire.

Pros:
- Matches the answer: nothing of the organization remains
- Simple with ADR-0015: delete every row where tenant_id = the organization
- No orphaned data or inactive tenants to manage

Cons:
- Irreversible after a mistaken confirm; the WFC Admin confirmation is the only safeguard
- Payroll/payslip records may have statutory retention duties (unverified, needs the person's confirmation)
- Every new tenant table must be included in the delete; large tenants may make one transaction slow

### Soft delete, then purge users and data after a grace period

Cost: Organization status column, access checks in the API, a scheduled purge job; more moving parts than an immediate delete.

Pros:
- Same end state (everything removed) but recoverable during the grace window
- Lets the purge run as a Payroll Worker job off the request path (ADR-0018)

Cons:
- Data lingers for the grace period, so it is not removed immediately
- Needs a status on the organization, access blocking while pending, and a purge job
- Restore and retention rules to define

### Deactivate the organization and keep its users and data

Cost: Status flag only; ongoing storage and privacy exposure.

Pros:
- Fully reversible; keeps records for audit or legal retention

Cons:
- Contradicts the person's answer (yes, remove together)
- Data and Okta accounts remain indefinitely

## Decision

yes

## Outcome

Adopted

## Rationale

STORY-050: 'whether the organization's users and data are removed with it (Q2) are open'

## Consequences

- Deleting an organization removes its users and all rows with its tenant_id
- Every new tenant-owned table must be covered by the delete, with a test
- Okta accounts of removed users must be handled by the delete flow

## Evidence

- TEST-09-12-STORY-050
- ADR-0015
- ADR-0005
- apps/api/migrations/0001_defect_attachments.sql
- usr_664163e8e635 answered yes
