# DESIGN.md: IMDb Wrapped

Derived from the shipped code (Dec 2026). Product context: PRODUCT.md.
Surface contract for Story mode: `.impeccable/surfaces/src-components-story-storyview-js.md`.

## World

A dark screening room. The user's own posters carry the colour; the interface stays near-black and quiet. Gold is the projector light: it marks only what matters most.

- Mode: Experience for Story mode (artwork leads), Read for the Full report.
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

System sans (`-apple-system, Segoe UI, Roboto`). One family.

| Role | Size | Weight |
|---|---|---|
| Story headline | `clamp(1.6rem, 6vw, 2.4rem)` | 800, `-0.02em` |
| Role headline (report) | `clamp(1.9rem, 5vw, 3rem)` | 800, `-0.02em` |
| Wordmark h1 | 2.6rem (1.4rem on phones in the report) | 800 |
| Section title h2 | 2.2rem (1.8rem ≤768px) | 700 |
| Block heading h3 | 1.3rem | 700 |
| Body | 0.95–1rem, line-height 1.5 | 400 |
| Label | 0.85–0.9rem, sentence case | 600 |

Numbers use `font-variant-numeric: tabular-nums`. No all-caps labels.

## Shape and space

- Radii: 6px (wall tiles), 10px (buttons, posters), 12px (cards, toggles), 16px (story caption), 18px (share card posters).
- Section rhythm: 48px between report blocks; 15–20px inside grids.
- Sections are not boxed; the cards inside them carry the grouping. Never nest a card in a card.
- Touch targets: 38–44px tall.

## Motion

- Ease: `cubic-bezier(0.16, 1, 0.3, 1)` (exponential out).
- Story spotlight move: 650ms transform; tile light-up 450ms opacity; caption 450ms rise.
- No bounce, no hover lift on static content. Hover changes colour or border only, and only on controls.
- Reduced motion: keyframe animations finish at once (index.css); the story wall fades instead of moving.

## Components

| Component | File | Notes |
|---|---|---|
| Story view | `components/story/StoryView.js` | Tilted poster wall; beats from `utils/storyBeats.js`; real titles in a centred block, dim repeats around them; tap/swipe/arrows/Back-Next; no timers |
| Share bar | `components/share/ShareBar.js` | Sticky in both views: year, Story/Feed toggle (`aria-pressed`), Save card, Post (phones with file share only) |
| Share card | `components/share/ShareCard.js` | Off-screen 1080×1920 (`share-card--story`, top 3) and 1080×1350 (`share-card--feed`, top 5); no CSS rotation (html2canvas ignores it) |
| Poster image | `components/PosterImage.js` | RPDb → TMDb → title tile, per poster |
| Keys panel | `components/KeysPanel.js` | Upload screen, and in the report via the Keys drawer with "Use these keys" (re-runs insights and posters) |
| Poster row | `components/PosterWall.js` | Centred; #1 larger |
| Charts | `GenreChart.js`, `RatingChart.js` | Labelled lists; bars `aria-hidden`; one spoken sentence per bar |

## Naming

- Component-prefixed classes (`story-*`, `share-card-*`, `share-bar-*`, `keys-*`, `poster-*`). Modifiers use `--` (`share-card--feed`).
- Shared helpers live in `index.css`: `.section-title`, `.visually-hidden`.

## Accessibility floor

- One h1 (wordmark); h2 per section; h3 per block.
- Decorative emoji `aria-hidden`; none in headings.
- Focus ring: 2px gold, 2px offset, on every control.
- Destructive actions confirm inline (no browser dialogs); focus lands on the safe choice.
