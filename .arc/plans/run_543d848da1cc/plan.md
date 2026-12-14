summary: |
  Add, list and remove file attachments on a logged defect. The API gets an `attachments` module (NestJS) with three endpoints under a defect: upload (multi-file, each file judged on its own for type, 10 MB per-file and 50 MB per-defect limits, in upload order), list, and remove. Adding and removing are limited to the Reporter, Developer, QA/Tester and Manager/Admin roles; any other role gets 403 and nothing changes. Attachments are stored in PostgreSQL (metadata plus file bytes, tenant-scoped with row-level security per ADR-0015). The Web App gets the approved "Defect detail" Attachments card: file list, 50 MB usage meter, Add files, per-file rejection messages, remove confirmation, and the loading / empty / load-failed / uploading / read-only states.
scope:
  - description: |
      Shared attachment rules (pure functions, no I/O) used by the service and mirrored by the UI copy.
      ```ts
      export const MB = 1_048_576;
      export const MAX_FILE_BYTES = 10 * MB;
      export const MAX_DEFECT_BYTES = 50 * MB;
      export const ALLOWED_EXTENSIONS = ['png','jpg','jpeg','gif','webp','log','txt','pdf'] as const;
      export type RejectReason = 'type' | 'size' | 'quota';
      export function evaluateUpload(
        files: { name: string; size: number }[],
        usedBytes: number,
      ): { accepted: number[]; rejected: { index: number; reason: RejectReason; message: string }[] };
      ```
      Each file is checked in order: extension (case-insensitive) first, then size greater than 10 MB, then running total greater than 50 MB. A refused file never blocks the others and does not add to the running total. Exactly 10 MB and exactly 50 MB total are accepted.
    files:
      - apps/api/src/attachments/attachment-rules.ts
      - apps/api/src/attachments/attachment-rules.spec.ts
    rationale: Isolates the boundary logic behind ACs 4-10 so it is tested exhaustively without HTTP or a database.
  - description: |
      Persistence. New migration creating `defect_attachments (id uuid pk, tenant_id uuid not null, defect_id uuid not null, file_name text not null, content_type text not null, size_bytes bigint not null check (size_bytes > 0), content bytea not null, uploaded_by text not null, created_at timestamptz not null default now())`, index on (tenant_id, defect_id), row-level security policy on `tenant_id` (ADR-0015). `AttachmentsRepository` interface with `list(defectId)`, `totalBytes(defectId)`, `insertMany(...)`, `remove(defectId, attachmentId)`; a Postgres implementation using `pg` that sets the tenant before each query, and an in-memory implementation for unit tests.
    files:
      - apps/api/migrations/0001_defect_attachments.sql
      - apps/api/src/attachments/attachments.repository.ts
      - apps/api/src/attachments/postgres-attachments.repository.ts
      - apps/api/src/attachments/in-memory-attachments.repository.ts
      - apps/api/package.json
    rationale: Stack confirms PostgreSQL; keeping bytes in the table avoids provisioning a bucket, and the 50 MB per-defect cap bounds row growth. Total-and-insert must run in one transaction (lock on the defect's attachment rows) so two concurrent uploads cannot both pass the 50 MB check.
  - description: |
      API module `AttachmentsModule` registered in `AppModule`.
      - `POST /defects/:defectId/attachments` (multipart, field `files`, `FileInterceptor`-style `FilesInterceptor('files', 20, { limits: { fileSize: MAX_DEFECT_BYTES } })` so over-10 MB files reach the service and are reported per file). Responds 201 `{ attached: AttachmentDto[], rejected: { fileName, sizeBytes, reason, message }[] }`; when every file is refused it is still 200/201 with an empty `attached` (the Web App renders the messages), and a file over the multer hard cap returns 413 with the per-file message.
      - `GET /defects/:defectId/attachments` responds `{ items: AttachmentDto[], usedBytes, limitBytes }` where `AttachmentDto = { id, fileName, sizeBytes, uploadedBy, createdAt }` (no bytes).
      - `DELETE /defects/:defectId/attachments/:attachmentId` responds 204.
      - `RolesGuard` + `@AllowedRoles('Reporter','Developer','QA/Tester','Manager/Admin')` on POST and DELETE; GET is open to any authenticated role. A role outside the list gets 403 and the repository is never called. Roles are read from the validated Okta JWT claims placed on the request (ADR-0010, ADR-0002).
      - Messages: type "The file type is not allowed. Attach an image, log, text file or PDF."; size "It exceeds the 10 MB per-file limit."; quota "It exceeds the 50 MB per-defect limit. This defect has X MB left."
      - Unknown defect or tenant mismatch returns 404.
    files:
      - apps/api/src/attachments/attachments.module.ts
      - apps/api/src/attachments/attachments.controller.ts
      - apps/api/src/attachments/attachments.service.ts
      - apps/api/src/attachments/attachments.service.spec.ts
      - apps/api/src/attachments/attachments.controller.spec.ts
      - apps/api/src/auth/roles.guard.ts
      - apps/api/src/auth/allowed-roles.decorator.ts
      - apps/api/src/app.module.ts
      - apps/api/test/attachments.e2e-spec.ts
    rationale: |
      Delivers AC 1-12 server-side; ADR-0001/0002 require all data access through the API with role checks enforced there, not only hidden in the UI.
      Unchanged and why: `apps/api/src/main.ts` only bootstraps `AppModule` (NestFactory.create), so adding a module to its imports needs no change there. `apps/worker/src/main.ts` imports the worker's own `AppModule` from `apps/worker/src/app.module.ts`, a different file, so it is unaffected. The existing health endpoint and its tests are untouched.
  - description: |
      Load the design tokens and component stylesheet once in the app's entry stylesheet, because the app does not load them today (`apps/web/src/index.css` holds only `@import "tailwindcss";`). Add `@import "../design/tokens.css";` and `@import "../design/prototype-utils.css";` after it, and make `icons.svg` available as an inline sprite (rendered once in `main.tsx`/`index.html`) so `<use href="#i-plus"/>` resolves. The prototype's own `.att-*` rules (thumb, row, usage, feedback, skeleton, up) are not in the design folder, so port them into a new `attachments.css` on the same tokens.
    files:
      - apps/web/src/index.css
      - apps/web/src/attachments/attachments.css
      - apps/web/src/main.tsx
      - apps/web/index.html
    rationale: Every UI step styles by token only; classes `.card`, `.list-row`, `.progress`, `.alert-*`, `.empty-state`, `.skeleton`, `.modal`, `.backdrop`, `.toast`, `.btn-*` are defined in prototype-utils.css (verified), the `.att-*` ones only in the prototype's inline style.
  - description: |
      Web `AttachmentsCard` (page template `split`, defect detail from story 032; icons `plus`, `trash`, `check`, `flag`, `user`). Built from the prototype's Attachments card: `section.card` with `card-header` "Attachments (n)", the limits sentence "Images (PNG, JPG, GIF, WebP), logs, text files and PDFs. Up to 10 MB per file and 50 MB per defect.", `Add files` `.btn-primary` with the `plus` icon opening a hidden multi-file input, a `.progress` usage meter with text "X MB of 50 MB used on this defect, Y MB left" (`aria-live="polite"`), a feedback region (`.alert-success` "n files attached" listing names; `.alert-danger` "n files were not attached" listing each name, size and reason, with Dismiss), and the list of `.list-row.att-row` rows (extension thumbnail, file name, "Added by NAME on DATE", size, ghost `Remove` button with `trash` icon and `aria-label="Remove NAME"`). Remove opens the `.modal` + `.backdrop` "Remove attachment?" naming the file, with `.btn-danger` "Remove attachment" and `.btn-secondary` "Keep attachment", then a `.toast` "NAME removed".
      States: loading (three `.skeleton` rows, `aria-busy`), empty (`.empty-state` "No attachments" with Add files), load-failed (`.alert-danger` "We could not load the attachments" with Try again), uploading (`.att-up` row with `.progress`, the Add button disabled and labelled "Attaching…"), read-only (`.alert-info` "You can view these files but not change them", disabled Add files with "Not available for your role.", rows without Remove).
      ```tsx
      export function AttachmentsCard(props: { defectId: string; canEdit: boolean }): JSX.Element
      ```
      Tokens used: --color-surface, --color-border, --color-fg-muted, --color-fg-faint, --color-surface-subtle, --color-primary, --color-danger-soft, --color-danger-text, --color-success-soft, --color-success-text, --color-info-soft, --color-info-text, --radius-card, --radius-control, --space-1..3, --density-gap, --density-padding, --control-height-lg, --font-size-sm, --font-size-xl, --font-weight-medium, --border-width. A data layer `attachmentsApi.ts` calls the three endpoints (multipart upload with `FormData`); `canEdit` comes from the signed-in user's role.
    files:
      - apps/web/src/attachments/AttachmentsCard.tsx
      - apps/web/src/attachments/AttachmentsCard.test.tsx
      - apps/web/src/attachments/attachmentsApi.ts
      - apps/web/src/attachments/attachmentsApi.test.ts
      - apps/web/e2e/attachments.spec.ts
    rationale: Implements the approved Defect detail design for AC 1-12 with the real endpoints instead of the prototype's sample data; the client does no limit decisions of its own, it renders the server's `rejected` list so the rules live in one place.
tests:
  - |
    AC 5/6 boundary (attachment-rules.spec.ts, write first):
    ```ts
    expect(evaluateUpload([{ name: 'a.pdf', size: 10 * MB }], 0).accepted).toEqual([0]);
    const r = evaluateUpload([{ name: 'a.pdf', size: 10.5 * MB }], 0);
    expect(r.rejected[0]).toMatchObject({ reason: 'size', message: expect.stringContaining('10 MB per-file limit') });
    ```
  - |
    AC 7/8 per-defect limit (attachment-rules.spec.ts):
    ```ts
    expect(evaluateUpload([{ name: 'a.log', size: 5 * MB }], 45 * MB).accepted).toEqual([0]);
    const r = evaluateUpload([{ name: 'a.log', size: 5.5 * MB }], 45 * MB);
    expect(r.rejected[0]).toMatchObject({ reason: 'quota', message: expect.stringContaining('50 MB per-defect limit') });
    ```
  - |
    AC 4 type (attachment-rules.spec.ts): `expect(evaluateUpload([{ name: 'x.exe', size: 1 }], 0).rejected[0].message).toContain('file type is not allowed')`; also each of png, jpg, jpeg, gif, webp, log, txt, pdf (upper and lower case) is accepted.
  - |
    AC 9/10 mixed upload (attachment-rules.spec.ts): PNG plus .exe gives `accepted: [0]`, one `type` rejection; PNG plus 10.5 MB PDF gives `accepted: [0]`, one `size` rejection. A refused file does not count toward the running total.
  - |
    AC 1/2 service and API (attachments.service.spec.ts, attachments.e2e-spec.ts): after `POST /defects/:id/attachments` with `notes.txt`, `GET /defects/:id/attachments` returns it:
    ```ts
    expect(res.body.items.map((i) => i.fileName)).toContain('notes.txt');
    ```
    The data survives a fresh repository read (a second request), not only the POST response.
  - |
    AC 3 remove (e2e): `DELETE /defects/:id/attachments/:aid` returns 204 and `GET` no longer lists it; usedBytes drops by the file's size.
  - |
    AC 11/12 roles (attachments.controller.spec.ts, e2e): for a role such as `Viewer`, `POST` and `DELETE` return 403, and
    ```ts
    expect(repo.insertMany).not.toHaveBeenCalled();
    expect(await repo.list(defectId)).toHaveLength(1); // after the failed delete
    ```
    GET still returns 200. Each of the four allowed roles gets 201.
  - |
    Tenant isolation and concurrency (Postgres repository integration test, ADR-0015): a second tenant cannot list or delete the first tenant's attachments; two concurrent uploads of 30 MB total each against an empty defect leave at most 50 MB stored.
  - |
    Web AttachmentsCard.test.tsx (write first, mock fetch): renders skeleton rows then names; empty state shows "No attachments"; load failure shows "We could not load the attachments" and Try again refetches; upload response with a `rejected` entry renders `getByRole('alert')` containing the file name and "10 MB per-file limit"; partial upload shows both the success list and the error list; `canEdit={false}` gives `expect(screen.getByRole('button', { name: /add files/i })).toBeDisabled()` and no Remove buttons; Remove opens the dialog naming the file, Keep attachment closes it with no request, Remove attachment sends DELETE and drops the row.
  - |
    Web e2e (Playwright, attachments.spec.ts) with the API stubbed at the network layer: attach a PNG then reload and see its name (AC 1/2); remove it (AC 3); one PNG plus one over-limit file shows the PNG listed and the error (AC 9/10).
assumptions_or_open_questions:
  - |
    The repository has no defect entity, no defect detail page, no database client or migrations, no Okta/JWT auth and no role model yet (checked apps/api/src, apps/web/src and git file list: only the health endpoint and a placeholder App). This story assumes the story that logs defects (TEST-09-12-STORY-032 and its Defect table) lands first; the `defect_id` is therefore stored without a foreign key in the migration, and the FK is to be added once the defects table exists.
  - |
    Size limits (10 MB per file, 50 MB per defect) are "lean, not yet confirmed" in the item. The plan uses them as named constants in one file and treats 1 MB as 1,048,576 bytes, following the design's assumption.
  - |
    Retention, backup and restore of defects and attachments, and the expected volume of users and defects, are project-wide questions left open by the epic. Nothing here implements a retention or deletion-on-expiry rule; removal is a hard delete of the row.
  - |
    Viewing is the listed file name only (the item and design say no download link yet); there is no download or image preview endpoint in this story.
  - |
    Content is checked by file extension only; no sniffing of the real content type or virus scanning is planned because no AC asks for it.
  - |
    Who may remove a file (any permitted role, not only its uploader) follows AC 3 as written; the item does not say otherwise.
decisions:
  - decision: Store attachment bytes in a PostgreSQL bytea column of `defect_attachments`.
    rationale: PostgreSQL is the confirmed database, no object storage component exists in the stack, and the 50 MB per-defect cap keeps rows bounded; avoids provisioning a bucket.
    alternatives:
      - S3 or other object storage with metadata in Postgres
      - Local disk on the API host
    durable: true
    evidence:
      - apps/api/migrations/0001_defect_attachments.sql
    scope: api
    status: proposed
  - decision: Judge every file in an upload on its own and return per-file rejections in a 2xx body.
    rationale: AC 9 and 10 require the valid PNG to be kept while the bad file is reported; a 4xx would hide the partial success.
    alternatives:
      - Reject the whole request on the first bad file
    durable: true
    evidence:
      - apps/api/src/attachments/attachment-rules.ts
    scope: api
    status: proposed
  - decision: Enforce roles in the API with a RolesGuard and mirror them in the UI with a read-only state.
    rationale: All data access and role checks go through the API.
    alternatives:
      - UI-only hiding of the buttons
    durable: false
    evidence: []
    scope: api
    status: follows
    follows_adr:
      - ADR-0002
  - decision: Add `pg` and `@types/multer` as dependencies for the Postgres repository and multipart parsing.
    rationale: Nothing in the repo talks to PostgreSQL or parses multipart yet; multer itself ships with the NestJS Express platform package.
    alternatives:
      - An ORM such as TypeORM or Prisma, which is a wider choice than this story should make
    durable: true
    evidence:
      - apps/api/package.json
    scope: api
    status: proposed
open_questions:
  - question: Where is the Attachments card mounted, given that no defect detail page exists in the repository yet?
    options:
      - Wait for the defect detail story and mount there
      - Ship AttachmentsCard now and mount it in a minimal defect detail route in this story
    recommendation: Wait for the defect detail story and mount there
    rationale: The design reuses the header and facts card from story 032; building a second page here would duplicate it and add a router and shell that nobody has approved for this story.
    durable: false
  - question: How does the API learn the caller's role and tenant, since no Okta JWT validation exists yet?
    options:
      - Rely on the auth story to provide the validated user on the request and code against that contract
      - Build the minimal JWT guard in this story
    recommendation: Rely on the auth story to provide the validated user on the request and code against that contract
    rationale: ADR-0010 settles the mechanism, but implementing it here widens the story; the guard in this plan only reads `request.user.role` and `request.user.tenantId`.
    durable: true
estimated_points: 8
package_dependencies:
  - name: pg
    version: ^8.13.0
    ecosystem: npm
    rationale: PostgreSQL client for the attachments repository; the API has no database driver today.
    component_id: comp_hr_payroll_api
  - name: "@types/pg"
    version: ^8.11.0
    ecosystem: npm
    rationale: Types for pg under strict TypeScript.
    component_id: comp_hr_payroll_api
  - name: "@types/multer"
    version: ^1.4.12
    ecosystem: npm
    rationale: Types for `Express.Multer.File` used by the upload controller (multer runtime comes with @nestjs/platform-express).
    component_id: comp_hr_payroll_api
notes: |
  ### Data & rollout
  - **Existing data**: the migration only creates a new table; no existing rows change. `defect_id` has no foreign key until the defects table exists (see open questions).
  - **Backfill / seed**: none needed; empty table means "no attachments".
  - **Settings**: none new in code (limits are constants). The Postgres connection setting is whatever the database story provides; it is not introduced here.
  - **Provisioning**: the migration must be run, and the `app.tenant_id` setting used by the RLS policy must be set by the API per request (ADR-0015). No bucket or queue.
  - **Order and rollback**: run the migration before deploying the API; rollback is dropping `defect_attachments` (a down migration in the same file's companion), safe because nothing else references it.

  ```mermaid
  flowchart TD
    Web[AttachmentsCard.tsx]:::touched -->|multipart POST, GET, DELETE| Ctl[attachments.controller.ts]:::touched
    Ctl --> Guard[roles.guard.ts]:::touched
    Ctl --> Svc[attachments.service.ts]:::touched
    Svc --> Rules[attachment-rules.ts]:::touched
    Svc --> Repo[postgres-attachments.repository.ts]:::touched
    Repo --> DB[(PostgreSQL defect_attachments)]:::touched
    App[app.module.ts]:::touched --> Ctl
    Css[index.css]:::touched --> Web
    classDef touched fill:#f96,color:#000
  ```

  Design source read: the approved prototype's Defect detail screen (states default, empty, loading, load-failed, uploading, type-rejected, too-large, partial, limit-reached, over-quota, read-only). The design pack lists no annotated elements or component map, so components are named from the prototype's own classes. The prototype's `.att-*` styles are inline only and are ported to `attachments.css`. The prototype's rows show an uploader and date, so the API returns `uploadedBy` and `createdAt`. Images are shown as extension thumbnails, matching the prototype; the UI guideline's 16:9 image framing is not used because no image bytes are served yet.
review_focus: |
  Hold the plan to attachments on a defect only: add, list, remove, limits and roles; no download, preview, retention or defect-page work. Riskiest areas are the per-file and running-total boundary logic (exactly 10 MB and exactly 50 MB accepted, a refused file never blocks the others) and the concurrent-upload check against the 50 MB cap. Deliberate: rejections are returned in a 2xx body, role enforcement lives in the API, and the story depends on defect, auth and database groundwork that does not exist in the repo yet.
