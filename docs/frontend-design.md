# Frontend Design Guide

> The current UI is the source of truth. This guide explains the system behind it so new screens look like they were always there. Read it before changing anything under `client/`.

## Design thesis

Restroom Radar is an **as-built drawing** of a campus: drafting paper, graphite linework, ruled title blocks, and monospace annotations for the things a person checks at the door. It is a wayfinding record, not a SaaS dashboard.

Five rules from the As-Built revision:

1. **Keep the structure.** Navigation, routes, flows, and data stay put. Redesign the sheet, not the building.
2. **Draft the components.** Cards are ruled panels with square corners. Page headers are title blocks. Dividers use a small line-weight scale.
3. **Redline only problems.** Red is reserved for closures, faults, and reports. It is never a brand or action accent.
4. **Annotate real data.** Room codes, floors, counts, and statuses use monospace labels. Missing information reads `Unknown` (or `—` while loading); never invent a value.
5. **Speed comes first.** No drafting detail may slow someone looking for the nearest open restroom.

Not this: rounded cards, pills, gradients, glassmorphism, blurred shadows, floating navbars, or decorative CAD kitsch that adds no information.

## Non-negotiables

- Use tokens from `client/src/assets/styles/main.css`. No raw hex in component CSS except the documented fixed values.
- Display type is Barlow Condensed; body/UI is Overpass; annotations, room codes, floors, counts, statuses, and labels are IBM Plex Mono. No fourth font.
- Corners are square: `--radius: 0px`. No circles except icon glyphs and data dots.
- Line weights come from the scale: `--line-hair` (1px), `--line-mid` (2px), `--line-heavy` (4px).
- Shadows are hard and offset, used sparingly on framed sheets and primary actions. No blurred drop shadows.
- Max content width is 76rem; gutters are `clamp(1rem, 4vw, 2rem)`.
- Building colors are fixed data, not decoration. Use `BUILDING_META[building].color` through a `--building` custom property, and keep it to small data marks and edge stripes.
- Every interactive element has a visible `:focus-visible` ring.
- Light and dark both work from `light-dark()` tokens, not separate palettes.
- Use `lucide-react` icons. Decorative icons get `aria-hidden="true"`.
- Headings and body copy use sentence case. Small mono data labels use uppercase with tracking; do not uppercase headings or prose.
- Page titles stay short: `Restroom Radar`, `Directory`, `About`, `Contact`.
- If a missing field is shown, render `Unknown`; do not guess. Loading placeholders use `—` or a skeleton.

## Tokens

### Typography

| Token | Value | Use |
|---|---|---|
| `--font-display` | `"Barlow Condensed", "Arial Narrow", sans-serif` | h1–h6, card titles, display numbers |
| `--font-body` | `"Overpass", "Helvetica Neue", Arial, sans-serif` | body copy, controls, navigation words |
| `--font-mono` | `"IBM Plex Mono", "SFMono-Regular", Consolas, monospace` | room codes, floors, metadata, counts, statuses, annotations |

Loaded in `main.css` via Google Fonts: Barlow Condensed 500/600/700/800, IBM Plex Mono 400/500/600, Overpass 400/500/600/700.

Rules:

- Headings are `font-weight: 700`, `line-height: 1` or tighter (hero `0.84`, title block `0.86`).
- Body copy is `line-height: 1.55–1.7`; ledes are `1rem–1.0625rem`, body `0.9375–0.9875rem`.
- Numeric data uses `font-variant-numeric: tabular-nums` in `--font-mono`.
- Mono annotation labels are `0.625–0.8125rem`, often uppercase with `0.04–0.08em` tracking.
- Don't use font sizes below `0.5625rem` (9px). Most annotations settle at `0.625rem` (10px) or `0.6875rem` (11px).

Current type scale:

| Role | Size | Notes |
|---|---|---|
| Home headline | `clamp(3.8rem, 8.5vw, 7.5rem)` | 3 lines, line-height 0.84 |
| Title block h1 | `clamp(3rem, 6.5vw, 5.75rem)` | max 18ch, line-height 0.86 |
| Section h2 | `clamp(2.25rem, 4vw, 3.25rem)` | line-height 0.95 |
| Card title | `1.4rem` | line-height 1.05 |
| Panel title | `1.35–2.125rem` | line-height 1–1.05 |
| Body / lede | `0.9375–1.0625rem` | line-height 1.55–1.7 |
| Mono data / labels | `0.625–0.875rem` | tabular numbers |

### Color

Light/dark pairs are declared with `light-dark()` in `:root`. The `data-theme` attribute forces a mode; without it, the OS decides.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--tile` | `#f0efe9` | `#0d1519` | drafting-paper ground |
| `--plate` | `#fbfaf5` | `#142026` | sheets, cards, panels, inputs |
| `--plate-2` | `#e5e7e2` | `#1c2c33` | header strips, hover fills, subtle chips |
| `--ink` | `#15242c` | `#e7ecea` | primary text and strong borders |
| `--muted` | `#56666d` | `#a2b0b4` | annotations and secondary copy |
| `--line` | `#c1cac9` | `#2c3d45` | hairline rules and internal grid |
| `--line-strong` | `#15242c` | `#dbe5e2` | structural borders and heavy rules |
| `--accent` | `#1b5c82` | `#78b7db` | links, active nav, icons, score plaques |
| `--accent-strong` | `#0f4566` | `#a4d2ef` | accent hover |
| `--on-accent` | `#f7f5ee` | `#0c1a20` | text on accent |
| `--fault` | `#b03a2e` | `#ef7a6b` | closures, faults, reports only |
| `--fault-soft` | `#f3e2dd` | `#3a211d` | fault/report wash |
| `--panel` | `#12262f` | `#091216` | footer and quick-find board |
| `--panel-2` | `#1a343f` | `#0f1d23` | dark panel variant |
| `--on-panel` | `#edf2f1` | `#edf2f1` | text on panel |
| `--on-panel-muted` | `#a5b6bb` | `#a5b6bb` | muted text on panel |
| `--focus` | `#1b5c82` | `#7cc0e6` | focus ring |

Building colors (fixed, from the campus map legend):

| Building | Color | Label |
|---|---|---|
| Main | `#a6192e` | Main Building |
| North | `#2b5b84` | North Building |
| South | `#8c5e00` | South Building |
| West | `#2f6b4f` | West Building |

Rules:

- Blueprint blue `--accent` is the only interactive/accent hue. `--fault` is never used for buttons, active navigation, scores, or decoration.
- Building colors appear as small data marks: a code square in the quick-find index, a 4px edge stripe on a card, a pill dot, meter fills, and the selected building chip.
- Use `color-mix(in srgb, var(--ink) 5.5%, transparent)` for minor grid lines and `... 9%` for major grid lines.
- `#fff` is allowed on a building-color mark or pill, and on checked toggle thumbs. Everything else goes through tokens.
- Never use pure black `#000` or pure white `#fff` as page text or background.
- Dark mode is a token swap, not a separate design. If a new component looks wrong in dark mode, fix the token usage.

### Space, line weights, elevation

```css
--space-xs: 0.25rem;
--space-sm: 0.5rem;
--space-md: 1rem;
--space-lg: 1.5rem;

--radius: 0px;
--line-hair: 1px;
--line-mid: 2px;
--line-heavy: 4px;
--shadow-hard: 3px 3px 0 var(--line);
```

- Framed sheets use `1px solid var(--line-strong)`, a heavy top rule, and a hard `4px 4px 0 var(--line)` shadow.
- Panels and cards use a 1px strong border; title borders are 2px; section heads use a 2px top rule; panels use a 3–4px top rule.
- Internal rules are 1px `--line`; structural rules are 1px `--line-strong`; major section breaks are 2px `--line-strong`.
- Component padding: `0.85rem` (cards), `1.15–1.25rem` (panels), `clamp(2rem, 5vw, 3.5rem)` (empty states).
- Section gaps: `1–1.5rem` inside panels; `clamp(2rem, 5vw, 5rem)` between major columns.

### Background

```css
body {
	background-color: var(--tile);
	background-image:
		linear-gradient(to right, var(--grid-line-major) 1px, transparent 1px),
		linear-gradient(to bottom, var(--grid-line-major) 1px, transparent 1px),
		linear-gradient(to right, var(--grid-line) 1px, transparent 1px),
		linear-gradient(to bottom, var(--grid-line) 1px, transparent 1px);
	background-size:
		240px 240px,
		240px 240px,
		48px 48px,
		48px 48px;
}
```

The grid is a quiet drafting-paper texture: a 48px minor grid and 240px major grid. Don't add gradients or images on top.

## Layout

- Shell: `max-width: 76rem; margin-inline: auto; padding-inline: clamp(1rem, 4vw, 2rem)`.
- Page title blocks sit at the top of each page with `padding-top: clamp(1.75rem, 4vw, 3.5rem)`.
- Sticky elements sit below the 4.5rem top bar: `top: calc(4.5rem + 1.5rem)`.
- Two-column pages (`about`, `contact`): `minmax(0, 1.5fr) minmax(17rem, 0.7fr)`, gap `clamp(2rem, 5vw, 5rem)`.
- Directory: sidebar `18rem` plus fluid results; card grid `repeat(auto-fill, minmax(17.25rem, 1fr))`.

Breakpoints (max-width):

| Breakpoint | Behavior |
|---|---|
| `70rem` | home hero sheet stacks; quick-find drops below the cover copy |
| `63.999rem` | top-bar nav collapses to hamburger; filter sidebar hides, mobile FAB appears |
| `62rem` | about/contact layout stacks; title block meta drops below title; facts panel becomes static |
| `60rem` | footer goes 2 columns; dimension grid goes 2 columns |
| `48rem` | shortlist goes 1 column |
| `40rem` | directory grid goes 1 column |
| `36rem` | home headline shrinks; dimension grid goes 1 column; footer goes 1 column; title strip drops the center label |

## Components

### Top bar

- Sticky, 4.5rem tall, 2px ink top border, 1px strong bottom border, solid `--tile` background (no blur).
- Logo: 2.125rem blueprint square with a Radar icon, wordmark in Barlow 1.375rem, place/sheet label in 10px mono: `Mapúa Intramuros · RR–01`.
- Desktop nav: mono 11px/500 uppercase, numbered index `01`, `02`, `03` in `--accent`. Active is ink with a 2px `--accent` bottom border and `aria-current="page"`.
- Right side: a 2.5rem square theme toggle (Moon in light, Sun in dark) and a 2.5rem hamburger (mobile only). The theme label describes the action.
- Mobile: dropdown panel under the bar, `--plate` background, 2px strong bottom border. Active item gets a 4px accent left border and an 8% accent tint. Backdrop is `oklch(0 0 0 / 0.45)`.

### Title block (page header)

Shared component: `client/src/components/TitleBlock.tsx`.

- Top strip: drawing id (`RR–02`), `Mapúa Intramuros · As-built`, and `Sheet 02 / 04` in 11px mono uppercase.
- Main cell: `h1` in Barlow, max 18ch, plus muted lede max 40rem.
- Right cells: 2×2 stat grid with mono labels and values (real page data only—counts, scale, report channel). Do not invent statuses.
- Frame: 1px strong border, 4px heavy top border, hard offset line shadow. On ≤62rem, title and meta stack; on ≤36rem the strip drops the center label.
- Do not center page headers and do not add decorative eyebrow copy. The strip exists to carry real sheet metadata.

### Buttons and links

Primary:

```css
padding: 0.8–0.9rem 1–1.15rem;
border: 1px solid var(--ink);
border-radius: 0;
background: var(--ink);
color: var(--plate);
font-weight: 700;
box-shadow: 4px 4px 0 var(--accent);
```

Hover: `--accent` fill/text. Focus: 2px `--focus` with a 3px offset.

Secondary/text:

- 2px bottom border (`--accent` or `--line-strong`); hover turns `--accent`.
- Use `ArrowRight`/`ArrowUpRight` at 1rem; arrows may translate 3px on hover.
- Icon buttons: 2–2.5rem square, 1px `--line-strong`, transparent, hover `--plate-2`. Top-bar controls are 2.5rem.
- Never: pill-shaped buttons, gradient buttons, blurred shadows, red primary actions, or icon-only buttons without an `aria-label`.

### Restroom card (ruled plate)

Anatomy:

1. Top strip (`--plate-2`): 4px `--building` left edge, mono room code left, mono `Short, floor N` right, 2px strong bottom rule.
2. Body (`--plate`): name, gender + PWD meta in mono, blueprint score plaque or `New` chip.
3. Five dimension rows: mono label (5.35rem), segmented meter track (0.375rem, building tint with 5 segments), mono score (1.5rem, tabular).
4. Tags as square outlined mono chips.
5. Footer: mono uppercase stall count and review count, separated by a top rule.

Rules:

- Card border 1px `--line-strong`, radius 0, no default shadow.
- Score plaque: `--accent` fill, `--on-accent` text, 1px accent border, square. 💩 + one-decimal score + `/5`.
- No ratings: show `New` and `No student ratings yet.` Never show a zero.
- The building color is the only data color in the card besides `--accent`. Don't add per-card accent colors.

### Filters

- Sidebar: 18rem, sticky, 1px `--line-strong`, 4px ink top border, `--plate` background, 1.15rem padding. Hidden below 64rem; mobile FAB opens the drawer.
- Section labels: mono 10px/500 uppercase, muted.
- Pills: square 1px `--line` border, `0.3rem 0.5rem` padding, mono 11px. Selected = ink fill + plate text. Building pills use the building color when selected and keep a 0.45rem square dot.
- Counts: tiny 10px mono badge inside the pill, 8% ink tint.
- Search: 2.5rem tall, 1px strong border, search icon in `--accent`, suggestions in a plate panel with a hard `3px 3px 0 var(--line)` shadow.
- Range: 0.4rem track (0.6rem in the drawer), accent fill, square 1rem thumb with 2px ink border; drawer thumb is 1.5rem.
- PWD toggle: 2.25×1.25rem, square thumb. Checked = accent fill.
- Reset: full-width outlined button, disabled at 40% opacity.
- Mobile: FAB bottom-right, ink background, accent hard shadow. Drawer from the left, `min(23rem, 90vw)`, 180ms slide, disabled under reduced motion.

### Tags, pills, badges

- Tags are outlined, muted, 10px mono, square.
- Count badges are small and tinted, never saturated.
- Status words (`New`) are outlined mono chips on `--plate-2`, not colored badges.
- Do not use rounded-full pills.

### Empty and loading states

- Empty: plate panel, 1px strong border, 4px accent left border, 2.5rem icon tile, 2rem display title, muted text, outlined reset button.
- Loading: `--plate-2` blocks with a 1.4s shimmer, square corners. Card skeletons mirror the real card dimensions.
- Filtering: keep current cards in place and dim to 55% for 150ms; don't swap to skeletons on every keystroke.
- Respect `prefers-reduced-motion: reduce` (disable shimmer and drawer animation).

### Footer

- 4px ink top border, `--panel` background, `--on-panel` text.
- Top revision strip: 10px mono uppercase with site, restroom count, review count, and `Rev B`, separated by 18% on-panel rule.
- 4-column grid `1.6fr repeat(3, 1fr)`, max 76rem.
- Column headings: 10px mono/500 uppercase, `--accent`.
- Links: `--on-panel`, transparent 1px bottom border; hover accent. Focus ring accent.
- Bottom row: 10px mono uppercase, muted, top rule at 18% on-panel.

### Ratings

- Scale 1–5 in 0.5 steps.
- Overall: 💩 + `toFixed(1)` + `/5`; `role="img"` with `aria-label="Rated X.X out of 5"`.
- Dimensions: five rows in fixed order: Cleanliness, Smell, Privacy, Comfort, Accessibility.
- Meters: width = `rating / 5 * 100%` via `--score`; fill uses the building color; track is segmented into five equal cells.
- No ratings = `New`, not 0.

## Interaction and motion

- Transitions: 0.12–0.18s ease, only color, background, border, opacity, or transform.
- Hover is a small shift in fill or border, never a scale-up.
- Focus is always a 2px ring: `outline: 2px solid var(--focus); outline-offset: 2–4px`.
- Disabled: 40% opacity, default cursor, no hover.
- `prefers-reduced-motion: reduce` disables smooth scrolling, drawer animation, and shimmer.
- Do not animate layout properties (width, height, top, left) or add parallax.

## Accessibility

- One `h1` per page; sections use `h2`/`h3` in order.
- Use semantic landmarks: `header`, `nav`, `main`, `aside`, `footer`.
- Decorative icons: `aria-hidden="true"`. Icon-only controls: `aria-label`.
- Active nav: `aria-current="page"`. Toggle buttons: `aria-pressed`. Menus: `aria-expanded` + `aria-controls`.
- Rating visuals need a text alternative; don't rely on 💩 alone.
- Keep body text at `--ink` on `--plate`/`--tile`; muted text is for secondary copy only.
- Top-bar icon buttons are 2.5rem; mobile controls get larger thumbs. Prefer 2.5rem on touch surfaces.
- Keyboard: Escape closes menus and drawers; focus returns to the trigger. No focus traps outside open dialogs.

## Content voice

- Plain, specific, campus-grounded. Write like a student giving directions, not a marketing team.
- Short sentences. Concrete nouns: building, floor, stall, door, bidet, soap.
- A little dry humor is allowed ("More poop is better", "what you're walking into"). Don't force it.
- Sentence case for headings, labels, and buttons. No exclamation marks.
- Page titles are short: `Restroom Radar`, `Directory`, `About`, `Contact`.
- Numbers: one decimal for ratings (`4.5`), integers for counts, `1–5` for the scale.
- Empty states explain the next action, not just "No results."
- Missing information reads `Unknown`; never guess a field to fill a layout.

## Implementation conventions

- Styles live in `client/src/assets/styles/*.module.css`, grouped by feature or page. Reuse the existing module when a component belongs to that surface (for example, `DimensionRatings` uses `restroomCard.module.css`).
- Class names are camelCase (`cardBody`, `plateTop`); module classes are referenced through `styles`.
- Global tokens and resets live in `main.css` only. Don't add page-specific globals.
- Inline `style` is only for CSS custom properties: `--building`, `--score`, `--fill`.
- Use `BUILDING_META` for building labels and colors; don't duplicate hex values.
- Use `GENDER_LABELS`, `TAG_LABELS`, and `DIMENSION_LABELS` from `features/restrooms/types.ts` for UI copy.
- Icons come from `lucide-react`; sizes are 0.8–1.25rem depending on context.
- Prefer borders, rules, and spacing over nested cards. Avoid card-inside-card.
- No new dependencies for layout or styling. CSS Modules plus tokens are the system.

## Before you ship

- [ ] Does it use only the tokens above (no raw hex, no new font, no new radius)?
- [ ] Does it work in light and dark mode?
- [ ] Is the focus ring visible on every interactive element?
- [ ] Does it hold at 390px, 820px, and 1440px?
- [ ] Are icons `aria-hidden` and icon-only buttons labelled?
- [ ] Are headings sentence case and in order?
- [ ] Does each line, label, and title-block cell carry real information?
- [ ] Is red limited to closures, faults, and reports?
- [ ] Did you avoid rounded cards, blurred shadows, gradients, and pill buttons?
- [ ] If you added a pattern, did you update this guide?

## File map

| Area | File |
|---|---|
| Tokens, fonts, reset, background | `client/src/assets/styles/main.css` |
| Title block | `client/src/components/TitleBlock.tsx`, `client/src/assets/styles/titleBlock.module.css` |
| Top bar | `client/src/components/TopBar.tsx`, `client/src/assets/styles/TopBar.module.css` |
| Footer | `client/src/components/SiteFooter.tsx`, `client/src/assets/styles/footer.module.css` |
| Home | `client/src/routes/index.tsx`, `client/src/assets/styles/index.module.css` |
| Directory | `client/src/routes/directory.tsx`, `client/src/assets/styles/directory.module.css` |
| Filter panel | `client/src/features/restrooms/directory/components/FilterPanel.tsx`, `client/src/assets/styles/filterSidebar.module.css` |
| Restroom card | `client/src/features/restrooms/directory/components/RestroomCard.tsx`, `client/src/assets/styles/restroomCard.module.css` |
| About / contact | `client/src/routes/about.tsx`, `client/src/routes/contact.tsx`, `client/src/assets/styles/page.module.css` |
| Skeletons | `client/src/features/restrooms/directory/components/Skeletons.tsx`, `client/src/assets/styles/skeleton.module.css` |
| Building metadata | `client/src/features/restrooms/buildingMeta.ts` |
