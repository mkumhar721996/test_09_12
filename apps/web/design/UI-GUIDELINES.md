# UI guidelines

These rules are generated from this system's design choices (direction **calm**,
palette **Ocean**); they hold for every screen. Tokens are referred to by name; their values
live in `tokens.css`.

## Colour

- Every colour is a semantic token: surfaces (`--color-bg`, `--color-surface`,
  `--color-surface-subtle`), text (`--color-fg`, `--color-fg-muted`, `--color-fg-faint`), the brand
  (`--color-primary`, with `--color-on-primary` on it), borders and the status roles. A literal
  colour in a screen breaks dark mode, which swaps only the tokens.
- Status is a role, never a hue: success, warning, danger and info each come as a strong colour, a
  text colour and a soft fill (`--color-danger`, `--color-danger-text`, `--color-danger-soft`).
  Status text goes on its own soft fill, the pairing that is contrast-checked.
- Light and dark are both supported: `tokens.css` follows the system setting and
  `[data-theme="light"]` / `[data-theme="dark"]` pin one. Test a screen in both.
- Charts use `--color-viz-1` to `--color-viz-6` in order, with `--color-on-viz-n` for a label on a
  series; a sixth series is the limit, beyond it group the rest as "Other".

## Typography

- Headings use Inter, body copy Inter, code and ids JetBrains Mono (`--font-family-heading`,
  `--font-family-body`, `--font-family-mono`). The fonts are vendored under `fonts/`; until the
  files are added the declared fallback stack renders.
- Sizes come from the eight-step scale `--font-size-xs` to `--font-size-4xl`: page titles
  `--font-size-3xl`, section headings `--font-size-2xl` or `--font-size-xl`, body `--font-size-md`,
  captions `--font-size-sm`. Skip no more than one step between a title and the text under it.
- Weights are `--font-weight-regular` for text, `--font-weight-medium` for labels and
  `--font-weight-heading` for headings; line height is `--line-height-normal` for text and
  `--line-height-tight` for headings.

## Icons

The icon set is **Outline** (Lucide-style, round caps. The default), drawn at 20px with a 2px stroke: sizes come from `--icon-size-sm`, `--icon-size-md` and `--icon-size-lg`, never a literal.

- Draw an icon with `<svg class="icon"><use href="#i-name"/></svg>` from the sprite in `icons.svg`; it takes the colour of the text around it, so an icon is never given a colour of its own.
- The starter glyphs are `home`, `kanban`, `check`, `cal`, `user`, `users`, `bell`, `search`, `sliders`, `plus`, `filter`, `flag`, `clock`, `tag`, `msg`, `trash`. A screen that needs another asks for a design-system change; it does not draw one-off icons or use emoji.
- An icon-only control (`.btn-icon`) carries an `aria-label` and a tooltip, and only a conventional glyph (search, plus, close, settings) stands without a visible label.
- A decorative icon next to text is `aria-hidden`; a status is never shown by an icon alone, it is paired with text or a `.badge`.
- Licence: Glyph geometry authored for bnts-arc. Style follows Lucide (ISC); no Lucide paths are copied.

## Layout kit

- The shell is **sidebar app shell** (left navigation, header, content); `app-shell.html` is the
  frame and a screen designs only the content inside it. A screen never restyles the shell.
- A screen picks one page template from `layout-templates.html` (this system's default is
  **dashboard grid**: stat cards over a main chart and a side panel), chooses its columns and states, and stays inside
  it. A needed new template is a design-system change, reviewed once.
- Widths and rhythm come from tokens: `.container` follows `--container-sm` to `--container-xl`,
  the page edge is `--page-gutter`, vertical sections sit `--section-gap` apart and related items
  `--density-gap`. Content never grows past `--container-xl`.
- Spacing uses `--space-1` to `--space-10` only. Breakpoints are `--breakpoint-sm` to
  `--breakpoint-xl` (documented values: a media query cannot read a custom property); the shell
  collapses its navigation below 820px behind a menu button.
- Compose pages from the page kit (`.page`, `.page-header`, `.toolbar`, `.page-body`) and the
  layout helpers (`.stack`, `.cluster`, `.grid`, `.split`); do not write a screen's own flex or
  grid rules where one of these does the job.

## Density

- The density is **comfortable** (36 px controls, 44 px rows): controls take `--control-height-md`, table and list rows take `--density-row-height`, cards and panels pad with `--density-padding` and sit `--density-gap` apart. Pick sizes (`.btn-sm`, `.btn-lg`) for hierarchy, never to fix a layout, so the density stays one decision.

## Motion

- Motion is **subtle**: transitions use `--motion-duration-fast`, `--motion-duration-base` or `--motion-duration-slow` with `--motion-easing-standard`, and only on colour, shadow and position. Every animation is switched off under `prefers-reduced-motion`, so none carries information on its own.

## Accessibility

- Text and its background meet WCAG AA in both modes (4.5:1 for text, 3:1 for graphics and the
  focus ring): the pairs above are checked when the system is generated, so use a token pair as
  named and do not tint text or surfaces by hand.
- Focus is always visible: `:focus-visible` draws a ring of `--focus-ring-width` in
  `--color-primary`; do not remove it. A touch target is at least `--control-height-md` tall
  except in dense tables, where the whole row is the target.
- Information never rests on colour alone: a status pairs its colour with text or an icon, and an
  error message sits next to the field that caused it (`.field-error`).

## Content voice

- Plain, reassuring sentences. Say what happened and what to do next; no exclamation marks.
- Sentence case for headings, buttons and labels. A button says the action ("Save changes",
  "Create board"), never "OK" or "Submit"; a destructive one names what goes ("Delete 3 items").
- An empty state says what belongs here and offers the one action that fills it; an error says
  what went wrong in the person's terms and what to try, and never blames them.

<!-- arc:additions (everything below this line is kept on regeneration) -->

## Product navigation and sections

These sections match the sidebar in `app-shell.html` (`data-nav-key` in brackets); a screen belongs to exactly one.

- **Overview** [`overview`, icon `home`]: the dashboard grid, the landing page after sign-in; it summarises and links out, because work happens in Boards and My tasks.
- **Boards** [`boards`, icon `kanban`]: the board list and each board's `.kanban` view; boards are the product's main object, so they come before personal views.
- **My tasks** [`my-tasks`, icon `check`]: the signed-in person's assigned work across all boards, as `.list-row` or `.table` rows; it answers "what do I do next" without opening a board.
- **Settings** [`settings`, icon `sliders`]: account, team and notification preferences, kept last because it is visited least.
- Search and Alerts live in the header as `.btn-icon` controls, not in the sidebar, so the sidebar stays at four items. A new top-level section is a shell change, so it is not added from a screen.
- The shell's header carries the one `<h1>` (the product name), so a page always has a level-one heading; a screen titles itself with one `<h2 class="page-title">` (`--font-size-3xl`) inside `<main class="app-content">` and never adds a second `<h1>`, because two level-one headings blur the page outline.
- Pages inside a section show a `.breadcrumb` starting at the section name, so the current place is always named even though the sidebar highlights only the section (`aria-current="page"`).
- The shell's menu button references `#i-menu`, which is not in the `icons.svg` starter glyphs; request that glyph as a design-system change rather than drawing one in a screen.

## Imagery and illustration

- The product is data-first: screens carry no photography, because task and board content is the visual interest and photos compete with status colour.
- Illustration is limited to empty states, one per `.empty-state`, drawn as a simple outline in `--color-fg-faint` and `--color-primary-soft` to match the Outline icon set; never decorative elsewhere.
- Illustrations are 160px wide at most, centred over the heading, and carry `alt=""` since the text beneath says the same thing.
- Avatars use `.avatar`: a person's photo at a 1:1 ratio with `object-fit: cover` (as `.avatar img` does), falling back to initials (up to two letters, `--font-weight-semibold`) on `--color-primary-soft` when there is no photo, so a missing image never leaves a blank circle.
- An avatar is always circular (`--radius-full`) and one size per surface (`--control-height-md` by default), because mixed sizes in a row read as mixed importance.
- Any user-uploaded image (board covers, attachments) is shown at 16:9 in a `--radius-card` frame with `object-fit: cover`, so a grid of them stays aligned; a thumbnail in a row is 1:1.
- Image placeholders while loading use `.skeleton` at the final aspect ratio, so the layout does not jump when the image arrives.
- A failed image shows `--color-surface-subtle` with the `tag` or `msg` glyph only if it names the content type, and always the file name as text, so the person can tell what is missing.

## Brand wording

- The product name is written "Product" in the shell until a final name is set; always use the name as one word with a capital, never in all caps or abbreviated, so it reads the same everywhere.
- Use the product's own nouns: **board** (not "project" or "kanban"), **task** (not "ticket" or "card"), **column** for a board's stages, and **assignee** for the person responsible; one word per concept, because the labels in the sidebar and icons already teach these.
- Speak to the person as "you" and "your tasks"; refer to a teammate by name, never "the user", so the product feels like a shared workspace.
- Navigation labels match the sidebar exactly: "Overview", "Boards", "My tasks", "Settings"; a page title repeats its section or names the object (a board's name), so title and nav never disagree.

## Product content voice

- Stay calm about deadlines: say "Due tomorrow" or "3 days overdue", never "URGENT" or "LATE!", in step with the calm direction and the no-exclamation rule above.
- Confirmations are short and past tense in a `.toast`: "Task moved to Done", "Board created"; they say what changed, so no one has to check.
- Empty states name the object and its first action: "No tasks assigned to you. Tasks you are given on a board appear here." with one `.btn-primary` such as "Go to boards"; a new board's first column prompt is "Add a task".
- Counts and dates are specific and plain: "12 tasks", "Due 14 Mar", `--font-family-mono` only for ids such as `TASK-142`, so data is exact and ids are easy to copy.
- Destructive confirmations name the object and what is lost: "Delete board 'Roadmap'? Its 24 tasks will be deleted too." with a "Delete board" `.btn-danger` and a "Keep board" secondary, so the safe choice is never ambiguous.

## Standard controls

- Every button, text input, select and textarea is the design system's own control: `.btn` (with `.btn-primary`, `.btn-secondary`, `.btn-ghost` or `.btn-danger`), `.input`, `.select` and `.textarea`, so states, focus ring and density come from tokens in one place.
- A bare native `<button>`, `<input>`, `<select>` or `<textarea>` with no class is unstyled by the system and drifts from the rest of the product; give it the class, wrapped in a `.field` when it has a label, hint or error.
- Variants follow the job: one `.btn-primary` per view for the main action, `.btn-secondary` for the alternative, `.btn-ghost` for low-emphasis actions, `.btn-danger` for deletion, because one clear primary keeps the next step obvious.
- Existing screens and the reference pages in `design/` still contain native controls without these classes; they are reviewed one by one, so new work uses the classes and does not copy the old markup.
