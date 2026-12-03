# DESIGN.md: IMDb Wrapped

Derived from the shipped code (Dec 2026). Product context: PRODUCT.md.
Surface contract for Story mode: `.impeccable/surfaces/src-components-story-storyview-js.md`.

## World

A dark screening room. The user's own posters carry the colour; the interface stays near-black and quiet. Gold is the projector light: it marks only what matters most.

- Mode: Experience for Story mode (artwork leads), Read for the Full report (a short details page, one left-aligned 880px column).
- The share card is the finish line: every surface ends in Save card / Post.

## Colour

| Role | Value | Use |
|---|---|---|
| Ground (story, cards) | `#121212` | Story stage, share card, share bar |
| Page | `#1a1a1a` → `#2d2d2d` diagonal | App background |
| Surface | `rgba(255,255,255,0.04)` | Cards (stat, comparison, decade, list rows, charts) |
| Line | `rgba(255,255,255,0.08)` | Card borders |
| Ink | `#f4f4f4` | Headings, values, primary text |
| Muted | `#b8b8b8` / `#a8a8a8` | Labels, helper text (≥5:1 on surfaces) |
| Gold | `#ffd700` | Hero numbers, ranks, role name, IMDb verdict number, chart bars, primary buttons, links, focus rings |
| Danger | `#ff8a8a` | Destructive confirm ("Discard") |

Rules:
- Gold is never a tint, gradient, background wash or heading colour. If two gold things compete, one becomes ink.
- Text on artwork gets a dark text-shadow, never a coloured box.
- No gradient text. No side-stripe borders.

## Type

Archivo, self-hosted from `@fontsource-variable/archivo` (no request to Google). One family, two faces (`src/fonts.css`):

- `--font-text`: 'Archivo Variable' at normal width. Body, labels, UI.
- `--font-display`: 'Archivo Expanded', the same file pinned to 125% width. Headlines and hero numbers. It is a separate family because html2canvas ignores `font-stretch`; this keeps share-card PNGs expanded. Utility class: `.display`.

| Role | Face | Size | Weight |
|---|---|---|---|
| Wordmark h1 | display, CAPS, `0.02em` | 2rem (1.15rem on phones in the report) | 800 |
| Role headline | display; role name in CAPS, gold | `clamp(1.8rem, 5vw, 3rem)` | 800 |
| Story headline | display | `clamp(1.35rem, 5.2vw, 2.1rem)` | 800 |
| Report figures | display | `clamp(2.4rem, 6vw, 3.4rem)` | 800 |
| Section title h2 | display | 1.5rem (1.25rem ≤768px) | 800 |
| Block heading h3 | text, grey | 0.95rem | 600 |
| Body | text | 0.95–1rem, line-height 1.5 | 400 |

British English in all copy: films, series, favourite. Caps only on the wordmark and the role name. Labels are sentence case. Numbers use `tabular-nums`.

## No emoji

No emoji anywhere in the UI or the data (roles, insights, labels, messages). The AI prompt forbids them and `parseInsights` strips any that come back.

## Shape and space

- Radii: 6px (wall tiles), 10px (buttons, posters), 12px (cards, toggles), 16px (story caption), 18px (share card posters).
- Report: open `.report-block` sections, 40px padding, split by a hairline (`rgba(255,255,255,0.08)`). No cards, no boxes.
- Report order: header, Your favourites (one row per type group with 5+ ratings), The numbers (titles, your average, IMDb average, deep cuts, hours), Genres and scores, Directors and decades, Your shows, Then and now, Patterns, downloads.
- Figures sit in one row (`.numbers`); pairs of charts or lists use `.report-pair` (two columns, stacking on phones); rankings use `.ranked` (gold number, name, grey count).
- Touch targets: 38–44px tall.

## Motion

- Ease: `cubic-bezier(0.16, 1, 0.3, 1)` (exponential out).
- Story spotlight move: 650ms transform; tile light-up 450ms opacity; caption 450ms rise.
- No bounce, no hover lift on static content. Hover changes colour or border only, and only on controls.
- Reduced motion: keyframe animations finish at once (index.css); the story wall fades instead of moving.

## Components

| Component | File | Notes |
|---|---|---|
| Story view | `components/story/StoryView.js` | Tilted poster wall (episodes placed last); beats from `utils/storyBeats.js`: open (with the type mix), number one film or series, number one of the other, genre, tens, show (5+ episodes), split, AI pattern, year against year (earlier year has 10+ titles), role, share; real titles in a centred block, dim repeats around them; tap/swipe/arrows/Back-Next; no timers |
| Share bar | `components/share/ShareBar.js` | Sticky in both views: year, Story/Feed toggle (`aria-pressed`), Save card, Post (phones with file share only) |
| Share card | `components/share/ShareCard.js` | Off-screen 1080×1920 (`share-card--story`, top 3) and 1080×1350 (`share-card--feed`, top 5); no CSS rotation (html2canvas ignores it) |
| Poster image | `components/PosterImage.js` | `prefer="rpdb"` (report top row: the ratings banner adds meaning) or `prefer="tmdb"` (Story wall, share card: clean art); falls back to the other source, then a title tile. `pending` shows an empty tile while TMDb loads |
| Patterns | `components/InsightsSection.js` | Numbered headline + one-line detail; AI or built-in, same `{headline, detail}` shape |
| Keys panel | `components/KeysPanel.js` | Upload screen, and in the report via the Keys drawer with "Use these keys" (re-runs insights and posters) |
| Favourites | `components/PosterWall.js` | `statsEngine.favouriteGroups`: one row per type group (`utils/titleTypes.js`: Films, Series, Episodes, Shorts, TV specials, Video games, Music videos, Podcasts) with 5+ ratings this year; up to 10 titles scored 8+, picked by score (ties to the newest rated), shown newest rated first. Five equal posters (a sideways-scrolling row on phones) with your score and date rated (IMDb's score is on the RPDb poster), then a list. No rank numbers anywhere posters show |
| Your shows | `StatsSection.js` | Episodes grouped by show (`showNameOf`: longest series title in the export, else text before the first ": "); 2+ episodes; text only |
| Then and now | `StatsSection.js` | `compareYears`: this year against the closest earlier year, as a two-column table (past muted, this year ink, header year gold); all-time count and busiest day below |
| Charts | `GenreChart.js`, `RatingChart.js` | Labelled lists; bars `aria-hidden`; one spoken sentence per bar |

## Naming

- Component-prefixed classes (`story-*`, `share-card-*`, `share-bar-*`, `keys-*`, `poster-*`). Modifiers use `--` (`share-card--feed`).
- Shared helpers live in `index.css`: `.section-title`, `.visually-hidden`.

## Accessibility floor

- One h1 (wordmark); h2 per section; h3 per block.
- Decorative emoji `aria-hidden`; none in headings.
- Focus ring: 2px gold, 2px offset, on every control.
- Destructive actions confirm inline (no browser dialogs); focus lands on the safe choice.
