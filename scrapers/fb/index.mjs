// Reads her Facebook timeline in a visible Chrome window that somebody has signed in to.
// It never sees or types a password, does nothing to disguise itself, goes slowly, and stops at
// any login, CAPTCHA or security-check page.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { parseGraphql, parseHtmlJson, collectStories, rejectReason, toPost } from './parse.mjs';
import { dataDir } from '../_lib/saved.mjs';

export const source = 'fb';
export const platform = 'facebook';

const PROFILE_ID = '100094031173669';
const PROFILE_URL = `https://www.facebook.com/profile.php?id=${PROFILE_ID}`;
// Outside the repository on purpose: this folder holds the signed-in session.
const PROFILE_DIR = join(dataDir(), 'fb');
const CAPTURE_DIR = join(dataDir(), 'fb-capture');

const SCROLL_PAUSE_MS = 3000;
const QUIET_SCROLLS = 30; // about 90 s with nothing new means the end; Facebook often pauses for less
const KNOWN_IN_A_ROW = 10; // high enough that a pinned old post cannot end a run early
const MAX_SCROLLS = 3000;

async function openBrowser({ pictures = true } = {}) {
  mkdirSync(PROFILE_DIR, { recursive: true });
  try {
    // chromiumSandbox: the library turns Chrome's security sandbox off unless told otherwise.
    // While reading, pictures are not drawn: a long timeline full of them uses a great deal of memory,
    // and the importer downloads the ones it needs from their addresses.
    const args = pictures ? [] : ['--blink-settings=imagesEnabled=false', '--autoplay-policy=user-gesture-required'];
    return await chromium.launchPersistentContext(PROFILE_DIR, { channel: 'chrome', headless: false, viewport: null, locale: 'en-US', chromiumSandbox: true, args });
  } catch (e) {
    throw new Error(`Could not open Chrome. Close any scraper window still open and try again.\n${e.message.split('\n')[0]}`);
  }
}

const signedIn = async (context) => (await context.cookies('https://www.facebook.com')).some((c) => c.name === 'c_user');
const isBlocked = (url) => /\/(login|checkpoint|captcha|two_step|recover)/i.test(new URL(url).pathname);

/** One-time sign-in: the person types into Facebook themselves; we only wait for it to succeed. */
export async function login() {
  const context = await openBrowser();
  try {
    const page = context.pages()[0] || (await context.newPage());
    await page.goto('https://www.facebook.com/', { waitUntil: 'domcontentloaded' });
    console.log('Sign in to Facebook in the window that opened (waiting up to 10 minutes)…');
    const until = Date.now() + 10 * 60_000;
    while (!(await signedIn(context)) || isBlocked(page.url())) {
      if (Date.now() > until) throw new Error('Timed out waiting for the sign-in.');
      await page.waitForTimeout(2000);
    }
    await page.waitForTimeout(3000);
    console.log('Signed in. The session is kept on this computer for later runs.');
  } finally {
    await context.close();
  }
}

/**
 * Returns { posts, rejected, stopped, incomplete }. `known` holds ids already imported.
 * `onPosts` is handed what has been found every few scrolls, so a killed run loses little.
 * `incomplete` means the run ended before it reached posts it had seen, or the end of the timeline.
 */
export async function fetchPosts({ known = new Set(), full = false, limit = Infinity, capture = false, onPosts } = {}) {
  const context = await openBrowser({ pictures: false });
  const stories = new Map();
  const seen = new Set(); // ids already counted towards the stop rules
  const raw = [];
  let streak = 0;
  let eligible = 0;

  const absorb = (docs) => {
    collectStories(docs, stories);
    // Raw data is only for repairing the parser; keeping a whole history's worth would exhaust memory.
    if (capture || !stories.size) raw.push(...docs);
  };

  const count = () => {
    for (const [id, story] of stories) {
      if (seen.has(id)) continue;
      const reason = rejectReason(story, PROFILE_ID);
      if (reason === 'incomplete') continue; // the rest may still arrive
      seen.add(id);
      if (reason) continue;
      eligible++;
      streak = known.has(id) ? streak + 1 : 0;
    }
  };

  const herPosts = () => [...stories.values()].filter((s) => !rejectReason(s, PROFILE_ID)).map((s) => toPost(s, PROFILE_ID));

  let stopped = '';
  let incomplete = false;
  let reading = false; // true once past sign-in: only then is the page data worth keeping
  try {
    const page = context.pages()[0] || (await context.newPage());
    const pending = new Set();
    page.on('response', (res) => {
      if (!res.url().includes('/api/graphql')) return;
      const job = res.text().then((t) => absorb(parseGraphql(t))).catch(() => {});
      pending.add(job);
      job.finally(() => pending.delete(job));
    });

    await page.goto(PROFILE_URL, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await page.waitForTimeout(5000);
    if (isBlocked(page.url()) || !(await signedIn(context))) {
      throw new Error('Facebook is asking for a sign-in or security check. Run: npm run scrape:fb -- --login');
    }
    reading = true;
    absorb(parseHtmlJson(await page.content()));

    let quiet = 0;
    let size = 0;
    for (let n = 0; ; n++) {
      await Promise.all(pending);
      count();
      if (isBlocked(page.url())) { stopped = 'Facebook showed a sign-in or security check'; incomplete = true; break; }
      if (eligible >= limit) { stopped = `reached the limit of ${limit}`; incomplete = true; break; }
      if (!full && streak >= KNOWN_IN_A_ROW) { stopped = `${KNOWN_IN_A_ROW} posts in a row were already imported`; break; }
      if (n >= MAX_SCROLLS) { stopped = 'scroll safety limit'; incomplete = true; break; }

      quiet = stories.size > size ? 0 : quiet + 1;
      size = stories.size;
      if (quiet >= QUIET_SCROLLS) { stopped = 'no more posts loaded (end of the timeline, or Facebook paused it)'; break; }

      await page.evaluate(() => window.scrollBy(0, window.innerHeight * 0.9));
      await page.waitForTimeout(SCROLL_PAUSE_MS);
      if (n % 10 === 9) {
        const found = herPosts();
        await onPosts?.(found);
        const oldest = found.map((p) => p.createdAt.slice(0, 10)).sort()[0];
        console.log(`  …${eligible} of her public posts found so far${oldest ? `, back to ${oldest}` : ''}`);
      }
    }
  } catch (e) {
    // Keep what was already read; with nothing read, the failure is the whole story.
    if (!stories.size) throw e;
    stopped = e.message.split('\n')[0];
    incomplete = true;
  } finally {
    await context.close().catch(() => {});
    if (capture || (reading && !stories.size && raw.length)) saveCapture(raw);
  }

  if (!stories.size) {
    throw new Error(`No posts could be read at all, so Facebook's page format has probably changed. What it sent is in ${CAPTURE_DIR}`);
  }

  const posts = [];
  const rejected = {};
  for (const story of stories.values()) {
    const reason = rejectReason(story, PROFILE_ID);
    if (reason) rejected[reason] = (rejected[reason] || 0) + 1;
    else posts.push(toPost(story, PROFILE_ID));
  }
  posts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return { posts: posts.slice(0, limit), rejected, stopped, incomplete };
}

/** Raw data for repairing the parser. It contains other people's content: it stays outside the repo. */
function saveCapture(docs) {
  mkdirSync(CAPTURE_DIR, { recursive: true });
  const file = join(CAPTURE_DIR, `capture-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  writeFileSync(file, JSON.stringify(docs));
  console.log(`Raw page data saved to ${file}`);
}
