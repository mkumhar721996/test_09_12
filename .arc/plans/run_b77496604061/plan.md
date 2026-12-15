summary: |
  Build the customer Sign in screen (web) and a sign-in endpoint (API) that authenticates through Okta, per ADR-0005 (the app stores no passwords). The API maps Okta's answer to one of five outcomes: signed in, invalid email, wrong details, not approved, temporarily locked. The web screen renders the approved design's states: default, invalid-email, error, not-approved, locked, signing-in and signed-in. A signed-in customer lands on a minimal Accounts placeholder screen, because the real Accounts screen belongs to another story. Failures are shown inline, the masked password is cleared after every failed attempt, and no one-time code is ever requested. Attempt count and lock duration are configured in the Okta password policy, not in app code.
scope:
  - description: |
      API: sign-in module. Add `AuthModule` with `AuthController` (`POST /auth/sign-in`), `AuthService` and an `IdentityProvider` port with an Okta adapter.
      ```ts
      export type SignInResult = 'signed-in' | 'invalid-credentials' | 'not-approved' | 'locked';
      export interface IdentityProvider {
        authenticate(email: string, password: string): Promise<SignInResult>;
      }
      export const IDENTITY_PROVIDER = Symbol('IDENTITY_PROVIDER');
      ```
      `AuthService.signIn(email, password)` trims and lowercases the email, rejects an invalid email with 400 `{ code: 'invalid_email' }` (regex `^[^\s@]+@[^\s@]+\.[^\s@]{2,}$`, same as the prototype), then calls the port. HTTP mapping: signed-in 200 `{ status: 'signed-in' }`; invalid-credentials 401 `{ code: 'invalid_credentials' }` (the same body for an unknown email and a wrong password, so accounts cannot be enumerated); not-approved 403 `{ code: 'not_approved' }`; locked 423 `{ code: 'locked' }`. Locked wins over a correct password (AC7) because Okta reports the lock before it checks the password. The request never carries or returns a one-time code (AC6). The password is never logged or persisted.
    files:
      - apps/api/src/auth/auth.module.ts
      - apps/api/src/auth/auth.controller.ts
      - apps/api/src/auth/auth.service.ts
      - apps/api/src/auth/identity-provider.ts
      - apps/api/src/auth/okta-identity-provider.ts
      - apps/api/src/app.module.ts
    rationale: |
      ADR-0001 and ADR-0002: the web app reaches data only through the API. ADR-0005: Okta verifies the password. The port keeps the Okta HTTP details in one adapter, so the service and controller can be unit-tested without a network. `apps/api/src/main.ts` is unchanged: it only calls `NestFactory.create(AppModule)`, and the new module is additive. `apps/worker/src/main.ts` uses the worker's own, separate `AppModule` (`apps/worker/src/app.module.ts`), which this plan does not touch.
  - description: |
      Okta adapter (`OktaIdentityProvider`) using Node's built-in `fetch`, with no new package. It reads `OKTA_ORG_URL` from the environment. It calls Okta's primary authentication (`POST {OKTA_ORG_URL}/api/v1/authn`) and maps the response to `SignInResult`. `SUCCESS` maps to signed-in. `E0000004` (authentication failed) maps to invalid-credentials. `LOCKED_OUT` maps to locked. An Okta user that is not yet ACTIVE (STAGED or PROVISIONED, that is, verification not approved) maps to not-approved. Every other failure throws and the controller returns 503 `{ code: 'unavailable' }`. When `OKTA_ORG_URL` is unset the module fails fast at startup instead of accepting everyone.
    files:
      - apps/api/src/auth/okta-identity-provider.ts
      - apps/api/src/auth/okta-identity-provider.spec.ts
    rationale: |
      "Approved" is taken from the Okta user lifecycle state, so no customer table or password column is needed. This is a recommendation, see the open questions. Lock count and lock duration are set in the Okta password policy (recommend 5 failed attempts, 15-minute lock), which resolves the story's deferred "left for planning" question without app code.
  - description: |
      Web: global styles. Load the design tokens and the design system's component classes once in the entry stylesheet, `apps/web/src/index.css`. Today it only holds `@import "tailwindcss";` and nothing in `src/`, `vite.config.ts` or `main.tsx` loads `apps/web/design/`. Add `@import "../design/tokens.css";` and `@import "../design/prototype-utils.css";` after the tailwind import. `prototype-utils.css` defines `.card`, `.stack`, `.field`, `.input`, `.is-invalid`, `.field-error`, `.field-hint`, `.btn-*`, `.alert-*` and `.toast`. Define `.alert-title`, `.signin-*` and `.w-full` in the same file on tokens only, copied from the prototype's inline style. Draw icons from `apps/web/design/icons.svg` (`flag`, `clock`, `check`) through a small `Icon` component that inlines the sprite, with `aria-hidden`.
    files:
      - apps/web/src/index.css
      - apps/web/src/components/Icon.tsx
    rationale: |
      The UI guidelines require tokens only and classes from a stylesheet the app loads. The `.icon` class and the sprite need confirming at implementation time (open question 3).
  - description: |
      Web: Sign in screen (page template `form`, drawn outside the app shell, as the prototype does). Components: `SignInPage` (a `.signin-page` wrapper with the "Banking Management" logo header, one centred `.card.auth-card.stack`, h1 "Sign in" and the intro "Use your bank account details to continue."), `SignInForm`, `Alert` and `Field`.
      - Email input: `type="email"`, `autocomplete="username"`, placeholder `you@example.com`.
      - Password input: `type="password"`, `autocomplete="current-password"` (AC8). There is no show-password toggle. The hint "Email and password only. We never ask for a one-time code." sits under it (AC6).
      - Submit button "Sign in" (`.btn.btn-primary.btn-lg.w-full`). "Forgot password?" is a `.btn-ghost` link to `/forgot-password` (`.btn-secondary` in the locked state). "New customer? Open an account" links to `/register`. Both destinations belong to other stories and are only links here.
      - Client check first: an invalid email shows `.field-error` ("Enter an email address like name@example.com.") with `.is-invalid` and `aria-invalid`, and makes no request (AC2). The API re-validates and the 400 shows the same message.
      - invalid_credentials: `.alert-danger` (icon `flag`, text "Email or password is not correct. Check your details and try again."), both inputs `.is-invalid` and `aria-describedby="sign-in-error"`. The email is kept and the password is cleared, with the hint "For your security we cleared the password. Enter it again." (AC3, AC9).
      - not_approved: `.alert-info` (icon `clock`, title "We are still verifying your identity", body "You can sign in once your account is approved. We will message you with the outcome."). Accounts is not shown (AC5).
      - locked: `.alert-warning` (icon `flag`, title "Your account is temporarily locked", body that points to "the Forgot password link below") and the Forgot password link becomes `.btn-secondary` (AC7, AC10). The message names no count or duration.
      - signing-in: inputs and button disabled, button text "Signing in…", `aria-busy="true"`. unavailable (503 or a network failure): `.alert-danger` "We could not sign you in just now. Try again in a moment."
      - signed-in: `.alert-success` (icon `check`, role status, "Signed in / Opening your Accounts.") and then navigation to `/accounts` (AC1, AC4). Retry works from every error state, because resubmitting simply posts again (AC4).
      Tokens used: `--color-bg`, `--color-fg`, `--color-fg-muted`, `--color-surface`, `--color-border`, `--border-width`, `--color-primary`, `--focus-ring-width`, `--focus-ring-offset`, `--color-{danger,warning,info,success}{,-text,-soft}`, `--font-family-body`, `--font-family-heading`, `--font-size-lg`, `--font-size-3xl`, `--font-weight-heading`, `--font-weight-medium`, `--font-weight-semibold`, `--line-height-tight`, `--page-gutter`, `--space-2`, `--space-4`, `--space-7`. The h1 is the single level-one heading. Do not port the prototype's "Prototype test accounts" hint or its in-page customer list.
    files:
      - apps/web/src/signin/SignInPage.tsx
      - apps/web/src/signin/SignInForm.tsx
      - apps/web/src/signin/signInApi.ts
      - apps/web/src/signin/validateEmail.ts
      - apps/web/src/index.css
    rationale: |
      Builds the approved prototype (`TEST-09-12-STORY-027-design.html`, screen "Sign in"). `signInApi.ts` is the only code that calls `fetch('/auth/sign-in', { method: 'POST', credentials: 'include' })` and it returns a typed outcome. The password lives only in component state and is reset on any non-success outcome.
  - description: |
      Web: routing and Accounts landing. No router exists today and `App.tsx` renders a placeholder heading. Add a minimal path-based switch with no new dependency, using `window.location.pathname` and `history.pushState`. `/` and `/sign-in` render `SignInPage`; `/accounts` renders an `AccountsPlaceholder` with an h1 "Accounts" and a one-line note, to be replaced by the Accounts story. Update `App.test.tsx` and `e2e/app.spec.ts`, which assert the "Web App" heading. In dev, add a Vite proxy of `/auth` to the API in `vite.config.ts`.
    files:
      - apps/web/src/App.tsx
      - apps/web/src/accounts/AccountsPlaceholder.tsx
      - apps/web/src/App.test.tsx
      - apps/web/e2e/app.spec.ts
      - apps/web/vite.config.ts
    rationale: |
      AC1 and AC4 need a destination named Accounts. The real content is another story, so only the landing is stubbed. It is not fixture data.
tests:
  - |
    API unit, `auth.service.spec.ts` (written first, with a fake `IdentityProvider`). AC1: `expect(await service.signIn('A@Example.com ', 'pw')).toEqual({ status: 'signed-in' })` and the fake received `'a@example.com'`. AC2: `await expect(service.signIn('amara@example', 'pw')).rejects.toMatchObject({ response: { code: 'invalid_email' } })` and `expect(fake.authenticate).not.toHaveBeenCalled()`. AC3: for the fake returning `'invalid-credentials'`, `rejects.toMatchObject({ status: 401 })`. AC5: for `'not-approved'`, `status: 403` and no signed-in body. AC7: for `'locked'`, `status: 423` even when the password is correct.
  - |
    API e2e, `apps/api/test/auth.e2e-spec.ts` (supertest, `IDENTITY_PROVIDER` overridden). AC4: POST the wrong details and expect 401, then POST the right details on the same app and expect 200, `expect(res.body).toEqual({ status: 'signed-in' })`. AC6: `expect(Object.keys(res.body)).not.toContain('otp')` and the `IdentityProvider` interface has no code parameter. The API never logs the password: assert the captured logger output does not contain `'correct-horse-42'`.
  - |
    Okta adapter, `okta-identity-provider.spec.ts`, with `global.fetch` mocked. Assert `SUCCESS` gives `'signed-in'`, an `E0000004` body gives `'invalid-credentials'`, `LOCKED_OUT` gives `'locked'`, a non-ACTIVE user gives `'not-approved'`, and a 500 rejects. This covers AC3, AC5 and AC7 at the adapter level. The password is sent only in the request body.
  - |
    Web component, `src/signin/SignInPage.test.tsx` (Vitest and Testing Library, `signInApi` mocked). AC8: `expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password')`. AC2: type `amara@example`, click "Sign in", `expect(screen.getByText('Enter an email address like name@example.com.')).toBeVisible()` and `expect(signIn).not.toHaveBeenCalled()`. AC3 and AC9: with the mock returning `invalid_credentials`, `expect(screen.getByRole('alert')).toHaveTextContent('Email or password is not correct')`, `expect(screen.getByLabelText('Password')).toHaveValue('')`, `expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password')` and the email value is kept.
  - |
    Web component, continued. AC1: with the mock returning signed-in, `await screen.findByRole('heading', { name: 'Accounts' })`. AC4: fail once, retype the password, resubmit, and expect the Accounts heading. AC5: with `not_approved`, `expect(screen.queryByRole('heading', { name: 'Accounts' })).not.toBeInTheDocument()` and the "still verifying" text is shown. AC7 and AC10: with `locked`, Accounts is absent and `expect(screen.getByRole('alert')).toHaveTextContent('Forgot password')`, and `expect(screen.getByRole('link', { name: 'Forgot password?' })).toHaveAttribute('href', '/forgot-password')`. AC6: `expect(screen.queryByLabelText(/code/i)).not.toBeInTheDocument()` and the mock was called with `{ email, password }` only.
  - |
    Playwright e2e, `apps/web/e2e/signin.spec.ts`, with `page.route('**/auth/sign-in', ...)` stubbing the API. Cover the approved path to `/accounts`, the 401 inline error then the retry success (AC3, AC4), and the 423 locked message that points to the Forgot password link (AC7, AC10). Also check `await expect(page.getByLabel('Password')).toHaveAttribute('type', 'password')` (AC8).
assumptions_or_open_questions:
  - |
    The story and design call for an own-hosted email and password form with inline errors. ADR-0010 says users authenticate through Okta with OIDC authorization code and PKCE, which normally means a redirect to Okta's hosted page. The plan proxies the credentials through the API to Okta's primary authentication API, so the app still stores no passwords (ADR-0005). This departs from ADR-0010 and needs sign-off (see open_questions).
  - |
    "Approved" (verification) is assumed to mean the Okta user is ACTIVE, with the registration and KYC story activating the user on approval. If verification status instead lives in the app's PostgreSQL, a customer table and a lookup are needed. No such table exists yet, since the API has no database code today.
  - |
    Session issuance after a successful sign-in is not specified. This plan returns only `{ status: 'signed-in' }` and leaves token and session handling to the Accounts story, so the Accounts placeholder is not yet protected by a session.
  - |
    Staff sign-in (Staff Back-Office epic), the Forgot password screen (story 028) and the Register screen are out of scope. Only links to `/forgot-password` and `/register` are built.
  - |
    The project-wide open questions on identity document retention and on availability, backup and recovery targets do not affect this story. The sign-in flow stores no documents and no personal data beyond what Okta holds.
  - |
    The `.icon` class and the `#i-flag`, `#i-clock` and `#i-check` sprite symbols are assumed to be usable once `icons.svg` is inlined. The `.field-error`, `.btn-primary`, `.btn-lg` and `.icon` definitions were not individually confirmed in `prototype-utils.css`. Confirm them when implementing, and define any missing one on tokens in `index.css`.
decisions:
  - decision: "Put the lock policy (attempt count and lock duration) in the Okta password policy, not in app code."
    rationale: Okta owns authentication (ADR-0005), so it already counts failures and reports LOCKED_OUT. Recommended values are 5 failed attempts and a 15-minute lock, set by an administrator.
    alternatives:
      - Count attempts in the API with a database or cache counter
    durable: true
    evidence:
      - apps/api/src/auth/okta-identity-provider.ts
    scope: project-wide
    status: follows
    follows_adr:
      - ADR-0005
  - decision: Return the same 401 invalid_credentials response for an unknown email and a wrong password.
    rationale: It prevents account enumeration, and the design shows a single "Email or password is not correct" message.
    alternatives:
      - Tell the customer the email is unknown
    durable: true
    evidence:
      - apps/api/src/auth/auth.service.ts
    scope: api
    status: proposed
  - decision: Wrap Okta behind an IdentityProvider port with a single Okta adapter.
    rationale: It keeps vendor calls in one file and lets the unit and e2e tests run with a fake.
    alternatives:
      - Call Okta directly from the service
    durable: false
    evidence: []
    scope: api
    status: proposed
  - decision: Use a minimal pathname switch in the web app instead of adding a router package.
    rationale: The story needs only three paths, and adding a dependency is not justified yet. A later story may adopt a router.
    alternatives:
      - react-router
    durable: false
    evidence: []
    scope: web
    status: proposed
open_questions:
  - question: Should sign-in use the credential form proxied through the API to Okta (as designed), or Okta's redirect-based OIDC code flow with PKCE?
    options:
      - Proxy credentials through the API to Okta
      - Redirect to Okta hosted sign-in
    recommendation: Proxy credentials through the API to Okta
    rationale: The approved design and ACs 2, 3, 8, 9 and 10 need inline errors, a masked field and a lock message on our own Sign in screen, which a hosted Okta page would not give. The passwords are still never stored by the app (ADR-0005).
    durable: true
    deviates_adr:
      - ADR-0010
  - question: Where does "approved" verification status come from?
    options:
      - Okta user lifecycle state (ACTIVE means approved)
      - A customer table in PostgreSQL
    recommendation: Okta user lifecycle state (ACTIVE means approved)
    rationale: No customer table or database code exists in the API yet, and registration and KYC is a separate story. Using the Okta state avoids building a table that story would then have to reshape.
    durable: true
estimated_points: 5
package_dependencies: []
notes: |
  ### Data & rollout
  - **Existing data**: None. There is no migration and no stored data change. The app stores no passwords and no new tables are added.
  - **Backfill / seed**: None.
  - **Settings**: new env var `OKTA_ORG_URL` (API). It has no safe default: when it is unset the API fails fast at startup, so the app never authenticates blindly. Document it in the API README or `.env.example`, whichever exists. The Okta password policy (5 attempts, 15-minute lock) is set in the Okta admin console and is not a repository setting.
  - **Provisioning**: an Okta org with email as the username, a password policy with the lock settings above, and users that are ACTIVE only once approved. A Vite dev proxy for `/auth` is configured in `vite.config.ts`. In production the web app and API need a shared origin or a reverse proxy, or CORS with credentials.
  - **Order and rollback**: deploy the API first, then the web app. Rollback is to revert the web app (the route disappears) and the API route, with nothing to undo in data.

  ```mermaid
  flowchart TD
    Main[main.tsx] --> App[App.tsx]
    App --> SignInPage[SignInPage]
    App --> Accounts[AccountsPlaceholder]
    SignInPage --> SignInForm
    SignInForm --> signInApi
    signInApi -->|POST /auth/sign-in| AuthController
    AuthController --> AuthService
    AuthService --> IdentityProvider
    IdentityProvider --> OktaAdapter[OktaIdentityProvider]
    AppModule --> AuthModule
    AuthModule --> AuthController
    Styles[index.css] -->|imports tokens.css and prototype-utils.css| SignInPage
    classDef touched fill:#f96,color:#000
    class App,SignInPage,Accounts,SignInForm,signInApi,AuthController,AuthService,IdentityProvider,OktaAdapter,AppModule,AuthModule,Styles touched
  ```
review_focus: |
  IN: the sign-in endpoint, its Okta adapter, the Sign in screen with all seven designed states, and the Accounts placeholder. OUT: staff sign-in, Forgot password, Register, the real Accounts screen, session and token handling, and any customer table. The riskiest area is the departure from ADR-0010 (credentials proxied through the API to Okta) and the assumption that "approved" means an ACTIVE Okta user. Both are listed as open questions, so confirm they were answered before approving. The lock policy living in Okta rather than in code is deliberate.
