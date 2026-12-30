// Run one scraper or all of them and import what is new.
//   npm run scrape                        all sources, into the dev/ area
//   npm run scrape -- --live              all sources, into the real site
//   npm run scrape:fb -- --login          one-time sign-in
//   npm run scrape:fb -- --dry-run --limit 5
//   npm run scrape:fb -- --full           walk the whole history
//   npm run scrape:fb -- --local          save to scrapers/fb/data on this computer; no server
//   npm run scrape:fb -- --saved          import what was already read, without opening the source
import { parseArgs } from 'node:util';
import { loadEnv } from '../scripts/load-env.mjs';
import { loadPosts, savePosts } from './_lib/saved.mjs';
import { localDir, exportPosts, fetchSavedFirst } from './_lib/local.mjs';

const SOURCES = {
  fb: () => import('./fb/index.mjs'),
};

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      login: { type: 'boolean' },
      full: { type: 'boolean' },
      live: { type: 'boolean' },
      capture: { type: 'boolean' },
      saved: { type: 'boolean' },
      local: { type: 'boolean' },
      'dry-run': { type: 'boolean' },
      limit: { type: 'string' },
    },
  });
  const names = positionals.length ? positionals : Object.keys(SOURCES);
  const unknown = names.filter((n) => !SOURCES[n]);
  if (unknown.length) throw new Error(`Unknown source "${unknown[0]}". Available: ${Object.keys(SOURCES).join(', ')}`);
  const limit = values.limit === undefined ? Infinity : Number(values.limit);
  if (!(limit >= 1)) throw new Error('--limit needs a number, 1 or more');

  if (values.login) {
    for (const name of names) await (await SOURCES[name]()).login();
    return;
  }

  if (values.local && !values['dry-run']) {
    for (const name of names) await saveLocally(await SOURCES[name](), values, limit);
    return;
  }

  loadEnv();
  // The storage layer picks the live or dev/ area from this; only --live may select the live one.
  if (values.live) process.env.VERCEL_ENV = 'production';
  else delete process.env.VERCEL_ENV;
  if (!values['dry-run'] && !process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error('BLOB_READ_WRITE_TOKEN is missing. Run: vercel env pull .env.local');
  }
  const { importPosts, knownIds, skipReason } = await import('./_lib/import.mjs');
  const area = values.live ? 'the LIVE site' : 'the dev/ test area';

  for (const name of names) {
    const scraper = await SOURCES[name]();
    console.log(`\n${name}: ${values.saved ? 'using what was read before' : 'reading'}${values['dry-run'] ? ' (dry run, nothing will be saved)' : `, saving to ${area}`}`);
    let known = new Set();
    try {
      known = await knownIds(scraper.source);
    } catch (e) {
      if (!values['dry-run']) throw e;
    }
    const { posts, rejected, stopped, incomplete } = values.saved
      ? { posts: loadPosts(scraper.source).slice(0, limit), rejected: {}, stopped: 'taken from the saved copy', incomplete: false }
      : await scraper.fetchPosts({
        known, full: values.full, capture: values.capture, limit,
        onPosts: values['dry-run'] ? undefined : (found) => savePosts(scraper.source, found),
      });
    // Before anything that can fail, so what was read is never lost.
    if (!values.saved && !values['dry-run']) savePosts(scraper.source, posts);

    console.log(`\nRead ${posts.length} of her public posts. Stopped: ${stopped}.`);
    const dates = posts.map((p) => p.createdAt.slice(0, 10)).sort();
    if (dates.length) console.log(`  dated ${dates[0]} to ${dates.at(-1)}`);
    for (const [reason, n] of Object.entries(rejected)) console.log(`  left out, ${reason}: ${n}`);

    if (values['dry-run']) {
      for (const p of posts) {
        const note = known.has(p.id) ? 'already imported' : skipReason(p) ? `no draft: ${skipReason(p)}` : 'would become a draft';
        console.log(`\n  ${p.createdAt.slice(0, 10)}  ${p.url}\n  ${p.images.length} picture(s), ${note}\n  ${p.text.replace(/\s+/g, ' ').slice(0, 160)}`);
      }
      continue;
    }

    const s = await importPosts(posts, { source: scraper.source, platform: scraper.platform }, { fetch: fetchSavedFirst(localDir(scraper.source)) });
    console.log(`\nNew drafts: ${s.drafted.length}   already imported: ${s.known}   no draft: ${s.skipped.length}`);
    if (s.imageBytes) console.log(`Pictures stored: ${(s.imageBytes / 1e6).toFixed(1)} MB`);
    for (const p of s.changed) console.log(`  edited on the source since import (your copy is unchanged): ${p.url}`);
    for (const w of s.warnings) console.log(`  warning: ${w}`);
    for (const p of s.failed) console.log(`  NOT saved: ${p.url} (${p.reason})`);
    if (s.abandoned) console.log(`  stopped after repeated failures; ${s.abandoned} posts not tried`);
    if (s.failed.length) {
      console.log(`Once the problem is gone: npm run scrape:${name} -- --saved${values.live ? ' --live' : ''}`);
      process.exitCode = 1;
    }
    if (incomplete) console.log(`\nThe run was cut short, so older new posts may be missing. Run again with --full.`);
  }
}

/** Read the source and keep it on this computer. Needs no server access at all. */
async function saveLocally(scraper, values, limit) {
  const dir = localDir(scraper.source);
  console.log(`\n${scraper.source}: ${values.saved ? 'using what was read before' : 'reading'}, saving to ${dir}`);
  const keep = async (found) => {
    savePosts(scraper.source, found);
    return exportPosts(found, dir);
  };
  const result = values.saved
    ? { posts: loadPosts(scraper.source), stopped: 'taken from the saved copy' }
    : await scraper.fetchPosts({
      known: new Set(loadPosts(scraper.source).map((p) => p.id)), full: values.full, capture: values.capture, limit, onPosts: keep,
    });
  const { pictures, failed } = await keep(result.posts);

  const all = loadPosts(scraper.source);
  const dates = all.map((p) => p.createdAt.slice(0, 10)).sort();
  console.log(`\nStopped: ${result.stopped}.`);
  for (const [reason, n] of Object.entries(result.rejected || {})) console.log(`  left out, ${reason}: ${n}`);
  console.log(`Saved on this computer: ${all.length} posts and ${pictures} pictures${dates.length ? `, dated ${dates[0]} to ${dates.at(-1)}` : ''}.`);
  for (const f of failed) console.log(`  picture not saved, ${f}`);
}

main().catch((e) => {
  console.error(`\nFailed: ${[e.message, e.cause?.code || e.cause?.message].filter(Boolean).join(': ')}`);
  process.exitCode = 1;
});
