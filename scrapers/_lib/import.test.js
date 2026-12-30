import { describe, it, expect } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadPosts, savePosts } from './saved.mjs';
import { importPosts, draftIdFor, knownIds } from './import.mjs';
import { isDraftId, cleanMeta } from '../../api/_lib/posts.js';

const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const long = 'A story about a banyan tree and the children who sat under it to listen every single evening.';

function fakeStore() {
  const records = new Map();
  const drafts = new Map();
  const images = [];
  return {
    records,
    drafts,
    images,
    deps: {
      readJson: async (p, fallback) => records.get(p) ?? fallback,
      writeJson: async (p, data) => records.set(p, structuredClone(data)),
      loadForEdit: async (id) => drafts.get(id) || null,
      createDraft: async (meta, body, { id }) => drafts.set(id, { meta: cleanMeta(meta), body }),
      saveImage: async (_buf, ext, { name }) => { images.push(name); return `/api/img/202610/${name}.${ext}`; },
      fetch: async (url) => (url.includes('broken') ? { ok: false, status: 403 } : { ok: true, arrayBuffer: async () => png }),
    },
  };
}

const post = (over = {}) => ({
  id: '123456789012345', url: 'https://www.facebook.com/x/posts/1', createdAt: '2026-10-09T08:00:00.000Z',
  text: long, images: ['https://a.fbcdn.net/1.jpg'], isShare: false, ...over,
});
const source = { source: 'fb', platform: 'facebook' };

describe('importing', () => {
  it('makes a dated draft with source, cover and a stable id that the site accepts', async () => {
    const s = fakeStore();
    const out = await importPosts([post()], source, s.deps);
    expect(out.drafted).toHaveLength(1);
    const id = draftIdFor('fb', '123456789012345');
    expect(isDraftId(id)).toBe(true);
    const { meta } = s.drafts.get(id);
    expect(meta).toMatchObject({ publishAt: '2026-10-09T08:00:00.000Z', genre: '', source: { platform: 'facebook', url: 'https://www.facebook.com/x/posts/1' } });
    expect(meta.cover).toMatch(/^\/api\/img\/202610\/[0-9a-f]{16}\.png$/);
  });

  it('adds nothing the second time, even after the draft is deleted', async () => {
    const s = fakeStore();
    await importPosts([post()], source, s.deps);
    s.drafts.clear();
    const again = await importPosts([post()], source, s.deps);
    expect(again).toMatchObject({ drafted: [], known: 1 });
    expect(s.drafts.size).toBe(0);
  });

  it('reports an edit on the source without touching her draft', async () => {
    const s = fakeStore();
    await importPosts([post()], source, s.deps);
    const id = draftIdFor('fb', '123456789012345');
    s.drafts.get(id).body = 'her own changes';
    const out = await importPosts([post({ text: `${long} Updated.` })], source, s.deps);
    expect(out.changed).toHaveLength(1);
    expect(s.drafts.get(id).body).toBe('her own changes');
    expect(s.records.get('scraped/fb/123456789012345.json').text).toBe(`${long} Updated.`);
  });

  it('finishes an interrupted import without overwriting an existing draft', async () => {
    const s = fakeStore();
    await importPosts([post()], source, s.deps);
    const path = 'scraped/fb/123456789012345.json';
    s.records.get(path).status = 'pending';
    s.drafts.get(draftIdFor('fb', '123456789012345')).body = 'edited since';
    await importPosts([post()], source, s.deps);
    expect(s.records.get(path).status).toBe('drafted');
    expect(s.drafts.get(draftIdFor('fb', '123456789012345')).body).toBe('edited since');
  });

  it('records but does not draft short posts, and drafts one later made longer', async () => {
    const s = fakeStore();
    const short = post({ text: 'Happy Diwali!' });
    expect((await importPosts([short], source, s.deps)).skipped).toHaveLength(1);
    expect(s.drafts.size).toBe(0);
    expect((await importPosts([post()], source, s.deps)).drafted).toHaveLength(1);
  });

  it('imports oldest first and survives a picture that cannot be fetched', async () => {
    const s = fakeStore();
    const out = await importPosts([
      post({ id: '2222222222', createdAt: '2026-10-10T00:00:00Z', images: ['https://a.fbcdn.net/broken.jpg'] }),
      post({ id: '1111111111', createdAt: '2026-01-01T00:00:00Z', images: [] }),
    ], source, s.deps);
    expect(out.drafted.map((p) => p.id)).toEqual(['1111111111', '2222222222']);
    expect(out.warnings[0]).toContain('HTTP 403');
  });

  it('retries a passing fault and counts the draft once', async () => {
    const s = fakeStore();
    let fail = true;
    const writeJson = async (p, data) => {
      if (fail && data.status === 'drafted') { fail = false; throw new TypeError('fetch failed'); }
      return s.deps.writeJson(p, data);
    };
    const out = await importPosts([post()], source, { ...s.deps, writeJson, sleep: async () => {} });
    expect(out.drafted).toHaveLength(1);
    expect(out.failed).toEqual([]);
    expect(s.records.get('scraped/fb/123456789012345.json').status).toBe('drafted');
  });

  it('carries on past a post that keeps failing, and stops when they all do', async () => {
    const s = fakeStore();
    const many = ['1', '2', '3', '4', '5'].map((n) => post({ id: `${n}000000000`, createdAt: `2026-0${n}-01T00:00:00Z`, images: [] }));
    const readJson = async (p, fallback) => { if (p.includes('2000000000')) throw new TypeError('fetch failed'); return s.deps.readJson(p, fallback); };
    const one = await importPosts(many, source, { ...s.deps, readJson, sleep: async () => {} });
    expect(one.failed.map((p) => p.id)).toEqual(['2000000000']);
    expect(one.drafted).toHaveLength(4);
    const down = await importPosts(many, source, { ...s.deps, readJson: async () => { throw new TypeError('fetch failed'); }, sleep: async () => {} });
    expect(down.failed).toHaveLength(3);
    expect(down.abandoned).toBe(2);
  });

  it('keeps every post ever read, newest reading winning', () => {
    const dir = mkdtempSync(join(tmpdir(), 'saved-'));
    savePosts('fb', [post({ id: '1', text: 'old' }), post({ id: '2' })], dir);
    savePosts('fb', [post({ id: '1', text: 'new' })], dir);
    expect(loadPosts('fb', dir).map((p) => [p.id, p.text === 'new'])).toEqual([['1', true], ['2', false]]);
    rmSync(dir, { recursive: true });
  });

  it('knows ids from the stored record names', async () => {
    const ids = await knownIds('fb', { listAll: async () => [{ pathname: 'scraped/fb/111.json' }] });
    expect(ids.has('111')).toBe(true);
  });
});
