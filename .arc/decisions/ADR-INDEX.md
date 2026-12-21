# ADR Index

One line per decision — the rule, not the reasoning. Read the full ADR (`.arc/decisions/ADR-NNNN-*.md`) for context and rationale.

## Accepted — binding rules

| ADR | Category | Status | Rule |
|---|---|---|---|
| ADR-0005 | component | accepted | All user authentication is done by Okta; the app stores no passwords. |
| ADR-0006 | component | accepted | All outbound email is sent through the Email Service by the Payroll Worker. |
| ADR-0007 | component | accepted | Attendance records from biometric systems enter only through the Payroll Worker's import. |
| ADR-0008 | nfr | accepted | Meet 99.5 % availability of user journeys for up to 10 organizations and 5,000 employees in the MVP. |
| ADR-0010 | integration_surface | accepted | Users authenticate through Okta using OIDC authorization code with PKCE; the API validates Okta-issued JWTs. |
| ADR-0011 | integration_surface | accepted | Leave approvals, payroll completion and payslip delivery notifications are sent by email. |
| ADR-0012 | integration_surface | accepted | The Payroll Worker pulls attendance records from the biometric vendor's API; the systems never call the project. |
| ADR-0013 | integration_surface | accepted | The Payroll Worker exports a bank payment file for salary disbursement; the system sends no payments itself. |
| ADR-0015 | cross_cutting | accepted | Every tenant-owned table has a tenant id and row-level security; API requests and worker jobs set the tenant before any query. |
| ADR-0016 | component | accepted | All user-facing screens live in the Web App and reach data only through the HR Payroll API. |
| ADR-0017 | component | accepted | All reads and writes of HR and payroll data go through the HR Payroll API, which enforces role-based access. |
| ADR-0018 | component | accepted | Batch payroll runs and payslip generation execute in the Payroll Worker, never inside an API request. |
| ADR-0020 | cross_cutting | accepted | soft delete |
| ADR-0021 | cross_cutting | accepted | yes |

## Proposed — not binding (assumptions awaiting a person's confirmation)

| ADR | Category | Status | Rule |
|---|---|---|---|
| ADR-0009 | deployment_target | proposed | All components run as containers on AWS in an Indian region for the MVP. |
| ADR-0014 | cross_cutting | proposed | The MVP implements India's statutory deduction rules only, keeps employee data in an Indian AWS region, and has no accounting integration. |
| ADR-0019 | component | proposed | Only the HR Payroll API and Payroll Worker access the Relational Database. |

## Superseded and retired — not binding

| ADR | Category | Status | Title |
|---|---|---|---|
| ADR-0001 | component | superseded by ADR-0016 | Web App |
| ADR-0002 | component | superseded by ADR-0017 | HR Payroll API |
| ADR-0003 | component | superseded by ADR-0018 | Payroll Worker |
| ADR-0004 | component | superseded by ADR-0019 | Relational Database |
