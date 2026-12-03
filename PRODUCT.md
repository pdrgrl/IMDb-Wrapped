# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: anyone who rates titles on IMDb and wants a yearly recap of what they watched. Many of them arrive cold from a shared link or a friend's post.

A large part of this audience rates mainly to share: they want a recap worth posting to social feeds (Instagram, X and similar).

## Product Purpose

IMDb Wrapped turns a user's own IMDb ratings export (CSV) into a Spotify Wrapped-style yearly report: stats, a viewer "character role", top titles with posters, and AI or built-in insights about their taste.

The job is share-led: the user explores their year privately, then exports and posts the best moments. Success means the user finishes the report and exports an image or PDF they are willing to share.

## Positioning

A private, no-account recap built from the user's own IMDb export. The CSV is parsed in the browser and never leaves it. Every external service (AI insights, TMDb metadata, RPDb posters) runs on the user's own keys, and the app still works with no keys at all.

## Operating Context

- Input: the CSV from IMDb's "Export" on https://www.imdb.com/list/ratings/. Users export it themselves.
- One upload covers every year in the file. The user switches years in the report.
- Users come back yearly (2025, 2026 and later) with a fresh export.
- Output: the report on screen, PNG and PDF exports, and share links to X and LinkedIn.

## Capabilities and Constraints

- Client-only React app (Create React App), deployed on Vercel. No backend, no accounts, no tracking. **Binding.**
- Bring your own key for everything. **Binding.** AI: Gemini, Claude, OpenAI or Mistral, called from the browser. Media: TMDb v3 (API key or v4 read token) and RPDb (defaults to the public `t0-free-rpdb` key). Keys stay in the browser (session storage, opt-in local storage).
- With no keys: built-in insights from the stats, RPDb posters through the free key, no backdrops.
- Only aggregated stats go to the AI provider. Only the IMDb IDs of the top titles go to TMDb and RPDb.
- Free and open source (MIT). No paid tier, no ads. **Binding.**
- TMDb requires the notice "This product uses the TMDB API but is not endorsed or certified by TMDB."
- Known gap: the parser does not read `Num Votes`, so the "most voted" stat is empty.

## Brand Commitments

- "IMDb Wrapped" is a **working title**. It borrows the IMDb and Spotify Wrapped marks and is not confirmed as the final name.
- No other confirmed brand assets, voice or identity constraints.

## Evidence on Hand

- No testimonials, user counts, press or case studies exist. Do not invent them.
- No real user exports are in the repo. Use a synthetic CSV in IMDb export format for demos and tests.

## Product Principles

1. **The share card is the finish line.** Every screen should lead toward a recap the user is proud to post.
2. **Privacy is the product, not a footnote.** Nothing leaves the browser except what the user chose, on the user's own keys.
3. **Zero keys still works.** Keys add richness. They never gate the core report.
4. **Explain degraded states honestly.** When AI or media falls back, say why and how to fix it.
5. **Built for strangers.** A cold visitor must understand the export-and-upload step without help.
