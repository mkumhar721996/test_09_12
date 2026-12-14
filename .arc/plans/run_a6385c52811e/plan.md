summary: |
  Build the approved "Stock market dashboard" screen (design-v9 prototype) in the Web App (React + Vite + Tailwind, Vitest). It replaces the placeholder "Web App" heading with: three index tiles, a Watchlist table (ten stocks, All/Increase/Decrease filters, price/change sort up/down, row selection), a selected-stock price panel (symbol and company title, change badge, Chart.js line chart with 1D/1W/1M/1Y ranges where 1Y has 52 points), five side panels (Market news, Top gainers, Top losers, Upcoming IPOs, Your SIP plans), an "Add stock" button that shows a notice and focuses the symbol search, and the empty, loading and error (with "Try again") states. Per AC 17 the data is the design's sample records, served through a small async market-data module so loading, error and retry are real code paths. The work is test-first, with one Vitest + Testing Library test per acceptance criterion.
scope:
  - description: |
      Load the design system into the app once. In `apps/web/src/index.css`, after `@import "tailwindcss";`, add `@import "../design/tokens.css";` and `@import "../design/prototype-utils.css";`. The latter defines the component classes the prototype uses (`.page`, `.toolbar`, `.breadcrumb`, `.card`, `.stat`, `.table`, `.chip`, `.badge-success`, `.badge-danger`, `.alert-info`, `.alert-danger`, `.empty-state`, `.skeleton`, `.list-row`, `.btn-*`, `.input`, `.stack-*`, `.cluster-between`, `.grid-auto`, `.text-muted`). Add the screen's own rules (from the prototype's inline `<style>`: `.dash-body`, `.gain`, `.loss`, `.symbol`, `.num`, `.search-field`, `.sort-pair`, row selected/focus styles, `.chart-box`, `.panel-list`, `.news-list`, `.tile-skeleton`, `.row-skeleton`, `.price-big`, `.wrap`, toast) to the same file. Use tokens only, e.g. `--section-gap`, `--color-success-text`, `--color-danger-text`, `--color-primary-soft`, `--color-primary`, `--focus-ring-width`, `--space-*`, `--density-row-height`, `--font-weight-*`, `--z-toast`, `--shadow-3`.
    files:
      - apps/web/src/index.css
    rationale: The app currently imports only Tailwind (index.css line 1) and does not load the tokens, so the classes and tokens the design needs are undefined until this is added.
  - description: |
      Add the typed sample data and a data-access module. `marketData.ts` holds the `indices`, `stocks` and `ranges` records copied verbatim from the prototype's `market-data` JSON, plus the side-panel content (news, IPOs, SIP text). It also holds a deterministic `series(stock, n)` helper (the prototype's seeded wobble), formatting helpers `formatChange(n)` (uses the true minus sign U+2212, e.g. "−2.1%", "+1.2%") and a `fetchMarketData(): Promise<MarketData>`. The fetcher is the single seam a later story can point at the HR Payroll API. Tests inject a replacement through a `loadMarketData` prop on the dashboard.
      ```ts
      export type Stock = { sym: string; name: string; price: number; change: number; volume: string }
      export type Index = { name: string; value: string; change: number }
      export type MarketData = { indices: Index[]; stocks: Stock[]; ranges: Record<'1D'|'1W'|'1M'|'1Y', number> }
      export const fetchMarketData = (): Promise<MarketData> => Promise.resolve(sampleData)
      export const formatChange = (n: number): string => `${n >= 0 ? '+' : '−'}${Math.abs(n).toFixed(1)}%`
      export const series = (stock: Stock, n: number): number[] => { /* seeded, last value === stock.price */ }
      ```
    files:
      - apps/web/src/marketData.ts
      - apps/web/src/marketData.test.ts
    rationale: AC 2, 10, 11, 12 and 17 need exact sample records, the formatting rule and a point count that matches the range. A promise-returning fetcher makes AC 19 to 21 testable.
  - description: |
      Build the dashboard components in `apps/web/src/dashboard/` (one file each, props-driven):
      - `Dashboard.tsx`: the state machine (`loading`, `error`, `empty`, `default`), the `h1.page-title` "Stock market dashboard", the breadcrumb "Overview > Stock market dashboard" and the toolbar. The toolbar holds the search field (`type="search"`, `aria-label="Search symbol"`, uncontrolled so typing never touches the list, AC 23) and the primary "Add stock" button with the `plus` icon. Pressing it sets the `role="status"` `alert-info` notice "Type a symbol in the search box to add it to your watchlist" and calls `searchRef.current.focus()`. Props: `loadMarketData?: () => Promise<MarketData>`, defaulting to `fetchMarketData`.
      - `IndexTiles.tsx`: exactly three `.card.stat` tiles (label, value, delta "+0.82% today").
      - `Watchlist.tsx`: the filter chips (`aria-pressed`) All/Increase/Decrease inside `role="group"`, where Increase means `change >= 0` and Decrease means `change < 0`. The table has ▲/▼ sort buttons with `aria-label` "Sort price up/down" and "Sort change up/down", `aria-pressed` and `aria-sort` on the `th`. Rows are `tabIndex=0` with `aria-selected`, activated by click, Enter or Space, and gain/loss text colour. The `aria-live` status line reads "Showing N of M stocks. Select a row to see its price chart."
      - `PricePanel.tsx`: title "AAPL · Apple Inc.", a `badge-success` or `badge-danger` badge using `formatChange`, the big price, `PriceChart`, range chips 1D/1W/1M/1Y and the `aria-live` line "N data points".
      - `PriceChart.tsx`: wraps a `<canvas role="img">` with `chart.js` (`Chart` created in a `useEffect`, destroyed on cleanup). It reads `--color-viz-1`, `--color-fg-muted` and `--color-border` via `getComputedStyle`, and uses `n = ranges[range]` points from `series()`.
      - `SidePanels.tsx`: exactly five `.card` sections: Market news, Top gainers, Top losers, Upcoming IPOs, Your SIP plans. Gainers and losers are derived from the stocks (top 3 by change). The SIP panel's "View SIP detail" button shows a toast "SIP detail is not part of this dashboard yet" and nothing else changes (AC 22).
      - `states.tsx`: `LoadingState` (three `.skeleton.tile-skeleton` plus four `.row-skeleton` inside `role="status" aria-label="Loading market data"`, with the visible text "Loading market data", and `aria-busy`), `EmptyState` (`.empty-state.card`, h2 "Your watchlist is empty", button "Add a stock" that triggers the same add-stock behaviour) and `ErrorState` (`role="alert"` `.alert-danger` with the strong text "Market data could not be loaded", plus a primary "Try again" button that disables and reads "Trying again…" while the request runs, then calls `loadMarketData` again).
      Icons: only `search` and `plus` from `apps/web/design/icons.svg` (inline the sprite once in `index.html` or a small `Icon` component that references it); the ▲/▼ glyphs are text as in the prototype. Template: `dashboard` in the app shell. Styling uses the tokens named in the index.css item.
    files:
      - apps/web/src/dashboard/Dashboard.tsx
      - apps/web/src/dashboard/IndexTiles.tsx
      - apps/web/src/dashboard/Watchlist.tsx
      - apps/web/src/dashboard/PricePanel.tsx
      - apps/web/src/dashboard/PriceChart.tsx
      - apps/web/src/dashboard/SidePanels.tsx
      - apps/web/src/dashboard/states.tsx
      - apps/web/src/dashboard/Icon.tsx
      - apps/web/index.html
    rationale: Covers every element and state in the approved prototype (screen "Stock market dashboard" with the default, empty, loading and error states), matching AC 1 to 23.
  - description: |
      Replace the placeholder: `App.tsx` renders `<Dashboard />` inside `<main className="app-content">`. The existing `App.test.tsx` ("Web App" heading) and `e2e/app.spec.ts` are updated to the new heading "Stock market dashboard". Add `chart.js` as a dependency. The Playwright spec gets one smoke journey: heading visible, ten rows, click TSLA shows "−2.1%".
    files:
      - apps/web/src/App.tsx
      - apps/web/src/App.test.tsx
      - apps/web/e2e/app.spec.ts
      - apps/web/package.json
      - apps/web/package-lock.json
    rationale: Mount point and the pre-existing tests that would otherwise fail on the old heading.
tests:
  - |
    Write all of these first in `apps/web/src/dashboard/Dashboard.test.tsx` (Vitest + Testing Library; `vi.mock('chart.js')` with a stub `Chart` class that records `config.data.datasets[0].data`, because jsdom has no canvas). They fail until the components exist. Helper: `renderDash = (load = fetchMarketData) => render(<Dashboard loadMarketData={load} />)`, followed by `await screen.findByRole('table')`.
  - |
    AC1 heading: `expect(await screen.findByRole('heading', { level: 1, name: 'Stock market dashboard' })).toBeInTheDocument()`. Also repeat the assertion in the empty, loading and error states.
  - |
    AC2 ten rows: `expect(within(table).getAllByRole('row')).toHaveLength(11) // header + 10` and the symbols equal `['AAPL','MSFT','NVDA','TSLA','AMZN','GOOGL','META','JPM','V','NFLX']`.
  - |
    AC3 Increase: after `await user.click(screen.getByRole('button', { name: 'Increase' }))`, every visible row's change is >= 0 and `symbols` equals `['AAPL','MSFT','AMZN','GOOGL','META','V']`.
  - |
    AC4 Decrease: after clicking Decrease, the symbols equal `['NVDA','TSLA','JPM','NFLX']`, all with change < 0.
  - |
    AC5 and AC6 price sort: click "Sort price up" and expect `prices` toEqual `[...prices].sort((a,b)=>a-b)` with first row V's neighbour `GOOGL` (118.90 NVDA first). Click "Sort price down" and expect the descending order with NFLX first.
  - |
    AC7 and AC8 change sort: click "Sort change up" and expect TSLA first and META last. Click "Sort change down" and expect META first. Also `expect(th).toHaveAttribute('aria-sort', 'ascending')`.
  - |
    AC9 selection: `await user.click(screen.getByRole('row', { name: /MSFT/ }))`, then `expect(screen.getByRole('heading', { name: 'MSFT · Microsoft Corp.' })).toBeInTheDocument()` and the row has `aria-selected="true"`.
  - |
    AC10 and AC11 badge: click TSLA, then `expect(screen.getByText('−2.1%', { selector: '.badge' })).toBeInTheDocument()`. The default selection is AAPL, so `getByText('+1.2%', { selector: '.badge' })`. The minus is U+2212.
  - |
    AC12 1Y range: `await user.click(screen.getByRole('button', { name: '1Y' }))`, then `expect(screen.getByText('52 data points')).toBeInTheDocument()` and `expect(lastChartData()).toHaveLength(52)`. Also check 1D gives 24.
  - |
    AC13 and AC14 add stock: after `await user.click(screen.getByRole('button', { name: 'Add stock' }))`, `expect(screen.getByRole('status', { name: '' })).toHaveTextContent('Type a symbol in the search box to add it to your watchlist')` and `expect(screen.getByRole('searchbox', { name: 'Search symbol' })).toHaveFocus()`.
  - |
    AC15 and AC16 counts: `expect(document.querySelectorAll('.stat')).toHaveLength(3)` and the headings of the side panels equal `['Market news','Top gainers','Top losers','Upcoming IPOs','Your SIP plans']` (five). The price panel is not counted among them.
  - |
    AC17 sample data: `expect(screen.getByText('5,482.10')).toBeInTheDocument()`, `'17,905.37'`, `'38,912.44'`, `'212.45'` and `'934.15'`. `marketData.test.ts` asserts `fetchMarketData()` resolves to the design's records and `series(stock, n)` has length n and ends at `stock.price`.
  - |
    AC18 empty: `renderDash(() => Promise.resolve({ ...data, stocks: [] }))`. Expect `findByText('Your watchlist is empty')` and `getByRole('button', { name: 'Add a stock' })`. Pressing it shows the notice and focuses the search field.
  - |
    AC19 loading: `renderDash(() => new Promise(() => {}))`. Expect `screen.getByRole('status', { name: 'Loading market data' })` and the container with `aria-busy="true"`.
  - |
    AC20 error: `renderDash(() => Promise.reject(new Error('feed')))`. Expect `await screen.findByText('Market data could not be loaded')`.
  - |
    AC21 retry: `const load = vi.fn().mockRejectedValueOnce(new Error('x')).mockResolvedValue(data)`. Click "Try again" and expect `load` toHaveBeenCalledTimes(2) and the table to appear.
  - |
    AC22 SIP: snapshot `container.innerHTML` before and after clicking "View SIP detail". Only the toast node may differ. Assert the table rows, price panel title and heading are unchanged, and `window.location.href` is unchanged.
  - |
    AC23 search: `await user.type(screen.getByRole('searchbox', { name: 'Search symbol' }), 'zzz')`, then the ten row count is unchanged and the symbol order is unchanged.
  - |
    Update `App.test.tsx` to `expect(await screen.findByRole('heading', { level: 1, name: 'Stock market dashboard' }))`, and update the Playwright smoke test to the same heading plus ten rows (run via `npm run e2e`, outside the unit command).
assumptions_or_open_questions:
  - |
    The story's AC 17 says the prices and index values are "the sample records from the design", so I treated the data as static and did not plan an API endpoint, migration or worker job. The project has no market-data entity or schema, and the accepted rules (ADR-0001/0002) require real data to flow through the HR Payroll API. If the dashboard should later show live data, that is a separate story, and `fetchMarketData` is the seam to swap.
  - The domain glossary and the architecture are an HR and payroll product, and the UI guidelines name the product nouns "board" and "task". A stock dashboard sits oddly beside them. I followed the design (it sits under Overview). The sidebar app shell (`app-shell.html`) is not part of this plan because the prototype wraps the screen in a shell supplied by the platform. Only the screen content is built, and shell integration is a follow-up if wanted.
  - |
    The attached file design-v9_1.html (the "design-v9" mock-up named in each AC) was listed in INDEX.md but I did not open it. I worked from the approved prototype and its design pack, which says its sample prices come from that file. If the two differ in values, the attached file wins for AC 17.
  - |
    The prototype uses a few classes that I did not find defined in `prototype-utils.css`: `.table-wrap`, `.page-title`, `.text-xl`, `.text-lg`, `.text-sm`, `.cluster`, `.stack`, `.stat-label`, `.stat-value`, `.stat-delta`, `.toolbar-spacer`, `.page-header`, `.btn-sm`, `.btn-primary`. I only checked for a subset. The implementer should grep `apps/web/design/` for each before use and, where one is missing, define it in `index.css` from tokens or use the nearest token-based Tailwind equivalent.
  - The prototype's "Trying again…" pending label and toast texts ("Market data requested again", "SIP detail is not part of this dashboard yet") are kept as the design draws them. The toast is a small local component.
  - |
    The ▲/▼ sort glyphs are text characters in the prototype, not icons from the project's icon set. They are kept as text (not emoji, not a second icon library), and the buttons carry `aria-label`.
decisions:
  - decision: Serve the design's sample records through an async `fetchMarketData` module in the web app, with no backend change.
    rationale: AC 17 fixes the data to the design's sample records, and no market-data schema exists. The promise seam lets loading, error and retry be genuine and testable.
    alternatives:
      - Add a Nest endpoint and table in the HR Payroll API (out of the story's stated data scope)
      - Hard-code data inline in the components (blocks loading/error tests)
    durable: false
    scope: web
    status: proposed
    evidence:
      - apps/web/src/marketData.ts
  - decision: Draw the price chart with Chart.js (`chart.js` ^4.4.9) used directly, with no React wrapper library.
    rationale: The prototype uses Chart.js on `--color-viz-1`, and a direct wrapper avoids a second dependency. Tests stub the module since jsdom has no canvas.
    alternatives:
      - Inline SVG polyline (no dependency, but departs from the design)
      - react-chartjs-2 (an extra package)
    durable: true
    scope: web
    status: proposed
    evidence:
      - apps/web/src/dashboard/PriceChart.tsx
      - apps/web/package.json
  - decision: Keep the search field uncontrolled and decorative, since typing changes nothing.
    rationale: AC 23 and the design say typing does not alter the list. Filtering and adding by symbol are not in this story.
    alternatives:
      - Live filter the watchlist (contradicts AC 23)
    durable: false
    scope: web
    status: proposed
    evidence:
      - apps/web/src/dashboard/Dashboard.tsx
open_questions: []
estimated_points: 5
package_dependencies:
  - name: chart.js
    version: ^4.4.9
    ecosystem: npm
    rationale: The price panel's line chart (the prototype pins chartjs@4.4.9); AC 12 requires the chart to show 52 points for 1Y.
    component_id: comp_web_app
notes: |
  ### Data & rollout

  None — the web app only adds a screen with static sample data; there is no schema, stored data, migration, env var or provisioning. Deploy normally; roll back by reverting the commit.

  Design loading: today `apps/web/src/index.css` has only `@import "tailwindcss";` (line 1) and `main.tsx` imports it (line 3), so tokens are not loaded; the first scope item adds the imports of `apps/web/design/tokens.css` and `prototype-utils.css`. Component classes (`.chip`, `.skeleton`, `.empty-state`, `.alert-*`, `.badge-*`, `.stat`, `.table`, `.list-row`, `.breadcrumb`, `.toolbar`) are defined in `prototype-utils.css` (confirmed by grep). The design pack's `.btn-icon`-style rules were not needed.

  Chart.js reads colours from the tokens at runtime (`getComputedStyle(document.documentElement).getPropertyValue('--color-viz-1')`) so dark mode follows the tokens; no colour literal appears in the code.

  ```mermaid
  flowchart TD
    main[main.tsx] --> App[App.tsx]
    main --> css[index.css]
    css --> tok[design/tokens.css]
    css --> util[design/prototype-utils.css]
    App --> Dash[dashboard/Dashboard.tsx]
    Dash --> Data[marketData.ts]
    Dash --> WL[Watchlist.tsx]
    Dash --> PP[PricePanel.tsx]
    PP --> PC[PriceChart.tsx]
    Dash --> SP[SidePanels.tsx]
    Dash --> ST[states.tsx]
    classDef touched fill:#f96,color:#000
    class App,css,Dash,Data,WL,PP,PC,SP,ST touched
  ```
review_focus: |
  IN scope: the web app's dashboard screen and its four states, built to the approved prototype with tokens only, and sample data behind an async fetch seam. OUT: any API, database or worker change, the app shell and navigation, and real symbol search or add (AC 22 and 23 deliberately do nothing). Riskiest areas are the sort and filter logic (Increase is `>= 0`, Decrease is `< 0`), the U+2212 minus sign in the badge text, and the Chart.js stub in jsdom tests. Static data is deliberate under AC 17.
