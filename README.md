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

## Posts from social media (the archive)

Ramya's public Facebook posts appear on the blog from static files in `public/archive/`, so they cost no Blob storage or operations. Posts written in `/admin` are mixed in by date. The blog shows 12 posts and the gallery 24 pictures at a time, and a month's file is downloaded only when a page needs it.

To add what is new, on the PC that holds the Facebook sign-in (needs Google Chrome):

```bash
npm run scrape:fb -- --login              # once: sign in yourself in the window that opens
npm run scrape:fb -- --dry-run --limit 5  # look, save nothing
npm run scrape                            # save what is new and rebuild public/archive
git add public/archive scrapers/knowledge && git commit -m "New posts" && git push   # goes live
npm run scrape:fb -- --full               # walk the whole history again
npm run archive                           # rebuild only, after editing the knowledge file
```

- **Series** (the playlists) are in the same file: `series` names each one, and a post's `series` and `part` place it. New parts are recognised from the series name and number at the start.
- **Genres and tags** are in `scrapers/knowledge/fb.json`, one entry per post. Change them there, or add `"hidden": true` to take a post off the site, then run `npm run archive`, commit and push.
- New posts are tagged by matching words and marked `"auto": true`. To have them read properly, ask Claude Code to categorise them following `scrapers/knowledge/INSTRUCTIONS.md`.
- Only her own posts marked **Public** are read. Posts under 80 characters and reshares without her own words are left off the blog. Videos are not saved; the post links to the original.
- **This repository is public:** everything in `public/archive/` can be downloaded by anyone and stays in Git history after it is removed.
- Archive posts cannot be edited in `/admin`. The older draft route (`npm run scrape -- --drafts [--live]`) still exists; do not use it for posts that are already in the archive, or they appear twice.
- Facebook's terms prohibit unapproved automated collection, and the signed-in account could be restricted. The scraper stops at sign-in or security-check pages. If Facebook changes its page format, the run fails and saves the raw data for repairing `scrapers/fb/parse.mjs`.
- The sign-in is stored in `%LOCALAPPDATA%\ramya-scraper`, never in this repository.
- A new source is a folder in `scrapers/` exporting `source`, `platform`, `login` and `fetchPosts`, plus one line each in `scrapers/run.mjs` and `src/data/sources.js`. The archive builder currently handles Facebook only.

## Versions

`versions/v1` to `v3` hold earlier versions on this PC only. Version 3 is also the Git tag `v3.0.0`.
