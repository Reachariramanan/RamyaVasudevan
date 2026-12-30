// Shared by every scraper: keeps a raw record of each post and turns new ones into blog drafts.
//   scraped/<source>/<postId>.json    what was found, and what was done with it
// A post with a record is never imported again, so deleting its draft is final.
//
// A scraper hands over posts shaped like:
//   { id, url, createdAt (ISO), text, images: [https urls], isShare }
import { createHash } from 'node:crypto';
import { readJson, writeJson, listAll } from '../../api/_lib/blob.js';
import { createDraft, loadForEdit } from '../../api/_lib/store.js';
import { MAX_IMAGE_BYTES, sniffImage, saveImage } from '../../api/_lib/images.js';
import { toMarkdown, makeTitle, makeExcerpt, hashtags, normalize } from './text.mjs';

export const MIN_TEXT = 80;
const MAX_IMAGES = 10;
const ATTEMPTS = 3;

const recordPath = (source, id) => `scraped/${source}/${id}.json`;
const hashText = (text) => createHash('sha256').update(normalize(text)).digest('hex').slice(0, 16);
export const draftIdFor = (source, id) => `d${source}${id}`;

/** Why a post should be recorded but not become a draft, or '' to import it. */
export function skipReason(post) {
  const length = [...normalize(post.text)].length;
  if (post.isShare && !length) return 'reshare without her own words';
  if (length < MIN_TEXT) return `shorter than ${MIN_TEXT} characters`;
  return '';
}

export async function knownIds(source, deps = { listAll }) {
  const files = await deps.listAll(`scraped/${source}/`);
  return new Set(files.map((f) => f.pathname.split('/').pop().replace(/\.json$/, '')));
}

async function copyImage(url, date, fetchImpl, save) {
  const res = await fetchImpl(url, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const ext = sniffImage(buf);
  if (!ext) throw new Error('not a WebP, JPEG or PNG');
  if (buf.length > MAX_IMAGE_BYTES) throw new Error('larger than 1.5 MB');
  // Named after the content, so repeating an interrupted run overwrites instead of duplicating.
  const name = createHash('sha256').update(buf).digest('hex').slice(0, 16);
  return { url: await save(buf, ext, { date, name }), bytes: buf.length };
}

const defaults = {
  readJson, writeJson, createDraft, loadForEdit, saveImage,
  fetch: (...a) => fetch(...a),
  sleep: (ms) => new Promise((done) => setTimeout(done, ms)),
  progress: (n) => console.log(`  …${n} drafts saved`),
};

async function makeDraft(source, platform, post, record, deps, summary) {
  const id = draftIdFor(source, post.id);
  // An interrupted earlier run may already have made it; never overwrite, she may have edited it.
  if (!(await deps.loadForEdit(id))) {
    const date = new Date(post.createdAt);
    const images = [];
    for (const url of (post.images || []).slice(0, MAX_IMAGES)) {
      try {
        const saved = await copyImage(url, date, deps.fetch, deps.saveImage);
        images.push(saved.url);
        summary.imageBytes += saved.bytes;
      } catch (e) {
        summary.warnings.push(`${post.url}: a picture was left out (${e.message})`);
      }
    }
    record.images = images;
    const [cover = '', ...rest] = images;
    const body = [toMarkdown(post.text), ...rest.map((src) => `![](${src})`)].join('\n\n');
    await deps.createDraft({
      title: makeTitle(post.text, post.createdAt),
      excerpt: makeExcerpt(post.text),
      tags: hashtags(post.text),
      cover,
      publishAt: post.createdAt, // the blog shows and sorts by the original date
      source: { platform, url: post.url },
    }, body, { id });
  }
  Object.assign(record, { status: 'drafted', draftId: id });
}

/** Handle one post and say what happened. Safe to repeat if it fails part way. */
async function importOne(post, { source, platform }, deps, summary) {
  const path = recordPath(source, post.id);
  const old = await deps.readJson(path, null);
  const hash = hashText(post.text);
  const edited = !!old && old.hash !== hash;
  const retry = old && (old.status === 'pending' || (old.status === 'skipped' && edited));
  if (old && !retry) {
    if (!edited) return { outcome: 'known' };
    // Keep the new wording on record, but leave her draft or published post alone.
    await deps.writeJson(path, { ...old, text: post.text, hash, changedAt: new Date().toISOString() });
    return { outcome: 'changed' };
  }

  const reason = skipReason(post);
  const record = {
    id: post.id,
    url: post.url,
    createdAt: post.createdAt,
    text: post.text,
    hash,
    isShare: !!post.isShare,
    images: [],
    sourceImages: post.images || [],
    status: reason ? 'skipped' : 'pending',
    ...(reason ? { reason } : {}),
    scrapedAt: new Date().toISOString(),
  };
  if (!reason) {
    await deps.writeJson(path, record);
    await makeDraft(source, platform, post, record, deps, summary);
  }
  await deps.writeJson(path, record);
  return reason ? { outcome: 'skipped', reason } : { outcome: 'drafted' };
}

/**
 * Import posts, oldest first: if a run is cut short, the newest stay unknown and the next run
 * scrolls down to them again. A passing network fault is retried; several failed posts in a row
 * mean something is really wrong, so the run stops.
 */
export async function importPosts(posts, where, overrides = {}) {
  const deps = { ...defaults, ...overrides };
  const summary = { drafted: [], skipped: [], changed: [], failed: [], known: 0, imageBytes: 0, warnings: [] };
  const oldestFirst = [...posts].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  let failuresInARow = 0;

  for (const [index, post] of oldestFirst.entries()) {
    let result;
    for (let attempt = 1; !result; attempt++) {
      try {
        result = await importOne(post, where, deps, summary);
      } catch (e) {
        if (attempt >= ATTEMPTS) result = { outcome: 'failed', reason: [e.message, e.cause?.code || e.cause?.message].filter(Boolean).join(': ') };
        else await deps.sleep(attempt * 3000);
      }
    }
    if (result.outcome === 'known') summary.known++;
    else summary[result.outcome].push(result.reason ? { ...post, reason: result.reason } : post);

    failuresInARow = result.outcome === 'failed' ? failuresInARow + 1 : 0;
    if (failuresInARow >= 3) {
      summary.abandoned = oldestFirst.length - index - 1;
      break;
    }
    if (summary.drafted.length && summary.drafted.length % 10 === 0 && result.outcome === 'drafted') deps.progress(summary.drafted.length);
  }
  return summary;
}
