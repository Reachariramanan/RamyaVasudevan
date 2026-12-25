import { describe, it, expect } from 'vitest';
import { injectPostMeta, buildSitemap, esc } from './seo.js';
import { cleanSettings, cleanMediaItem, cleanMediaList, cleanFeatured, youtubeId } from './site.js';

const SHELL = `<!doctype html><html><head>
<meta name="description" content="generic">
<link rel="canonical" href="https://ramyavasudevan.com/">
<meta property="og:type" content="website">
<meta property="og:url" content="https://ramyavasudevan.com/">
<meta property="og:title" content="generic">
<meta property="og:description" content="generic">
<meta property="og:image" content="https://ramyavasudevan.com/assets/images/ramya-vasudevan-og.jpg">
<title>generic</title></head><body><div id="root"></div></body></html>`;

describe('injectPostMeta', () => {
  const html = injectPostMeta(SHELL, {
    origin: 'https://ramyavasudevan.com', slug: 'my-post', title: 'My "quoted" <b>post</b>',
    description: 'A & B', image: '/api/img/202612/abc.webp',
  });
  it('rewrites every preview tag for the post', () => {
    expect(html).toContain('<title>My &quot;quoted&quot; &lt;b&gt;post&lt;/b&gt; — Ramya Vasudevan</title>');
    expect(html).toContain('<link rel="canonical" href="https://ramyavasudevan.com/blog/my-post">');
    expect(html).toContain('<meta property="og:type" content="article">');
    expect(html).toContain('<meta property="og:image" content="https://ramyavasudevan.com/api/img/202612/abc.webp">');
    expect(html).toContain('<meta name="description" content="A &amp; B">');
    expect(html).not.toContain('generic');
  });
  it('escapes HTML so a title cannot inject markup', () => {
    expect(html).not.toContain('<b>post</b>');
  });
  it('adds a missing tag instead of skipping it, and falls back to the default image', () => {
    const out = injectPostMeta('<html><head><title>x</title></head></html>', { origin: 'https://o', slug: 's', title: 't', description: 'd' });
    expect(out).toContain('og:image" content="https://o/assets/images/ramya-vasudevan-og.jpg"');
  });
  it('escapes quotes and angle brackets', () => expect(esc('"<&>')).toBe('&quot;&lt;&amp;&gt;'));
});

describe('sitemap', () => {
  it('lists static pages and posts', () => {
    const xml = buildSitemap('https://ramyavasudevan.com', [{ slug: 'a-b', date: '2026-12-01T00:00:00Z' }]);
    expect(xml).toContain('<loc>https://ramyavasudevan.com/</loc>');
    expect(xml).toContain('<loc>https://ramyavasudevan.com/blog</loc>');
    expect(xml).toContain('<loc>https://ramyavasudevan.com/blog/a-b</loc><lastmod>2026-12-01</lastmod>');
    expect(xml).not.toContain('purple');
  });
});

describe('site documents', () => {
  it('accepts only a 6-digit hex background', () => {
    expect(cleanSettings({ background: '#F2DFB9', defaultTheme: 'pulli-kolam' })).toEqual({ background: '#f2dfb9', defaultTheme: 'pulli-kolam' });
    expect(cleanSettings({ background: 'red; background:url(x)', defaultTheme: 'A B' })).toEqual({ background: '', defaultTheme: '' });
    expect(cleanSettings({ background: '#fff' }).background).toBe('');
  });
  it('rejects media with unsafe or missing URLs', () => {
    expect(cleanMediaItem({ title: 'x', url: 'javascript:alert(1)' })).toBeNull();
    expect(cleanMediaItem({ title: '', url: 'https://youtu.be/abcdefghijk' })).toBeNull();
    const ok = cleanMediaItem({ title: ' Talk ', url: 'https://youtu.be/abcdefghijk', type: 'speech', date: '2026-01-02', thumb: 'data:image/png;base64,xx' });
    expect(ok).toMatchObject({ title: 'Talk', type: 'speech', thumb: '' });
    expect(cleanMediaItem({ title: 't', url: 'https://x.co', type: 'weird' }).type).toBe('video');
  });
  it('dedupes media ids and caps the featured list', () => {
    const items = cleanMediaList([{ id: 'same-id', title: 'a', url: 'https://x.co/1' }, { id: 'same-id', title: 'b', url: 'https://x.co/2' }]);
    expect(items).toHaveLength(1);
    expect(cleanFeatured(Array.from({ length: 30 }, (_, i) => ({ kind: 'media', ref: `r${i}` })))).toHaveLength(12);
    expect(cleanFeatured([{ kind: 'post', ref: '' }, { kind: 'x', ref: 'a' }])).toEqual([{ kind: 'post', ref: 'a' }]);
  });
  it('extracts YouTube ids from every common URL shape and nothing else', () => {
    const id = 'umt11vICOFk';
    for (const u of [`https://www.youtube.com/watch?v=${id}`, `https://youtu.be/${id}`, `https://m.youtube.com/watch?v=${id}&t=5`, `https://www.youtube.com/embed/${id}`, `https://www.youtube.com/shorts/${id}`]) {
      expect(youtubeId(u)).toBe(id);
    }
    for (const u of ['https://evil.com/watch?v=' + id, 'https://youtube.com.evil.com/watch?v=' + id, 'not a url', 'https://www.youtube.com/watch?v=short']) {
      expect(youtubeId(u)).toBeNull();
    }
  });
});
