# Ramya Vasudevan — website

React (Vite + React Router) site for Ramya Vasudevan, storyteller, author and founder of Under the Tree.

## Develop

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build in dist/
npm run preview   # serve the build locally
```

## Structure

- `src/pages/` — one component per route (`/`, `/about`, `/under-the-tree`, `/books`, `/media`, `/impact`, `/gallery`, `/contact`, `/sources`)
- `src/components/` — layout, header/nav, footer, page hero, scroll-reveal, lightbox
- `src/styles/site.css` — the site's original oil-pastel stylesheet
- `public/assets/` — images, book covers, favicon (served as-is)
- `vercel.json` — SPA rewrite + permanent redirects from the old `*.html` URLs

## Deploy

Vercel auto-detects Vite: build command `npm run build`, output `dist`. Every push to `main` deploys.

## Importing posts (scrapers)

New posts from Ramya's social pages arrive as **drafts** at `/admin`, in a "From Facebook" group. Choose a genre, then publish; the post shows its source and a link to the original. Genres are listed in `src/data/genres.js`. Pictures from published posts also appear on the Gallery page (for posts published before this, press **Rebuild blog list** in `/admin` → Look & backup).

Run these on the PC that holds the Facebook sign-in (needs Google Chrome and `.env.local`).

```bash
npm run scrape:fb -- --login              # once: sign in yourself in the window that opens
npm run scrape:fb -- --dry-run --limit 5  # look, save nothing
npm run scrape                            # import what is new into the dev/ test area
npm run scrape -- --live                  # import what is new into the real site
npm run scrape:fb -- --full --live        # walk the whole history
npm run scrape:fb -- --saved --live       # import what was already read, without opening Facebook
npm run scrape:fb -- --local --full       # save to scrapers/fb/data on this PC only; nothing goes to the server
```

- Only her own posts marked **Public** are read. Short posts (under 80 characters) and reshares without her own words are recorded but get no draft.
- What was found is kept in Blob under `scraped/`. A post imports once: deleting its draft is final, and later edits on Facebook are reported but never overwrite the draft.
- Facebook's terms prohibit unapproved automated collection, and the signed-in account could be restricted. The scraper stops at sign-in or security-check pages. If Facebook changes its page format, the run fails and saves the raw data for repairing `scrapers/fb/parse.mjs`.
- The sign-in is stored in `%LOCALAPPDATA%\ramya-scraper`, never in this repository.
- A new source is a folder in `scrapers/` exporting `source`, `platform`, `login` and `fetchPosts`, plus one line each in `scrapers/run.mjs` and `src/data/sources.js`.
