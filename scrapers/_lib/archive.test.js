import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync, readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildArchive, teaser } from './archive.mjs';
import { emptyKnowledge, mergeBatches } from './knowledge.mjs';

let dir;
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'archive-')); });
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const jpeg = (n) => Buffer.from([0xff, 0xd8, 0xff, 0xe0, n, n, n]);
const post = (id, createdAt, images = []) => ({
  id, createdAt, images, url: `https://www.facebook.com/x/posts/${id}`,
  text: `An invented story number ${id}.\n\n${'It goes on for a while. '.repeat(6)}`,
});
const convert = async (buf) => ({ full: { buf, ext: 'jpg' }, thumb: { buf: buf.subarray(0, 4), ext: 'webp' }, w: 800, h: 600 });

const build = (posts, knowledge) => buildArchive({
  posts, knowledge, outDir: join(dir, 'out'), convert,
  pictureFile: (url) => (url.includes('gone') ? undefined : join(dir, url.endsWith('two') ? 'b.jpg' : 'a.jpg')),
});
const read = (path) => JSON.parse(readFileSync(join(dir, 'out', path), 'utf8'));

const knowledgeFor = (ids) => mergeBatches([{
  labels: { concepts: { books: { en: 'Books', ta: 'புத்தகம்' } }, people: { kalki: { en: 'Kalki', ta: 'கல்கி' } } },
  posts: Object.fromEntries(ids.map((id) => [id, { genre: 'books', type: 'note', concepts: ['books'], people: ['kalki'], summary: 'A test.' }])),
}]);

describe('buildArchive', () => {
  beforeEach(() => {
    writeFileSync(join(dir, 'a.jpg'), jpeg(1));
    writeFileSync(join(dir, 'b.jpg'), jpeg(2));
  });
  const posts = [post('100001', '2024-01-05T10:00:00Z', ['one', 'two']), post('100002', '2024-02-05T10:00:00Z', ['one'])];

  it('writes cards by month, full posts, search rows, and stores a repeated picture once', async () => {
    const result = await build(posts, knowledgeFor(['100001', '100002']));
    expect(result).toMatchObject({ posts: 2, pictures: 4, warnings: [] });
    expect(readdirSync(join(dir, 'out', 'img'))).toHaveLength(4);
    expect(read('manifest.json').months).toEqual([
      { m: '2024-02', count: 1, pictures: 1, genres: { books: 1 } },
      { m: '2024-01', count: 1, pictures: 2, genres: { books: 1 } },
    ]);
    const full = read('posts/fb-100001.json');
    expect(full.meta.topics.map((t) => t.en)).toEqual(['Books', 'Kalki']);
    expect(full.body).toContain('![](/archive/img/');
    expect(full.related.map((r) => r.slug)).toEqual(['fb-100002']);
    expect(read('search.json').rows[0][3]).toContain('கல்கி');
  });

  it('orders a series by part number and links neighbours', async () => {
    const knowledge = knowledgeFor(['100001', '100002']);
    knowledge.series = { walk: { ta: 'நடை', en: 'The Walk', match: [] } };
    Object.assign(knowledge.posts['100001'], { series: 'walk', part: 2 }); // posted first, numbered second
    Object.assign(knowledge.posts['100002'], { series: 'walk', part: 1 });
    await build(posts, knowledge);
    expect(read('series/walk.json').map((p) => [p.slug, p.part])).toEqual([['fb-100002', 1], ['fb-100001', 2]]);
    expect(read('series/walk.json')[0].line).toContain('An invented story');
    expect(read('manifest.json').series[0]).toMatchObject({ id: 'walk', count: 2 });
    expect(read('posts/fb-100002.json').series).toMatchObject({ prev: null, next: { slug: 'fb-100001', part: 2 } });
    expect(read('posts/fb-100002.json').related).toEqual([]);
  });

  it('changes nothing when run again', async () => {
    const knowledge = knowledgeFor(['100001', '100002']);
    await build(posts, knowledge);
    expect(await build(posts, knowledge)).toMatchObject({ written: 0, removed: 0 });
  });

  it('keeps posts and pictures when the saved copy on this computer is gone', async () => {
    const knowledge = knowledgeFor(['100001', '100002']);
    await build(posts, knowledge);
    expect(await build([], knowledge)).toMatchObject({ posts: 2, pictures: 4, written: 0 });
    expect(await build([post('100002', '2024-02-05T10:00:00Z', ['gone'])], knowledge)).toMatchObject({ posts: 2, pictures: 4 });
  });

  it('takes a hidden post and its pictures off the site', async () => {
    const knowledge = knowledgeFor(['100001', '100002']);
    await build(posts, knowledge);
    knowledge.posts['100001'].hidden = true;
    expect(await build(posts, knowledge)).toMatchObject({ posts: 1, pictures: 2 });
    expect(existsSync(join(dir, 'out', 'posts', 'fb-100001.json'))).toBe(false);
    expect(existsSync(join(dir, 'out', 'months', '2024-01.json'))).toBe(false);
  });

  it('tags a post nobody has catalogued and leaves short posts out', async () => {
    const knowledge = emptyKnowledge();
    const result = await build([post('100003', '2024-03-01T10:00:00Z'), { ...post('100004', '2024-03-02T10:00:00Z'), text: 'Hello' }], knowledge);
    expect(result.posts).toBe(1);
    expect(knowledge.posts['100003']).toMatchObject({ auto: true, genre: 'other' });
  });
});

describe('teaser', () => {
  const series = { match: ['அட்சர நதி'] };
  it('skips the series name, the number and her name', () => {
    expect(teaser('அட்சர நதி - 3\n\nரம்யா வாசுதேவன்\n\nபுதிய வரி இங்கே', series)).toBe('புதிய வரி இங்கே');
    expect(teaser('அட்சர நதி - 2 லா. ச. ராவின் உலகம்', series)).toBe('லா. ச. ராவின் உலகம்');
  });
  it('removes Markdown escapes', () => {
    expect(teaser('\\"Hello\\" she said\\\nand left', series)).toBe('"Hello" she said');
  });
});
