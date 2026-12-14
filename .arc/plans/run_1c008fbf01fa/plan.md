summary: |
  Build the "Trip itinerary" screen from design-v2 (2).html in the Web App (React + Vite + Tailwind, Vitest) with a small trips endpoint behind it in the HR Payroll API (NestJS, Jest), so the screen reads and writes real data through the API (ADR-0001/0002) instead of the prototype's inline JSON. The screen shows the trip heading, four day columns, type filter chips with a live count, a budget summary, an "Add activity" modal (focus, validation, add to a chosen day, toast), "Share trip" toast, and the empty, loading and error states with "Try again". The design system (tokens.css and prototype-utils.css in apps/web/design) is imported once in the app's entry stylesheet and every UI piece is styled by tokens and the design's own classes.
scope:
  - description: |
      API trips module with an in-memory store seeded with the Lisbon and Porto trip (id `lisbon-porto`, 4 days, 9 activities, budget 1850, spent 1240, the kinds and times from the design). Endpoints:
      `GET /trips/:id` returns `{ id, name, dates, travellers, budget, spent, days: [{ label, date, activities: [{ id, name, time, kind, cost, done }] }] }` (404 for an unknown id).
      `POST /trips/:id/activities` with body `{ name, dayIndex, time, kind }` validates (name trimmed and non-empty, dayIndex within the days, kind one of Flight/Stay/Sight/Food/Transport) and returns the created activity (400 on invalid, 404 on unknown trip).
      Signature: `TripsService.addActivity(tripId: string, input: AddActivityInput): Activity`.
    files:
      - apps/api/src/trips/trips.module.ts
      - apps/api/src/trips/trips.controller.ts
      - apps/api/src/trips/trips.service.ts
      - apps/api/src/trips/trips.types.ts
      - apps/api/src/trips/trips.seed.ts
      - apps/api/src/trips/trips.service.spec.ts
      - apps/api/src/trips/trips.controller.spec.ts
      - apps/api/src/app.module.ts
    rationale: |
      apps/api/src/main.ts only calls NestFactory.create(AppModule), so it is unchanged and picks up the new module automatically; apps/worker/src/main.ts uses the worker's own AppModule (a different file) and is unaffected. The health controller stays registered, so /health is unchanged.
      ADR-0001 says screens reach data only through the API. The API has only a health controller today, so the trip data and its add-activity write have to be created there. In-memory because no database layer exists in apps/api yet (see open questions).
  - description: |
      Web: load the design system once. In `apps/web/src/index.css` add, after the tailwind import, `@import "../design/tokens.css";` and `@import "../design/prototype-utils.css";`. Add the vite dev proxy `/api` to the API (`server.proxy`, rewriting the `/api` prefix) in vite.config.ts. Import the icon sprite URL from `../design/icons.svg?url`.
    files:
      - apps/web/src/index.css
      - apps/web/vite.config.ts
    rationale: |
      index.css is imported by main.tsx line 3 and currently only holds the tailwind import, so tokens are not loaded today. prototype-utils.css defines .page, .page-header, .toolbar, .kanban, .kanban-col, .btn*, .chip, .badge*, .card, .stat*, .progress, .modal, .backdrop, .toast, .alert*, .empty-state, .skeleton, .field*, .input, .form-actions, .breadcrumb (verified by grep).
  - description: |
      Web data layer: typed client `getTrip(id, signal)` and `addActivity(id, input)` over `fetch('/api/trips/...')`, throwing on a non-2xx response. A `useTrip(id)` hook returns `{ status: 'loading' | 'error' | 'ready', trip, reload }`; `reload` sets status back to loading and refetches.
    files:
      - apps/web/src/trips/types.ts
      - apps/web/src/trips/api.ts
      - apps/web/src/trips/useTrip.ts
    rationale: Replaces the prototype's inline trip-data JSON with API data and gives the error and Try again states a real source.
  - description: |
      Web UI. `TripPage` is built from the `kanban` page template inside the app shell (App.tsx renders the shell with the sidebar, header and the page): `.page`, `.page-header` with `<h1 class="page-title">` holding the trip name, `.toolbar` with filter chips (`aria-pressed`) and the count in a `role="status"` element ("9 activities", singular "1 activity"), `.trip-summary` stat cards (Days, Activities, "Spent of €1,850" label with "€1,240" value, and `.progress`), and a `.kanban` of `<section aria-label="Day N">` columns, each with an `<h2>` label and cards. Amounts are formatted with `Intl.NumberFormat('en', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })` for the summary (so "€1,240"). Share trip copies `window.location.href` through `navigator.clipboard?.writeText` and shows the notice "Link to {trip.name} copied" in a `.toast` with `role="status"`. `AddActivityDialog` is a `.modal` with `role="dialog" aria-modal aria-labelledby` titled "Add activity", fields Activity name (label text "Activity name", focus on open), Day, Time, Type, Cancel and Add activity buttons; Escape and Cancel close and return focus to the trigger; an empty trimmed name shows `.field-error role="alert"` "Enter a name for this activity." beside the field with `aria-invalid` and `aria-describedby`; a valid submit calls the API, appends the activity to the chosen day, closes, and toasts "Activity added to Day N". States: loading is `.skeleton` columns with `aria-busy`, empty (trip with zero activities) is `.empty-state` "No activities planned yet" with an "Add an activity" button that opens the dialog, error is `.alert.alert-danger role="alert"` "We could not load this trip" with a "Try again" button that calls `reload`. Icons use the project's sprite glyphs only (`users`, `plus`, `clock`, `tag`) via a small `Icon` component sized with `--icon-size-md`; the design's own extra classes (`.day-list`, `.activity`, `.activity-meta`, `.trip-summary`, `.days-scroll`, `.day-col`, `.col-head`, `.skeleton-card`, `.wrap`) are not in prototype-utils.css, so they are defined in index.css using tokens only (`--space-1`, `--density-padding`, `--density-gap`, `--radius-card`).
    files:
      - apps/web/src/App.tsx
      - apps/web/src/trips/TripPage.tsx
      - apps/web/src/trips/AddActivityDialog.tsx
      - apps/web/src/trips/Icon.tsx
      - apps/web/src/trips/TripPage.test.tsx
      - apps/web/src/App.test.tsx
      - apps/web/src/index.css
    rationale: |
      Implements ACs 1 to 15. App.test.tsx currently asserts the "Web App" heading, which the new page replaces, so that test changes with App.tsx.
  - description: |
      Playwright e2e smoke for the happy path (open the page, filter Sights, add an activity to Day 2) in the existing e2e spec folder.
    files:
      - apps/web/e2e/trips.spec.ts
    rationale: The stack names Playwright for E2E; one flow covers the web-to-API wiring that unit tests mock.
tests:
  - |
    API (write first, fails until the module exists), trips.service.spec.ts:
    ```ts
    const trip = service.getTrip('lisbon-porto');
    expect(trip.name).toBe('Lisbon and Porto');
    expect(trip.days.map((d) => d.label)).toEqual(['Day 1', 'Day 2', 'Day 3', 'Day 4']);
    expect(trip.days.flatMap((d) => d.activities)).toHaveLength(9);
    expect(trip.spent).toBe(1240);
    expect(trip.budget).toBe(1850);
    ```
    Supports AC 1, 2, 3, 5.
  - |
    API, trips.service.spec.ts, add activity (AC 9):
    ```ts
    service.addActivity('lisbon-porto', { name: 'Tram 28', dayIndex: 1, time: '10:00', kind: 'Sight' });
    expect(service.getTrip('lisbon-porto').days[1].activities.map((a) => a.name)).toContain('Tram 28');
    expect(() => service.addActivity('lisbon-porto', { name: '  ', dayIndex: 1, time: '10:00', kind: 'Sight' })).toThrow(BadRequestException);
    expect(() => service.getTrip('nope')).toThrow(NotFoundException);
    ```
  - |
    API, trips.controller.spec.ts: `GET /trips/lisbon-porto` returns 200 with the shape above and `POST /trips/lisbon-porto/activities` returns 201 with the created activity and 400 for an empty name (supertest against a Nest testing module).
  - |
    Web TripPage.test.tsx (fetch mocked with `vi.stubGlobal('fetch', ...)` returning the 9-activity fixture), AC 1 and 2:
    ```ts
    expect(await screen.findByRole('heading', { level: 1, name: 'Lisbon and Porto' })).toBeInTheDocument();
    for (const n of [1, 2, 3, 4]) expect(screen.getByRole('region', { name: `Day ${n}` })).toBeInTheDocument();
    expect(screen.getAllByRole('region', { name: /^Day \d$/ })).toHaveLength(4);
    ```
  - |
    AC 3 and 4:
    ```ts
    expect(await screen.findByText('9 activities')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: 'Sights' }));
    expect(screen.getByText('2 activities')).toBeInTheDocument();
    expect(screen.getByText('Walk through Alfama to the Miradouro')).toBeInTheDocument();
    expect(screen.getByText('Belém Tower and pastéis de Belém')).toBeInTheDocument();
    expect(screen.queryByText('Dinner at Time Out Market')).not.toBeInTheDocument();
    ```
  - |
    AC 5:
    ```ts
    expect(await screen.findByText('Spent of €1,850')).toBeInTheDocument();
    expect(screen.getByText('€1,240')).toBeInTheDocument();
    ```
  - |
    AC 6, 7, 11 (dialog open, focus, cancel):
    ```ts
    await user.click(await screen.findByRole('button', { name: 'Add activity' }));
    expect(screen.getByRole('dialog', { name: 'Add activity' })).toBeInTheDocument();
    expect(screen.getByLabelText('Activity name')).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    ```
  - |
    AC 8 (validation):
    ```ts
    await user.click(screen.getByRole('button', { name: 'Add activity' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add activity' }));
    expect(screen.getByText('Enter a name for this activity.')).toBeInTheDocument();
    expect(screen.getByLabelText('Activity name')).toHaveAttribute('aria-invalid', 'true');
    expect(addActivityMock).not.toHaveBeenCalled();
    ```
  - |
    AC 9 and 10 (submit to Day 2, notice), with the POST mocked to return the created activity:
    ```ts
    await user.type(screen.getByLabelText('Activity name'), 'Tram 28');
    await user.selectOptions(screen.getByLabelText('Day'), 'Day 2');
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add activity' }));
    expect(await within(screen.getByRole('region', { name: 'Day 2' })).findByText('Tram 28')).toBeInTheDocument();
    expect(screen.getByText('Activity added to Day 2')).toBeInTheDocument();
    ```
  - |
    AC 12 (share notice):
    ```ts
    await user.click(await screen.findByRole('button', { name: 'Share trip' }));
    expect(screen.getByText('Link to Lisbon and Porto copied')).toBeInTheDocument();
    ```
  - |
    AC 13 (empty), fixture with four days and no activities:
    ```ts
    expect(await screen.findByText('No activities planned yet')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add an activity' })).toBeInTheDocument();
    ```
  - |
    AC 14 and 15 (error and retry), first fetch rejects, second never resolves:
    ```ts
    expect(await screen.findByRole('alert')).toHaveTextContent('We could not load this trip');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(document.querySelector('[aria-busy="true"] .skeleton')).not.toBeNull();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    ```
  - |
    Playwright trips.spec.ts: open the app, expect the h1 "Lisbon and Porto", click "Sights" and expect "2 activities", add "Tram 28" to Day 2 and expect "Activity added to Day 2". Narrow runs: `(cd apps/api && npx jest src/trips)` and `(cd apps/web && npx vitest run src/trips/TripPage.test.tsx)`.
assumptions_or_open_questions:
  - |
    The prototype's lone `data-goto-state` Try again and its inline data are prototype shortcuts; the page loads from the API instead. The prototype's "Boards is not part of this design" toast on the breadcrumb link is a prototype shortcut and is not carried over; breadcrumb entries other than the current page render as plain text.
  - |
    Only the glyphs `users`, `plus`, `clock` and `tag` are drawn, all in the project's icons.svg set. The design's header menu icon (`menu`) is not in that set, so the mobile menu button is omitted until the design system adds a glyph (a design-system change to ask for).
  - |
    The prototype's sidebar (Overview, Boards, My tasks, Settings) does not match this payroll product's navigation. Assumed: render only the minimal shell (header, content, footer) around the page and not invent navigation entries; the shell nav is a separate story.
  - The acceptance criteria call the field "Activity name"; the prototype's label reads "Activity". The plan follows the acceptance criteria.
  - The Lisbon and Porto trip is not payroll-domain data and the glossary has no trip nouns; names `Trip`, `Day`, `Activity` come from the design.
  - The empty state (AC 13) is reached only when the API returns a trip with zero activities; the seeded trip never does, so it is covered by a unit test with a fixture, not by the running app.
decisions:
  - decision: Serve trip data from a new `trips` module in the HR Payroll API and have the web app fetch it through `/api`.
    rationale: ADR-0001 and ADR-0002 require screens to reach data only through the API.
    alternatives:
      - Inline sample data in the web app like the prototype
    durable: false
    evidence: []
    scope: api
    status: follows
    follows_adr: [ADR-0001, ADR-0002]
  - decision: Keep trips in an in-memory seeded store behind `TripsService`, not a database table.
    rationale: apps/api has no database layer yet (only a health controller), so adding PostgreSQL, migrations and row-level security for a demo story is larger than this item; the service boundary makes a later swap local.
    alternatives:
      - TypeORM or Prisma entity plus migration with tenant id and RLS
    durable: false
    evidence: []
    scope: api
    status: proposed
  - decision: Add component tests with Vitest and Testing Library with `fetch` stubbed, plus one Playwright flow.
    rationale: Matches the confirmed stack (Vitest unit, Playwright E2E) and the existing App.test.tsx style.
    alternatives:
      - Mock service worker library
    durable: false
    evidence: []
    scope: web
    status: proposed
open_questions:
  - question: Is an in-memory seeded trip store acceptable for this story, or must trips be persisted in PostgreSQL now?
    options:
      - In-memory seeded store
      - PostgreSQL with migration
    recommendation: In-memory seeded store
    rationale: There is no database layer in apps/api yet; persistence plus ADR-0015 tenant scoping is a larger separate story, and a wrong guess either way costs rework.
    durable: true
estimated_points: 5
package_dependencies: []
notes: |
  ### Data & rollout

  None — no schema, migration or stored data change; the trip store is in-memory and seeded in code, and the only config touched is the web dev-server proxy in vite.config.ts (no env var; the API base stays the `/api` prefix, safe when unset). Deploy order: API first, then web. Rollback: revert both; nothing persists. A production reverse proxy mapping `/api` to the API is assumed to exist or be a deploy concern outside this story.

  ### Design system loading

  Today `apps/web/src/main.tsx` line 3 imports `./index.css`, whose only content (line 1) is `@import "tailwindcss";`. Tokens are not loaded, so the plan adds the two design imports there. Colour, spacing, radius and type are set by tokens (`--color-*`, `--space-*`, `--density-*`, `--radius-card`, `--font-size-*`, `--icon-size-md`); no hex or raw px literal is planned. No token covers the day column min width (design uses 260px) or the skeleton card height (88px): use `16rem` as the existing `.kanban` rule does and `calc(var(--control-height-lg) * 2)` for the skeleton card, and name both as design-token gaps in review.

  The existing placeholder `App.tsx` uses Tailwind slate utilities; they go away with the placeholder.

  ```mermaid
  flowchart TD
    main[web main.tsx] --> App[web App.tsx]
    App --> TripPage[TripPage.tsx]
    TripPage --> Dialog[AddActivityDialog.tsx]
    TripPage --> useTrip[useTrip.ts]
    useTrip --> client[trips/api.ts]
    client -->|fetch /api/trips| Controller[api TripsController]
    Controller --> Service[api TripsService]
    Service --> Seed[trips.seed.ts]
    AppModule[api app.module.ts] --> TripsModule[api TripsModule]
    TripsModule --> Controller
    main --> css[index.css]
    css --> tokens[design tokens.css and prototype-utils.css]
    classDef touched fill:#f96,color:#000
    class App,TripPage,Dialog,useTrip,client,Controller,Service,Seed,AppModule,TripsModule,css touched
  ```
review_focus: |
  IN: the Trip itinerary screen and its trips API (GET trip, POST activity), design-system import, and tests for ACs 1 to 15. OUT: a database, auth/tenant scoping, real sidebar navigation, trip creation or editing beyond adding an activity. Riskiest parts are the dialog focus and validation behaviour and the in-memory store standing in for persistence (a deliberate, flagged decision). Tokens only for styling; the few design-only classes are redefined in index.css on tokens because prototype-utils.css lacks them.
