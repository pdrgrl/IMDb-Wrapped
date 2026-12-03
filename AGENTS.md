# IMDb Wrapped — agent notes

Client-only React 18 app (Create React App). The user uploads an IMDb ratings CSV. The app computes stats in the browser, shows a tap-through Story and a Full report, and makes share cards. AI insights and poster data are optional and use the user's own keys (BYOK).

Read `PRODUCT.md` for users, purpose and constraints. Read `DESIGN.md` before you change UI.

## Commands
- `npm start` — dev server on http://localhost:3000
- `npm test -- --watchAll=false` — run the Jest tests once
- `npm run build` — production build. On push to `main`, `.github/workflows/pages.yml` runs `npm ci`, the tests and the build with `CI=true` (lint warnings fail it), then deploys to GitHub Pages (https://pdrgrl.github.io/IMDb-Wrapped/). Keep `package-lock.json` committed and `"homepage": "."` in package.json (relative asset paths for the Pages subpath).

## Constraints
- No server. Everything runs in the browser. The CSV never leaves it.
- Every external key is the user's own (BYOK). Never add a build-time key or a key in `.env`.
- Keys are in sessionStorage by default, in localStorage only when the user ticks "Remember". Parsed ratings are in sessionStorage (`imdb-wrapped:ratings`) and are cleared on reset.
- Never log keys, raw AI responses or the CSV. Only aggregated stats go to an AI provider.

## State machines (change state only through these)
1. **Report lifecycle** — `src/state/wrappedMachine.js` (pure reducer, tested) and `src/hooks/useWrapped.js` (effects).
   - States: `idle` → `ready` | `error`. `RESET` returns to `idle` from any state.
   - `ready` holds two nested machines, `insights` and `media`. Each goes `loading` → `done`.
   - Every async request carries a `requestId`. The reducer drops stale results.
   - `useWrapped` returns `{ state, load, selectYear, rerun, reset }`. `rerun` re-fetches insights and media for the current year (for example, after new keys).
2. **CSV upload** — `src/components/CSVUpload.js`: `idle | reading | error`.
3. **Full-report export** — `src/components/ExportMenu.js`: `idle | exporting | done | failed`. Enabled when `isReportComplete(state)`.
4. **Share card** — `src/components/share/ShareBar.js`: `idle | working | saved | failed`.
5. **AI client** — `src/utils/insights.js`: per-provider rate limit and quota breaker. `generateInsights` never throws. It returns `{ items, source: 'ai' | 'fallback', reason }`.

## Map
| Area | Files |
|---|---|
| CSV parsing | `utils/csvParser.js` (papaparse, header aliases, BOM) |
| Stats | `utils/statsEngine.js`; role: `utils/characterRoles.js` |
| AI providers | `utils/aiProviders.js` (Gemini, Anthropic, OpenAI, Mistral), `utils/insights.js` |
| Posters and backdrops | `utils/media.js` (TMDb v3, RPDb), `components/PosterImage.js` (RPDb → TMDb → title tile) |
| Keys | `hooks/useKeys.js`, `components/KeysPanel.js` |
| Story mode | `components/story/StoryView.js`; beats: `utils/storyBeats.js` (pure, tested) |
| Share cards | `components/share/ShareCard.js` (off-screen 1080×1920 / 1080×1350), `components/share/ShareBar.js`, `utils/shareCard.js` |
| Full report | `components/WrappedReport.js` and its sections |
| PDF/PNG of the full report | `utils/exportUtils.js` |

## Rules
- Add a new report state as a reducer event plus a test in `wrappedMachine.test.js`. Do not add parallel `useState` flags.
- Add or change a story beat in `utils/storyBeats.js` and cover it in `storyBeats.test.js`. A beat with missing data must be skipped, not shown empty.
- The share card is drawn by html2canvas: do not use CSS rotation or filters on it. Keep it at its fixed pixel size.
- Desktop saves the card only. "Post" (Web Share with files) shows only on touch devices that support it.
- Use component-prefixed CSS classes and `--` modifiers. Shared helpers (`.section-title`, `.visually-hidden`) live in `src/index.css`.
- Design tooling notes and critique history are in `.impeccable/` (local, not committed).
