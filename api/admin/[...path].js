// Everything below requires Ramya's signed-in session. State-changing calls also check the origin.
//   GET    /api/admin/posts                     drafts + published
//   POST   /api/admin/posts                     new draft
//   GET    /api/admin/posts/<id>                load for editing (draft id or published slug)
//   PUT    /api/admin/posts/<id>                save
//   POST   /api/admin/posts/<id>/publish        publish a draft (optionally scheduled)
//   POST   /api/admin/posts/<id>/unpublish      move a published post back to drafts
//   DELETE /api/admin/posts/<id>
//   POST   /api/admin/reindex                   rebuild blog/index.json from the post files
//   POST   /api/admin/upload                    image upload (browser sends a resized WebP as base64)
//   PUT    /api/admin/settings | media | featured
//   POST   /api/admin/oembed                    title + thumbnail for a YouTube link
//   GET    /api/admin/usage                     storage used
//   GET    /api/admin/export                    zip of every file (posts, images, settings)
import { randomBytes } from 'node:crypto';
import { zipSync, strToU8 } from 'fflate';
import { route, send, allow, readBody, segments, HttpError } from '../_lib/http.js';
import { requireAdmin, requireAdminWrite } from '../_lib/auth.js';
import { readBlob, writeBlob, writeJson, listAll } from '../_lib/blob.js';
import {
  getIndex, listDrafts, loadForEdit, createDraft, saveExisting, publishDraft, unpublish, deletePost, rebuildIndex,
} from '../_lib/store.js';
import { cleanSettings, cleanMediaList, cleanFeatured, youtubeId } from '../_lib/site.js';

const NO_STORE = { 'Cache-Control': 'no-store' };
const MAX_IMAGE_BYTES = 1_500_000;
const STORAGE_LIMIT_BYTES = 1_000_000_000; // Hobby plan: 1 GB

function sniffImage(buf) {
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  return null;
}

async function handleUpload(req, res) {
  const { data } = await readBody(req, 2_400_000);
  if (typeof data !== 'string') throw new HttpError(400, 'No image received');
  const buf = Buffer.from(data, 'base64');
  if (buf.length === 0 || buf.length > MAX_IMAGE_BYTES) throw new HttpError(413, 'Image is too large (max 1.5 MB after resizing)');
  const ext = sniffImage(buf); // trust the bytes, not the file name the browser sent
  if (!ext) throw new HttpError(415, 'Only WebP, JPEG or PNG images are allowed');
  const month = new Date().toISOString().slice(0, 7).replace('-', '');
  const name = `${randomBytes(8).toString('hex')}.${ext}`;
  await writeBlob(`img/${month}/${name}`, buf, {
    contentType: { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png' }[ext],
    cacheSeconds: 31536000,
  });
  return send(res, 200, { url: `/api/img/${month}/${name}` }, NO_STORE);
}

async function handleOembed(req, res) {
  const { url } = await readBody(req);
  const id = youtubeId(url);
  if (!id) throw new HttpError(400, 'Please paste a YouTube link');
  // Fixed host + a validated 11-character id: nothing the browser sends can steer this request.
  const r = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}&format=json`);
  if (!r.ok) throw new HttpError(404, 'YouTube could not find that video (is it private?)');
  const j = await r.json();
  return send(res, 200, {
    id,
    url: `https://www.youtube.com/watch?v=${id}`,
    title: String(j.title || ''),
    source: String(j.author_name || ''),
    thumb: `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
  }, NO_STORE);
}

async function handleExport(res) {
  const files = {};
  for (const folder of ['blog/', 'drafts/', 'img/', 'site/']) {
    for (const f of await listAll(folder)) {
      const blob = await readBlob(f.pathname);
      if (blob) files[f.pathname] = new Uint8Array(await new Response(blob.stream).arrayBuffer());
    }
  }
  files['README.txt'] = strToU8(
    'Export of ramyavasudevan.com content.\n' +
    'blog/posts/<slug>/post.md  published posts (Markdown with a YAML header)\n' +
    'drafts/                    unpublished drafts\n' +
    'img/                       images; posts refer to them as /api/img/<yyyymm>/<file>\n' +
    'site/                      settings.json, media.json, featured.json\n'
  );
  const zip = Buffer.from(zipSync(files, { level: 6 }));
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="ramya-site-export-${new Date().toISOString().slice(0, 10)}.zip"`);
  res.setHeader('Cache-Control', 'no-store');
  res.end(zip);
}

export default route(async (req, res) => {
  const [section, id, action] = segments(req, 'admin');
  const write = req.method !== 'GET' && req.method !== 'HEAD';
  if (write) await requireAdminWrite(req);
  else await requireAdmin(req);

  if (section === 'posts') {
    if (!id) {
      if (req.method === 'GET') {
        const published = (await getIndex()).map((p) => ({ ...p, scheduled: new Date(p.date) > new Date() }));
        return send(res, 200, { drafts: await listDrafts(), published }, NO_STORE);
      }
      allow(req, ['POST']);
      const { meta, body } = await readBody(req);
      return send(res, 201, { id: await createDraft(meta, body) }, NO_STORE);
    }
    if (!action) {
      if (req.method === 'GET') {
        const post = await loadForEdit(id);
        if (!post) throw new HttpError(404, 'Post not found');
        return send(res, 200, post, NO_STORE);
      }
      if (req.method === 'PUT') {
        const { meta, body } = await readBody(req);
        return send(res, 200, await saveExisting(id, meta, body), NO_STORE);
      }
      allow(req, ['DELETE']);
      await deletePost(id);
      return send(res, 200, { ok: true }, NO_STORE);
    }
    allow(req, ['POST']);
    if (action === 'publish') {
      const { publishAt } = await readBody(req);
      return send(res, 200, await publishDraft(id, publishAt), NO_STORE);
    }
    if (action === 'unpublish') return send(res, 200, await unpublish(id), NO_STORE);
  }

  if (section === 'reindex') {
    allow(req, ['POST']);
    return send(res, 200, { count: await rebuildIndex() }, NO_STORE);
  }
  if (section === 'upload') {
    allow(req, ['POST']);
    return handleUpload(req, res);
  }
  if (section === 'oembed') {
    allow(req, ['POST']);
    return handleOembed(req, res);
  }
  if (section === 'settings' || section === 'media' || section === 'featured') {
    allow(req, ['PUT']);
    const body = await readBody(req);
    if (section === 'settings') {
      const settings = cleanSettings(body);
      if (body.background && !settings.background) throw new HttpError(400, 'That background colour is too dark for the text to be readable.');
      await writeJson('site/settings.json', settings);
      return send(res, 200, settings, NO_STORE);
    }
    const items = section === 'media' ? cleanMediaList(body.items) : cleanFeatured(body.items);
    if (Array.isArray(body.items) && items.length < Math.min(body.items.length, section === 'media' ? 500 : 12)) {
      throw new HttpError(400, 'Some items were not valid (each needs a title and a web link starting with http).');
    }
    await writeJson(`site/${section}.json`, { items });
    return send(res, 200, { items }, NO_STORE);
  }
  if (section === 'usage') {
    allow(req, ['GET']);
    const files = await listAll('');
    const bytes = files.reduce((sum, f) => sum + (f.size || 0), 0);
    return send(res, 200, { bytes, limitBytes: STORAGE_LIMIT_BYTES, files: files.length }, NO_STORE);
  }
  if (section === 'export') {
    allow(req, ['GET']);
    return handleExport(res);
  }

  throw new HttpError(404, 'Not found');
});
