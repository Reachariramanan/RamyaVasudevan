// Tiny local stand-in for `vercel dev`'s function runner (which needs symlink rights on Windows).
// Usage: node scripts/dev-api.mjs   (then `npm run dev`; Vite proxies /api to this port)
// Reads .env.local, maps /api/** onto the files in api/, and fills req.query like Vercel does.
// Outside production the Blob keys carry a "dev/" prefix, so this never touches live content.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');
if (existsSync(join(root, '.env.local'))) {
  for (const line of readFileSync(join(root, '.env.local'), 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^"(.*)"$/, '$1');
  }
}

// Build the route table: api/auth/[action].js -> /api/auth/:action, [...path] -> catch-all.
const routes = [];
const walk = (dir, parts = []) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('_')) continue;
    if (e.isDirectory()) walk(join(dir, e.name), [...parts, e.name]);
    else if (e.name.endsWith('.js') && !e.name.endsWith('.test.js')) routes.push({ file: join(dir, e.name), parts: [...parts, e.name.slice(0, -3)] });
  }
};
walk(join(root, 'api'));

function match(segs) {
  for (const r of routes) {
    const query = {};
    let ok = true;
    for (let i = 0; i < r.parts.length && ok; i++) {
      const p = r.parts[i];
      if (p.startsWith('[...')) { query[p.slice(4, -1)] = segs.slice(i); return { r, query }; }
      if (p.startsWith('[')) { if (segs[i] === undefined) ok = false; else query[p.slice(1, -1)] = segs[i]; }
      else if (p !== segs[i]) ok = false;
    }
    if (ok && segs.length === r.parts.length) return { r, query };
  }
  return null;
}

const port = Number(process.env.PORT || 3000);
createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const segs = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean);
  const hit = match(segs);
  if (!hit) { res.statusCode = 404; res.end('no such api route'); return; }
  req.query = { ...Object.fromEntries(url.searchParams), ...hit.query };
  // Vercel hands functions a pre-parsed body; do the same for JSON.
  if (!['GET', 'HEAD'].includes(req.method) && String(req.headers['content-type'] || '').includes('application/json')) {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks).toString('utf8');
    try { req.body = raw ? JSON.parse(raw) : undefined; } catch { req.body = raw; }
  }
  try {
    const mod = await import(`${pathToFileURL(hit.r.file).href}?t=${Date.now()}`); // fresh import = edits apply without restart
    await mod.default(req, res);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) { res.statusCode = 500; res.end('dev server error'); }
  }
}).listen(port, () => console.log(`api dev server on http://localhost:${port} (${routes.length} routes)`));
