import { describe, it, expect } from 'vitest';
import { parsePost, stringifyPost } from './frontmatter.js';
import { slugify, isValidSlug, cleanMeta, cleanBody, isLive, sortNewestFirst, isDraftId, newDraftId, indexEntry, postImages } from './posts.js';

describe('front-matter', () => {
  it('round-trips meta and body, including Tamil, colons and quotes', () => {
    const meta = { title: 'அன்புடன்: a "quoted" title', tags: ['story', 'தமிழ்'], theme: 'sikku-kolam' };
    const body = '# Heading\n\nParagraph with **bold** and a --- rule below.\n\n---\n\nEnd.';
    const parsed = parsePost(stringifyPost(meta, body));
    expect(parsed.meta).toEqual(meta);
    expect(parsed.body).toBe(body);
  });

  it('treats text without a header as body only', () => {
    expect(parsePost('just text')).toEqual({ meta: {}, body: 'just text' });
  });

  it('survives a broken header', () => {
    expect(parsePost('---\n: : [\n---\nhello').body).toBe('hello');
  });
});

describe('slugs', () => {
  it('makes readable ASCII slugs', () => {
    expect(slugify('Reading, Slowly: Why Books Matter!')).toBe('reading-slowly-why-books-matter');
    expect(slugify('Café au lait')).toBe('cafe-au-lait');
  });
  it('falls back to a dated slug for Tamil-only titles', () => {
    const s = slugify('புத்தகம் ஒரு நண்பன்', new Date('2026-12-25T00:00:00Z'));
    expect(s).toMatch(/^post-20261225-[0-9a-f]{4}$/);
    expect(isValidSlug(s)).toBe(true);
  });
  it('validates slugs strictly', () => {
    for (const bad of ['', 'A', 'a b', '../x', 'a--b', '-a', 'a-', 'x'.repeat(81)]) expect(isValidSlug(bad)).toBe(false);
    expect(isValidSlug('good-slug-2')).toBe(true);
  });
  it('generates draft ids that validate', () => {
    expect(isDraftId(newDraftId())).toBe(true);
    expect(isDraftId('../etc/passwd')).toBe(false);
  });
});

describe('cleaning untrusted input', () => {
  it('keeps only known fields and enforces limits', () => {
    const m = cleanMeta({
      title: '  Hi  ', slug: 'ok-slug', excerpt: 'e'.repeat(1000), tags: ['a', 'a', ' b ', '', 'x'.repeat(100)],
      theme: 'pulli-kolam', cover: '/api/img/blog/a.webp', publishAt: '2026-12-25T10:00:00+05:30', isAdmin: true,
    });
    expect(m.title).toBe('Hi');
    expect(m.excerpt).toHaveLength(400);
    expect(m.tags).toEqual(['a', 'b', 'x'.repeat(40)]);
    expect(m.publishAt).toBe('2026-12-25T04:30:00.000Z');
    expect(m).not.toHaveProperty('isAdmin');
  });
  it('rejects external covers, bad slugs/themes and bad dates', () => {
    const m = cleanMeta({ slug: '../x', theme: 'Bad Theme!', cover: 'https://evil.example/x.png', publishAt: 'not a date' });
    expect(m).toMatchObject({ slug: '', theme: '', cover: '', publishAt: '' });
  });
  it('caps the body size and tolerates non-strings', () => {
    expect(cleanBody('x'.repeat(300_000))).toHaveLength(200_000);
    expect(cleanBody(undefined)).toBe('');
  });
});

describe('index + scheduling', () => {
  const now = Date.parse('2026-12-25T12:00:00Z');
  it('hides posts dated in the future and sorts newest first', () => {
    const a = { slug: 'a', date: '2026-12-01T00:00:00Z' };
    const b = { slug: 'b', date: '2026-12-20T00:00:00Z' };
    const future = { slug: 'f', date: '2027-01-01T00:00:00Z' };
    expect(isLive(future, now)).toBe(false);
    expect([a, b, future].filter((e) => isLive(e, now))).toHaveLength(2);
    expect(sortNewestFirst([a, future, b]).map((e) => e.slug)).toEqual(['f', 'b', 'a']);
  });
  it('lists a post’s own pictures for the gallery, cover first, each once', () => {
    const body = 'Text\n\n![](/api/img/202610/b.webp)\n![a \\] bracket](/api/img/202610/c.jpg "t")\n![](/api/img/202610/a.webp)\n![](https://elsewhere.example/x.png)';
    expect(postImages('/api/img/202610/a.webp', body)).toEqual(['/api/img/202610/a.webp', '/api/img/202610/b.webp', '/api/img/202610/c.jpg']);
    expect(postImages('', 'no pictures')).toEqual([]);
  });

  it('builds an index entry with reading time', () => {
    const e = indexEntry('s', { title: 'T', excerpt: 'x', tags: [], theme: '', cover: '', publishedAt: '2026-12-25T00:00:00Z' }, 'word '.repeat(360));
    expect(e).toMatchObject({ slug: 's', title: 'T', date: '2026-12-25T00:00:00Z', readingMinutes: 2 });
  });
});
