# IMDb Wrapped — agent notes

Client-only React 18 app (Create React App). The user uploads an IMDb ratings CSV. The app computes stats and asks Gemini for insights.

## Commands
- `npm start` — dev server on http://localhost:3000
- `npm test -- --watchAll=false` — run the Jest tests once
- `npm run build` — production build (CI runs this on push to `main`)

## State machines (change state only through these)
1. **Report lifecycle** — `src/state/wrappedMachine.js` (pure reducer, tested) and `src/hooks/useWrapped.js` (effects).
   - States: `idle` → `ready` | `error`. `RESET` returns to `idle` from any state.
   - `ready.insights` is a nested machine: `loading` → `done` with `source: 'ai' | 'fallback'`.
   - Every insights request carries a `requestId`. The reducer drops stale results.
   - Stats are synchronous. The report renders at once. Insights fill in later.
2. **CSV upload** — `src/components/CSVUpload.js`: `idle | reading | error`.
3. **Export** — `src/components/ExportMenu.js`: `idle | exporting | done | failed`. Image and PDF stay disabled until insights are `done`.
4. **Gemini client** — `src/utils/geminiAPI.js`: module-level rate limit and quota breaker. `generateInsights` never throws and returns `{ items, source }`.

## Rules
- Add a new state as a reducer event plus a test in `wrappedMachine.test.js`. Do not add parallel `useState` flags.
- Never log raw Gemini responses or the CSV. Only aggregated stats leave the browser.
- The API key comes from `REACT_APP_GEMINI_API_KEY` in `.env.local`. Never commit it.
