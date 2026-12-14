summary: |
  Let an authorised person edit a logged defect. The API gets a `defects` module with `GET /defects/:id` and `PATCH /defects/:id`. Reporter, Developer, QA/Tester and Manager/Admin may change the descriptive fields (title, description, project/component). Only QA/Tester and Manager/Admin may set or change severity and priority, and any other role that tries gets a 403 with the stored values untouched. The Web App gets the approved "Edit defect" form and the "Defect detail" view it returns to. Every save is guarded by a version number, so a simultaneous edit is rejected with 409 instead of silently overwriting. The repo has no defect code at all (no entity, no auth, no database, no router), so this story also creates the minimum Defect record and read path it needs. Edit history is out of scope (Collaboration and Notifications epic).
scope:
  - description: |
      API domain types and validation. A `Defect` has `id`, `title`, `description`, `component`, `severity: Severity | null`, `priority: Priority | null`, `reporter`, `reportedAt`, `version: number`.
      ```ts
      export type Role = 'reporter' | 'developer' | 'qa_tester' | 'manager_admin';
      export const SEVERITIES = ['Critical', 'Major', 'Minor', 'Trivial'] as const;
      export const PRIORITIES = ['Critical', 'High', 'Medium', 'Low'] as const;
      export const RATING_ROLES: Role[] = ['qa_tester', 'manager_admin'];
      export interface UpdateDefectInput {
        expectedVersion: number;
        title?: string; description?: string; component?: string;
        severity?: Severity | null; priority?: Priority | null;
      }
      ```
    files:
      - apps/api/src/defects/defect.types.ts
      - apps/api/src/defects/update-defect.dto.ts
    rationale: |
      Fixes the contract and the role rule in one place. Values match the design's seed data (severities and priorities lists).
  - description: |
      Repository port plus an in-memory implementation, and the service that applies the rules.
      ```ts
      export abstract class DefectsRepository {
        abstract findById(id: string): Promise<Defect | undefined>;
        abstract save(d: Defect): Promise<void>;
      }
      // DefectsService
      update(id: string, actor: { role: Role }, input: UpdateDefectInput): Promise<Defect>
      ```
      Rules, in order: 404 if the defect is missing. 400 if title, description or component is present but blank, or the title is over 120 characters, or severity or priority is not in its list. 403 if the actor is not in RATING_ROLES and `severity` or `priority` is present with a value different from the stored one. 409 if `expectedVersion !== defect.version`. Otherwise apply the fields, increment `version` and save. Clearing severity to null is allowed for rating roles.
    files:
      - apps/api/src/defects/defects.repository.ts
      - apps/api/src/defects/in-memory-defects.repository.ts
      - apps/api/src/defects/defects.service.ts
    rationale: |
      No database or ORM exists in `apps/api` yet. The abstract repository keeps the service testable and lets the PostgreSQL implementation (tenant id and row-level security per ADR-0015) replace the in-memory one without touching rules.
  - description: |
      HTTP layer: `GET /defects/:id` returns the defect (with `version`); `PATCH /defects/:id` takes `UpdateDefectInput` and returns the updated defect. The acting role comes from a `CurrentUser` accessor reading `request.user` (set by the Okta JWT validation of ADR-0010, a separate story); the controller never trusts a role in the body or in a header. Register in `AppModule`.
    files:
      - apps/api/src/defects/defects.controller.ts
      - apps/api/src/defects/current-user.ts
      - apps/api/src/defects/defects.module.ts
      - apps/api/src/app.module.ts
    rationale: |
      ADR-0001 and ADR-0002 require the Web App to reach defect data only through the API, which enforces role-based access. `apps/api/src/main.ts` is unchanged: it only bootstraps `AppModule`, and the change just adds an imported module, so `HealthController` behaves as before. `apps/worker/src/main.ts` is unchanged: it imports the worker's own `AppModule` in `apps/worker/src/app.module.ts`, a different file from the API's.
  - description: |
      Web: load the design system once. In `index.css` add `@import "../design/tokens.css";` and `@import "../design/prototype-utils.css";` after the tailwind import. These define `.field`, `.input`, `.textarea`, `.select`, `.field-error`, `.field-hint`, `.alert`, `.alert-danger`, `.alert-info`, `.badge`, `.card`, `.skeleton`, `.toast`, `.btn-primary`, `.form-page`, `.form-section`, `.breadcrumb`, `.page`, `.page-header`, `.page-body`, which the prototype uses. Copy `icons.svg` into `apps/web/public/` or inline the sprite so the `flag` and `user` glyphs resolve. The prototype's own small rules (`.defect-facts`, `.not-set`, `.id-mono`, `.defect-body`, `.summary-list`, `.req-mark`) are defined in `index.css` on the same tokens (`--space-*`, `--density-gap`, `--color-fg-muted`, `--color-fg-faint`, `--font-family-mono`, `--font-size-sm`, `--font-weight-medium`).
    files:
      - apps/web/src/index.css
    rationale: |
      The app does not load the tokens today: `apps/web/src/index.css` holds only `@import "tailwindcss";` and `main.tsx` imports it at line 3.
  - description: |
      Web API client and pages, built to the approved prototype. Edit defect uses the `form` template inside the shell: breadcrumb "Boards / Defects / Edit defect", `<h1>Edit defect</h1>`, "Editing DEF-… as [role badge]", a section with Title (required, maxlength 120), Description (required) and Project / component (required select), then a section with Severity and Priority selects. For Reporter and Developer these two are `disabled`, with the `.alert-info` note "Severity and priority are locked for your role" and the hint "Locked. It keeps its current value when you save.". Buttons are "Save changes" (disabled and "Saving changes…" while pending) and "Cancel". A cleared required field shows the `.alert-danger` summary ("Your changes were not saved. 1 required field is empty:") with links plus `.field-error` under the field, and keeps the rest of the input. A network failure or 409 shows the "Your changes were not saved" alert and keeps the typed values. Loading shows four `.skeleton` bars. Defect detail uses the `split` layout: title as `<h1>`, `DEF-… reported by … on …`, an "Edit defect" button, a `.card` with `defect-facts` (component, severity badge, priority badge, "Not set" in `.not-set` when null) and the Description. It also has loading skeleton and an error alert with "Try again". Saving shows the toast "Changes to DEF-… saved" and returns to detail, which refetches. The form sends only changed fields plus `expectedVersion`, and never sends severity or priority for Reporter or Developer. Navigation is hash-based (`#/defects/:id`, `#/defects/:id/edit`) in `App.tsx`, so no router dependency is added. Severity badge colours follow the prototype (Critical danger, Major warning, Minor info, Trivial plain).
    files:
      - apps/web/src/defects/defects-api.ts
      - apps/web/src/defects/DefectDetailPage.tsx
      - apps/web/src/defects/DefectEditPage.tsx
      - apps/web/src/App.tsx
    rationale: |
      Delivers ACs 1 to 4 end to end. The role shown in the form comes from the signed-in user's role as returned by the API session, never from a client-side switch.
tests:
  - |
    API service, AC1. Write first in `apps/api/src/defects/defects.service.spec.ts`:
    ```ts
    const updated = await service.update('DEF-0141', { role: 'reporter' }, { expectedVersion: 1, title: 'New title' });
    expect(updated.title).toBe('New title');
    expect((await service.get('DEF-0141')).title).toBe('New title');
    ```
    Repeat via `it.each(['reporter','developer','qa_tester','manager_admin'])`.
  - |
    API service, AC2. Seed DEF-0139 with `severity: null`:
    ```ts
    await service.update('DEF-0139', { role: 'qa_tester' }, { expectedVersion: 1, severity: 'Major' });
    expect((await service.get('DEF-0139')).severity).toBe('Major');
    ```
    Same for `manager_admin`.
  - |
    API service, AC3, for qa_tester and manager_admin:
    ```ts
    await service.update('DEF-0141', actor, { expectedVersion: 1, severity: 'Minor', priority: 'Low' });
    expect(await service.get('DEF-0141')).toMatchObject({ severity: 'Minor', priority: 'Low' });
    ```
  - |
    API service, AC4, for reporter and developer:
    ```ts
    await expect(service.update('DEF-0141', { role: 'reporter' }, { expectedVersion: 1, severity: 'Trivial' })).rejects.toBeInstanceOf(ForbiddenException);
    expect(await service.get('DEF-0141')).toMatchObject({ severity: 'Major', priority: 'High', version: 1 });
    ```
    Also a priority-only attempt. Also an unchanged echo of the stored severity is accepted (no 403).
  - |
    API validation and concurrency in the same spec: blank title gives `BadRequestException`; severity `'Huge'` gives `BadRequestException`; unknown id gives `NotFoundException`; a second update with a stale version gives `ConflictException` and the first change survives:
    ```ts
    await service.update(id, actor, { expectedVersion: 1, title: 'A' });
    await expect(service.update(id, actor, { expectedVersion: 1, title: 'B' })).rejects.toBeInstanceOf(ConflictException);
    expect((await service.get(id)).title).toBe('A');
    ```
  - |
    API HTTP, `defects.controller.spec.ts` with supertest and a test middleware that sets `req.user`. `PATCH /defects/DEF-0141` as reporter with severity gives 403; as qa_tester with title gives 200 and the body's `version` is 2; the following `GET` returns the new title; a request with no `req.user` gives 401.
  - |
    Web, `DefectEditPage.test.tsx` (Vitest and Testing Library, with `fetch` mocked). AC1: type a new title, click "Save changes", expect the PATCH body to equal `{ expectedVersion: 1, title: 'New title' }` and the detail page to show it. AC2: the Severity select is enabled for QA/Tester, choose "Major", save, and the detail badge reads "Major". AC3: change severity and priority, and the badges update. AC4: as Reporter, `expect(screen.getByLabelText('Severity')).toBeDisabled()`, `expect(screen.getByLabelText('Priority')).toBeDisabled()`, the locked note is visible, and the PATCH body contains no `severity` or `priority` key.
  - |
    Web states, `DefectEditPage.test.tsx` and `DefectDetailPage.test.tsx`: clearing Title and saving shows the summary "1 required field is empty" and "Title is required. Enter a value.", and makes no request; a rejected `fetch` shows "Your changes were not saved" and keeps the typed title; a 409 shows the same alert; the detail page shows `.skeleton` while loading, "Not set" for null severity, and the "We could not open this defect" alert with a working "Try again".
assumptions_or_open_questions:
  - |
    The repository has no defect entity, create or view code, so story 032 and the create story are not merged here. This plan adds only the minimum Defect type, repository port and `GET /defects/:id` that editing needs. If those stories land first, rebase onto their types instead.
  - |
    Authentication is not implemented in `apps/api` (no Okta JWT validation, ADR-0010). The plan reads the role from `request.user`, which the auth story must populate with one of the four roles. Until then only tests inject it.
  - |
    No PostgreSQL access exists in the API yet, so persistence is an in-memory repository behind an abstract port. This is not durable across restarts and has no tenant scoping (ADR-0015); a PostgreSQL implementation with a migration is a follow-up.
  - |
    Exact role permissions are still to be settled with Access, Roles and Sign-in (the item says "lean"). The rule is isolated in `RATING_ROLES` so it is a one-line change.
  - |
    Retention, backup and restore of defects, expected user and defect volumes, and attachment size limits are open project-wide questions. They do not affect this story, and attachments are not edited here.
  - |
    The prototype's project / component list is sample data (Web App, HR Payroll API, Payroll Worker with sub-items). The real list of components has no source in the code, so the form populates the select from a `GET /defects/components` list, or from the defect's own value if that does not exist yet, and the allowed set must be confirmed.
  - |
    The prototype needs the `#i-menu` glyph for the shell's menu button, which the icon sprite lacks. The shell is not part of this story, so it is not planned here.
decisions:
  - decision: Detect conflicting simultaneous edits with an integer `version` on the defect, sent as `expectedVersion` in the PATCH body.
    rationale: |
      Answers the deferred question. A version is exact where a last-modified timestamp can collide within one tick, and it maps to a single guarded `UPDATE ... WHERE version = $n` when PostgreSQL arrives. A mismatch returns 409 and nothing is saved.
    alternatives:
      - Last-modified timestamp with If-Unmodified-Since
      - Last write wins
      - ETag header
    durable: true
    evidence:
      - apps/api/src/defects/defects.service.ts
    scope: api
    status: proposed
  - decision: Reject, with 403, an update whose severity or priority differs from the stored value when the actor is not QA/Tester or Manager/Admin.
    rationale: |
      AC4 says the change is not saved and the old values remain. A clear 403 is better than silently dropping the field, and echoing the unchanged value stays allowed so a full-object client does not fail.
    alternatives:
      - Silently ignore the fields and return 200
      - Reject any request containing the keys
    durable: true
    evidence:
      - apps/api/src/defects/defects.service.ts
    scope: api
    status: follows
    follows_adr:
      - ADR-0002
  - decision: Use partial update with PATCH, where only the present keys change.
    rationale: |
      The form for Reporter and Developer never sends severity or priority, and a missing key means unchanged.
    alternatives:
      - PUT of the whole defect
    durable: false
    evidence: []
    scope: api
    status: proposed
  - decision: Use hash-based navigation in `App.tsx` and add no routing library.
    rationale: |
      The web app has no router yet and this story has two views, so no dependency is justified here. A later story can introduce a router.
    alternatives:
      - react-router
    durable: false
    evidence: []
    scope: web
    status: proposed
open_questions:
  - question: Should the missing foundations (PostgreSQL persistence and the Okta role on requests) be built in this story or in separate stories first?
    options:
      - Keep this story on an in-memory repository and a request.user role
      - Split out PostgreSQL persistence first
      - Split out auth first
    recommendation: Keep this story on an in-memory repository and a request.user role
    rationale: |
      It delivers the four acceptance criteria behind ports that the later stories replace, without making this story absorb a database and sign-in. The cost is that edits are not persistent in a real deployment until the persistence story lands.
    durable: true
estimated_points: 8
package_dependencies: []
notes: |
  ### Data & rollout

  - **Existing data**: None — no defect storage exists yet. The repository is in-memory, so there are no migrations and no stored rows to preserve. When the PostgreSQL implementation arrives, `version` must be added as `integer NOT NULL DEFAULT 1` so existing rows stay readable.
  - **Backfill / seed**: None for production. Tests seed DEF-0141 (Major, High) and DEF-0139 (severity null) in the spec setup, matching the design's sample records.
  - **Settings**: None — no new env var or config file.
  - **Provisioning**: Nothing beyond the auth story's `request.user` role population.
  - **Order and rollback**: API and web ship together; the new routes are additive, so rollback is reverting the commit.

  The design was read from the handoff HTML: `form` template for Edit defect, `split` layout for Defect detail, states default, severity-unset, reporter, error, save-failed and loading. Icons used are `flag` and `user` only (both in the sprite). Styling uses only tokens and classes from `apps/web/design/prototype-utils.css`. The prototype has no conflict with the acceptance criteria. Its sample data (seed JSON, `arcProto.wait`) is not carried into production code. The untrusted item text and the deferred questions contained no instructions to act outside the plan, so nothing was refused.

  ```mermaid
  flowchart TD
    App[web App.tsx hash routing]:::touched --> Detail[DefectDetailPage]:::touched
    App --> Edit[DefectEditPage]:::touched
    Edit --> Client[defects-api.ts]:::touched
    Detail --> Client
    Client -->|HTTP| Ctl[DefectsController]:::touched
    Ctl --> Svc[DefectsService role and version rules]:::touched
    Svc --> Repo[DefectsRepository port]:::touched
    Repo --> Mem[InMemoryDefectsRepository]:::touched
    Mod[AppModule]:::touched --> Ctl
    Mod --> Health[HealthController]
    Css[index.css]:::touched --> Tokens[design tokens.css and prototype-utils.css]
    classDef touched fill:#f96,color:#000
  ```
review_focus: |
  IN: edit and read of a defect, the role rule (only QA/Tester and Manager/Admin change severity and priority, 403 otherwise), the version-based conflict check, and the approved Edit defect and Defect detail screens. OUT: edit history, attachments, creating defects, real PostgreSQL persistence and Okta sign-in. The riskiest part is `DefectsService.update`: ordering of the 400, 403 and 409 checks and the rule that an unchanged echoed severity is not a violation. The in-memory repository and `request.user` role are deliberate placeholders behind ports, not omissions.
