// A copy of the posts on this computer: one readable file each, with the pictures beside them.
//   scrapers/<source>/data/<date>-<id>.md      date, link and pictures, then the text as written
//   scrapers/<source>/data/images/             the pictures
// The data folders are in .gitignore. Nothing here talks to the server.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root } from '../../scripts/load-env.mjs';
import { sniffImage } from '../../api/_lib/images.js';
import { stringifyPost } from '../../api/_lib/frontmatter.js';

export const localDir = (source) => join(root, 'scrapers', source, 'data');

/** The same picture keeps the same name although its signed link changes from run to run. */
export const pictureName = (url) =>
  new URL(url).pathname.split('/').pop().replace(/\.[a-z0-9]+$/i, '').replace(/[^A-Za-z0-9_-]/g, '_').slice(-100);

const savedPictures = (dir) => {
  const folder = join(dir, 'images');
  return new Map((existsSync(folder) ? readdirSync(folder) : []).map((f) => [f.slice(0, f.lastIndexOf('.')), f]));
};

// Her dates, not UTC: an early-morning post in India would otherwise be filed a day early.
const indiaTime = (iso) => new Date(Date.parse(iso) + 5.5 * 3600_000).toISOString().replace('Z', '+05:30');

/** Safe to call again with the same posts: pictures already on disk are not downloaded twice. */
export async function exportPosts(posts, dir, fetchImpl = fetch) {
  mkdirSync(join(dir, 'images'), { recursive: true });
  const have = savedPictures(dir);
  const failed = [];
  for (const post of posts) {
    const pictures = [];
    for (const url of post.images || []) {
      const name = pictureName(url);
      if (!have.has(name)) {
        try {
          const res = await fetchImpl(url, { signal: AbortSignal.timeout(30_000) });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const buf = Buffer.from(await res.arrayBuffer());
          const ext = sniffImage(buf);
          if (!ext) throw new Error('not a picture');
          writeFileSync(join(dir, 'images', `${name}.${ext}`), buf);
          have.set(name, `${name}.${ext}`);
        } catch (e) {
          failed.push(`${post.url}: ${e.message}`);
        }
      }
      if (have.has(name)) pictures.push(`images/${have.get(name)}`);
    }
    const date = indiaTime(post.createdAt);
    const header = { date, source: post.url, ...(post.isShare ? { reshare: true } : {}), pictures };
    writeFileSync(join(dir, `${date.slice(0, 10)}-${post.id}.md`), stringifyPost(header, post.text));
  }
  return { pictures: have.size, failed };
}

/** For a later upload: use the copy on disk, since Facebook's picture links expire. */
export function fetchSavedFirst(dir, fetchImpl = fetch) {
  const have = savedPictures(dir);
  return async (url, opts) => {
    const file = have.get(pictureName(url));
    return file ? { ok: true, arrayBuffer: async () => readFileSync(join(dir, 'images', file)) } : fetchImpl(url, opts);
  };
}
