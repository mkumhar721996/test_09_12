---
id: ADR-0005
category: component
title: Identity Provider
status: accepted
superseded_by: null
component_id: comp_identity_provider
responsibility: Okta signs in all users (HR admins, payroll, managers, employees)
  and issues tokens carrying their roles.
kind: managed_service
serves:
- TEST-09-12-EPIC-003
- TEST-09-12-EPIC-017
- TEST-09-12-EPIC-038
split_reason: A provider hosts Okta; the project neither builds nor runs it.
rule: All user authentication is done by Okta; the app stores no passwords.
evidence:
- type: human
  ref: 'Accepted: Okta'
basis: stated
draft_key: components|identity provider
---

## Context

Kept separate because A provider hosts Okta; the project neither builds nor runs it.

Grounded in the person's words ("Accepted: Okta").

Serves: TEST-09-12-EPIC-003, TEST-09-12-EPIC-017, TEST-09-12-EPIC-038.

## Decision

**Rule.** All user authentication is done by Okta; the app stores no passwords.

Okta signs in all users (HR admins, payroll, managers, employees) and issues tokens carrying their roles.

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

The reason it is kept separate no longer holds (A provider hosts Okta; the project neither builds nor runs it).

## Evidence

Basis: stated.
- Stated in the architecture conversation on 2026-12-21: "Accepted: Okta"
