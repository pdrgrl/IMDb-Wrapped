# IMDb Wrapped

Your year on IMDb, as a story you can tap through and a card you can post.
Upload the ratings export from IMDb. Everything runs in your browser.

**Try it:** https://pdrgrl.github.io/IMDb-Wrapped/

![Story mode: a wall of your own posters, spotlighting your number one series](docs/screenshots/story.jpg)

## What you get

**Story.** A tilted wall of your posters. Each beat spotlights part of it: your
year in numbers, your number one film and series, your top genre, your perfect
10s, your most-rated show, your biggest split with IMDb, this year against last
year, and the role your ratings give you.

**Share cards.** A story card (1080×1920) and a feed card (1080×1350), made in
the browser. On a phone, Post opens the share sheet.

![The story and feed share cards](docs/screenshots/share-cards.jpg)

**Full report.** One short page, for reading:

| | |
|---|---|
| ![Your role and favourite films](docs/screenshots/report-favourites.jpg) | ![The numbers, genres, scores, directors and decades](docs/screenshots/report-numbers.jpg) |

- **Your favourites:** one row per title type you rated 5 or more of (films,
  series, episodes, shorts...), highest score first, then newest rated.
- **The numbers:** titles, your average, IMDb's average and the gap, deep cuts
  (titles under 10,000 votes), hours watched.
- **Genres and scores**, **Directors and decades**.
- **Your shows:** rated episodes grouped by show, with your best episode.
- **Then and now:** this year against the last year you rated anything.
- **Patterns:** three findings from your data, by an AI model if you add a key.

![Then and now, and patterns](docs/screenshots/report-then-and-now.jpg)

## Get your export

1. Open your ratings at https://www.imdb.com/list/ratings/ (signed in).
2. Use IMDb's **Export** option on that page and download the CSV.
3. Upload the CSV in the app.

The export holds every year you have rated, so you can switch years in the app.

## Keys (all optional, all yours)

There is no server and no `.env` file. Add keys in the app under **Keys**:

| Key | What it adds | Without it |
|---|---|---|
| Gemini, Claude, OpenAI or Mistral | AI patterns | Built-in patterns from your stats |
| TMDb (v3 key or v4 token) | Clean posters on the wall and card, backdrops | RPDb posters |
| RPDb | Posters with IMDb, Rotten Tomatoes and Metacritic ratings on them | The public free key `t0-free-rpdb` |

Keys stay in your browser: session storage, or local storage if you tick
"Remember on this device".

## Privacy

- The CSV is parsed in your browser. It is never uploaded.
- With an AI key, the selected year's titles (title, month rated, release year,
  type, genres, director, your score, IMDb's score) go to the AI provider you
  chose, from your browser. Without a key, nothing goes to any AI.
- TMDb and RPDb receive only the IMDb IDs of the posters shown.
- No accounts, no analytics, no tracking.

## Run it locally

```bash
git clone https://github.com/pdrgrl/IMDb-Wrapped.git
cd IMDb-Wrapped
npm ci
npm start        # http://localhost:3000
npm test         # Jest
npm run build    # production build in build/
```

Pushes to `main` build, test and deploy to GitHub Pages
(`.github/workflows/pages.yml`).

## Project docs

- `AGENTS.md`: how the code is organised, for people and coding agents.
- `PRODUCT.md`: who it is for and what it must do.
- `DESIGN.md`: the visual system (type, colour, layout, components).

## Stack

React 18 (Create React App), PapaParse, html2canvas and jsPDF for exports,
Archivo (self-hosted). AI calls go straight from the browser to the provider.

## Licence

MIT.

Not affiliated with or endorsed by IMDb. IMDb is a trademark of IMDb.com, Inc.

This product uses the TMDB API but is not endorsed or certified by TMDB.
Posters by [RPDb](https://ratingposterdb.com).
