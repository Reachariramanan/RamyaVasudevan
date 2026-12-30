// What the scrapers last read, kept on this computer, so a failed or repeated import does not have
// to browse the source again. Picture links expire after a while, so re-import soon.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const dataDir = () => join(process.env.LOCALAPPDATA || join(homedir(), '.local', 'share'), 'ramya-scraper');

export function loadPosts(source, dir = dataDir()) {
  const file = join(dir, `posts-${source}.json`);
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
}

/** Merged by id, newest reading wins: a short run never throws away an earlier full one. */
export function savePosts(source, posts, dir = dataDir()) {
  const byId = new Map(loadPosts(source, dir).map((p) => [p.id, p]));
  for (const p of posts) byId.set(p.id, p);
  mkdirSync(dir, { recursive: true });
  // Written aside then renamed, so a run killed mid-write cannot leave a broken file.
  const file = join(dir, `posts-${source}.json`);
  writeFileSync(`${file}.tmp`, JSON.stringify([...byId.values()]));
  renameSync(`${file}.tmp`, file);
}
