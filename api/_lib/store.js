// Reading and writing blog posts in Blob. All content is plain files, so this layer is the only
// place that knows the layout:
//   blog/index.json                 derived list of published posts (can always be rebuilt)
//   blog/posts/<slug>/post.md       a published post
//   drafts/<id>.md                  a draft
import { readJson, readText, writeJson, writeText, remove, listAll } from './blob.js';
import { parsePost, stringifyPost } from './frontmatter.js';
import { cleanSource } from '../../src/data/sources.js';
import { cleanMeta, cleanBody, indexEntry, sortNewestFirst, slugify, isValidSlug, isDraftId, newDraftId } from './posts.js';
import { HttpError } from './http.js';

const INDEX = 'blog/index.json';
const postPath = (slug) => `blog/posts/${slug}/post.md`;
const draftPath = (id) => `drafts/${id}.md`;

export const getIndex = async () => ((await readJson(INDEX, { posts: [] })) || { posts: [] }).posts || [];

async function saveIndex(posts) {
  await writeJson(INDEX, { posts: sortNewestFirst(posts) }, { cacheSeconds: 60 });
}

export async function upsertIndex(entry) {
  const posts = (await getIndex()).filter((p) => p.slug !== entry.slug);
  posts.push(entry);
  await saveIndex(posts);
}

export async function dropFromIndex(slug) {
  await saveIndex((await getIndex()).filter((p) => p.slug !== slug));
}

/** The index is derived data: rebuild it from the post files if it is ever lost or stale. */
export async function rebuildIndex() {
  const files = (await listAll('blog/posts/')).filter((b) => b.pathname.endsWith('/post.md'));
  const entries = [];
  for (const f of files) {
    const slug = f.pathname.split('/')[2];
    const text = await readText(f.pathname);
    if (!text) continue;
    const { meta, body } = parsePost(text);
    entries.push(indexEntry(slug, { ...cleanMeta(meta), publishedAt: meta.publishedAt }, body));
  }
  await saveIndex(entries);
  return entries.length;
}

export async function readPublished(slug) {
  if (!isValidSlug(slug)) return null;
  const text = await readText(postPath(slug));
  if (text == null) return null;
  const { meta, body } = parsePost(text);
  return { meta, body };
}

export async function listDrafts() {
  const files = (await listAll('drafts/'))
    .filter((b) => b.pathname.endsWith('.md'))
    .map((f) => ({ ...f, id: f.pathname.slice('drafts/'.length, -'.md'.length) }))
    .filter((f) => isDraftId(f.id));
  const out = [];
  // Read in small batches: an import can leave hundreds of drafts.
  for (let i = 0; i < files.length; i += 20) {
    out.push(...(await Promise.all(files.slice(i, i + 20).map(async (f) => {
      const { meta } = parsePost((await readText(f.pathname)) || '');
      return {
        id: f.id,
        title: meta.title || '',
        excerpt: meta.excerpt || '',
        genre: meta.genre || '',
        source: meta.source || null,
        date: meta.publishAt || '',
        updatedAt: meta.updatedAt || f.uploadedAt,
      };
    }))));
  }
  return out.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
}

/** Load a post for editing: draft ids look like d1abc..., anything else is a published slug. */
export async function loadForEdit(id) {
  if (isDraftId(id)) {
    const text = await readText(draftPath(id));
    if (text == null) return null;
    const { meta, body } = parsePost(text);
    return { id, status: 'draft', meta, body };
  }
  const post = await readPublished(id);
  return post ? { id, status: 'published', ...post } : null;
}

export async function createDraft(metaIn = {}, bodyIn = '', { id = newDraftId() } = {}) {
  if (!isDraftId(id)) throw new HttpError(400, 'Bad id');
  const meta = { ...cleanMeta(metaIn), updatedAt: new Date().toISOString() };
  await writeText(draftPath(id), stringifyPost(meta, cleanBody(bodyIn)), { cacheSeconds: 60 });
  return id;
}

export async function saveExisting(id, metaIn, bodyIn) {
  const current = await loadForEdit(id);
  if (!current) throw new HttpError(404, 'Post not found');
  const body = cleanBody(bodyIn);
  const now = new Date().toISOString();
  // Where a post came from is fixed: whatever the editor sends, the stored source stays.
  const { source: _ignored, ...cleaned } = cleanMeta(metaIn);
  const source = cleanSource(current.meta.source);
  if (source) cleaned.source = source;

  if (current.status === 'draft') {
    await writeText(draftPath(id), stringifyPost({ ...cleaned, updatedAt: now }, body));
    return { id, status: 'draft' };
  }
  // Published: the slug is permanent (links and shares depend on it).
  const meta = { ...cleaned, slug: id, publishedAt: current.meta.publishedAt, updatedAt: now };
  if (!meta.title) throw new HttpError(400, 'A published post needs a title');
  await writeText(postPath(id), stringifyPost(meta, body));
  await upsertIndex(indexEntry(id, meta, body));
  return { id, status: 'published' };
}

async function uniqueSlug(wanted) {
  // A slug shaped like a draft id (e.g. "documentation") would be mistaken for a draft.
  const base = isDraftId(wanted) ? `${wanted}-post` : wanted;
  let slug = base;
  for (let n = 2; n < 50; n++) {
    if ((await readText(postPath(slug))) === null) return slug;
    slug = `${base.slice(0, 70)}-${n}`;
  }
  throw new HttpError(409, 'Could not find a free address for this post');
}

export async function publishDraft(id, publishAtIn) {
  const draft = await loadForEdit(id);
  if (!draft || draft.status !== 'draft') throw new HttpError(404, 'Draft not found');
  const meta = cleanMeta({ ...draft.meta, ...(publishAtIn ? { publishAt: publishAtIn } : {}) });
  if (!meta.title) throw new HttpError(400, 'Please add a title before publishing');
  if (!draft.body.trim()) throw new HttpError(400, 'Please write something before publishing');
  if (meta.source && !meta.genre) throw new HttpError(400, 'Please choose a genre before publishing');
  const slug = await uniqueSlug(meta.slug || slugify(meta.title));
  const now = new Date().toISOString();
  const finalMeta = { ...meta, slug, publishedAt: now, updatedAt: now };
  await writeText(postPath(slug), stringifyPost(finalMeta, draft.body));
  await upsertIndex(indexEntry(slug, finalMeta, draft.body));
  await remove(draftPath(id));
  return { slug };
}

export async function unpublish(slug) {
  const post = await readPublished(slug);
  if (!post) throw new HttpError(404, 'Post not found');
  const id = newDraftId();
  const meta = { ...cleanMeta({ ...post.meta, slug }), updatedAt: new Date().toISOString() };
  await writeText(draftPath(id), stringifyPost(meta, post.body));
  await remove(postPath(slug));
  await dropFromIndex(slug);
  return { id };
}

export async function deletePost(id) {
  if (isDraftId(id)) return remove(draftPath(id));
  if (!isValidSlug(id)) throw new HttpError(400, 'Bad id');
  await remove(postPath(id));
  await dropFromIndex(id);
}
