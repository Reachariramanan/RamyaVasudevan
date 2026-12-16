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
