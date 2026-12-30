// Reads posts out of the JSON a Facebook timeline loads (embedded in the page, and fetched while
// scrolling). Pure functions, unit-tested. Facebook does not document this shape and changes it,
// so everything is found by key name rather than by a fixed path.

const tryJson = (s) => {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
};

/** A GraphQL response body: one JSON document per line. */
export const parseGraphql = (text) =>
  String(text).replace(/^for \(;;\);/, '').split(/\r?\n/).map((l) => l.trim() && tryJson(l)).filter(Boolean);

/** The JSON blocks embedded in the page HTML. */
export const parseHtmlJson = (html) =>
  [...String(html).matchAll(/<script type="application\/json"[^>]*>([\s\S]*?)<\/script>/g)]
    .map((m) => tryJson(m[1]))
    .filter(Boolean);

const isObject = (v) => v !== null && typeof v === 'object';
const SHARED = /^attached_story/; // somebody else's content, quoted inside her post
const IGNORE = /^(attached_story|feedback|comments?$|comment_rendering|ufi_)/;

const isStoryRoot = (o) =>
  typeof o.post_id === 'string' && /^\d{8,}$/.test(o.post_id)
  && ['comet_sections', 'message', 'actors', 'attachments', 'creation_time'].some((k) => k in o);

function* storyRoots(node) {
  if (!isObject(node)) return;
  if (!Array.isArray(node) && isStoryRoot(node)) yield node;
  for (const [key, value] of Object.entries(node)) {
    if (!SHARED.test(key)) yield* storyRoots(value);
  }
}

const PERMALINK = /^https:\/\/(www\.)?facebook\.com\/.*(\/posts\/|\/videos\/|\/reel\/|\/permalink|story_fbid=)/;
const IMAGE_KEYS = ['viewer_image', 'photo_image', 'large_share_image', 'image'];

function readPhoto(node, photos) {
  for (const key of IMAGE_KEYS) {
    const img = node[key];
    if (typeof img?.uri !== 'string') continue;
    const width = img.width || 0;
    const id = String(node.id || img.uri.split('?')[0]);
    if (!photos.has(id) || width > photos.get(id).width) photos.set(id, { uri: img.uri, width });
  }
}

/** Everything one story node says about its own post. */
function readStory(root) {
  const found = { id: root.post_id, text: '', actorId: '', created: 0, audience: '', url: '', isShare: false, photos: new Map() };

  const visit = (node, inAttachments) => {
    if (!isObject(node)) return;
    if (Array.isArray(node)) {
      for (const item of node) visit(item, inAttachments);
      return;
    }
    if (node !== root && typeof node.post_id === 'string' && node.post_id !== found.id) return;

    if (!found.text && typeof node.message?.text === 'string') found.text = node.message.text;
    if (!found.actorId && node.actors?.[0]?.id) found.actorId = String(node.actors[0].id);
    if (!found.created && typeof node.creation_time === 'number') found.created = node.creation_time;
    if (!found.audience && node.privacy_scope) {
      const scope = node.privacy_scope;
      found.audience = scope.description || scope.icon_image?.name || '';
    }
    if (!found.url) found.url = [node.wwwURL, node.permalink_url, node.url].find((u) => typeof u === 'string' && PERMALINK.test(u)) || '';
    if (inAttachments && node.__typename === 'Photo') readPhoto(node, found.photos);

    for (const [key, value] of Object.entries(node)) {
      if (SHARED.test(key) && isObject(value)) found.isShare = true;
      if (!IGNORE.test(key)) visit(value, inAttachments || /attachment|media/.test(key));
    }
  };

  visit(root, false);
  return found;
}

/**
 * Merge every story in the documents into `stories` (post id -> fields). One post arrives in several
 * pieces, so later documents only fill what is still blank. Returns the ids touched.
 */
export function collectStories(docs, stories = new Map()) {
  const touched = new Set();
  for (const doc of docs) {
    for (const root of storyRoots(doc)) {
      const next = readStory(root);
      const known = stories.get(next.id);
      touched.add(next.id);
      if (!known) {
        stories.set(next.id, next);
        continue;
      }
      for (const key of ['text', 'actorId', 'created', 'audience', 'url']) known[key] ||= next[key];
      known.isShare ||= next.isShare;
      for (const [id, photo] of next.photos) {
        if (!known.photos.has(id) || photo.width > known.photos.get(id).width) known.photos.set(id, photo);
      }
    }
  }
  return touched;
}

/** Only her own posts that are clearly Public. Returns why not, or ''. */
export function rejectReason(story, profileId) {
  if (!story.actorId || !story.created) return 'incomplete';
  if (story.actorId !== profileId) return 'written by someone else';
  if (!story.audience) return 'audience unknown';
  if (!/^(public|everyone)$/i.test(story.audience)) return 'not public';
  return '';
}

const isFacebookImage = (uri) => {
  try {
    const u = new URL(uri);
    return u.protocol === 'https:' && u.hostname.endsWith('.fbcdn.net');
  } catch {
    return false;
  }
};

export function toPost(story, profileId) {
  return {
    id: story.id,
    url: story.url || `https://www.facebook.com/${profileId}/posts/${story.id}`,
    createdAt: new Date(story.created * 1000).toISOString(),
    text: story.text,
    images: [...story.photos.values()].map((p) => p.uri).filter(isFacebookImage),
    isShare: story.isShare,
  };
}
