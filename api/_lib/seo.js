// Pure helpers for per-post social-preview tags and the sitemap. No I/O, so they are unit-tested.

export const esc = (s) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const STATIC_PAGES = ['/', '/about', '/under-the-tree', '/books', '/media', '/impact', '/gallery', '/blog', '/contact', '/sources'];

/**
 * Rewrites the head of the built index.html for one post. Each replacement targets a tag that
 * exists in index.html; a tag that is missing is added so previews never silently fall back.
 */
export function injectPostMeta(html, { origin, slug, title, description, image }) {
  const url = `${origin}/blog/${slug}`;
  const img = image ? (image.startsWith('http') ? image : origin + image) : `${origin}/assets/images/ramya-vasudevan-og.jpg`;
  const fullTitle = `${title} — Ramya Vasudevan`;

  const set = (re, tag) => (re.test(html) ? (html = html.replace(re, tag)) : (html = html.replace('</head>', `  ${tag}\n</head>`)));
  set(/<title>[\s\S]*?<\/title>/, `<title>${esc(fullTitle)}</title>`);
  set(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(description)}">`);
  set(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${esc(url)}">`);
  set(/<meta property="og:type"[^>]*>/, `<meta property="og:type" content="article">`);
  set(/<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${esc(url)}">`);
  set(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(fullTitle)}">`);
  set(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(description)}">`);
  set(/<meta property="og:image"[^>]*>/, `<meta property="og:image" content="${esc(img)}">`);
  return html;
}

export function buildSitemap(origin, posts) {
  const urls = STATIC_PAGES.map((p) => `  <url><loc>${esc(origin + (p === '/' ? '/' : p))}</loc></url>`);
  for (const p of posts) {
    const last = (p.updatedAt || p.date || '').slice(0, 10);
    urls.push(`  <url><loc>${esc(`${origin}/blog/${p.slug}`)}</loc>${last ? `<lastmod>${esc(last)}</lastmod>` : ''}</url>`);
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}
