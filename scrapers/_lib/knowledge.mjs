// The knowledge graph of the archive, in scrapers/knowledge/<source>.json:
//   labels.<kind>.<id> = { en, ta }                       the tags (concepts, people, places, works)
//   posts.<postId>     = { genre, type, concepts: [ids], people, places, works, summary, series, part }
//   series.<id>        = { ta, en, about, match: [words that open each part] }  (the playlists)
// Edit a post's entry to change its genre or tags; add "hidden": true to take it off the site.
// Subagents write it (see INSTRUCTIONS.md beside it); posts they have not seen are tagged here
// by matching words, and marked "auto": true.
import { isGenre } from '../../src/data/genres.js';
import { TAG_KINDS, fold } from '../../src/data/archive.js';

const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const LIMITS = { concepts: 7, people: 8, places: 5, works: 6 };

export const emptyKnowledge = () => ({ labels: Object.fromEntries(TAG_KINDS.map((k) => [k, {}])), series: {}, posts: {} });

/**
 * Join the subagents' batch files. `aliases` maps "kind:id" to the id it should become, or to ""
 * to drop the tag altogether.
 */
export function mergeBatches(batches, aliases = {}, into = emptyKnowledge()) {
  const rename = (kind, id) => aliases[`${kind}:${id}`] ?? id;
  for (const batch of batches) {
    for (const [id, entry] of Object.entries(batch.posts || {})) {
      const out = {
        genre: isGenre(entry.genre) ? entry.genre : 'other',
        type: String(entry.type || 'note'),
        summary: String(entry.summary || ''),
      };
      for (const kind of TAG_KINDS) {
        const ids = (entry[kind] || []).map((tag) => rename(kind, tag)).filter((tag) => ID_RE.test(tag));
        out[kind] = [...new Set(ids)].slice(0, LIMITS[kind]);
        for (const [i, tag] of out[kind].entries()) {
          // Take the label written for this id; an alias target keeps the label it already has.
          const written = batch.labels?.[kind]?.[tag] || batch.labels?.[kind]?.[(entry[kind] || [])[i]];
          if (!into.labels[kind][tag] && written) into.labels[kind][tag] = { en: written.en || tag, ta: written.ta || '' };
        }
      }
      into.posts[id] = out;
    }
  }
  return oneTagPerName(into);
}

/** "Krishna" or "Ramayana" filed both as a theme and as a person or work would show twice on a post. */
function oneTagPerName(knowledge) {
  for (const id of Object.keys(knowledge.labels.concepts)) {
    const kind = ['people', 'works', 'places'].find((k) => knowledge.labels[k][id]);
    if (!kind) continue;
    for (const entry of Object.values(knowledge.posts)) {
      if (!entry.concepts.includes(id)) continue;
      entry.concepts = entry.concepts.filter((c) => c !== id);
      if (!entry[kind].includes(id)) entry[kind].push(id);
    }
    delete knowledge.labels.concepts[id];
  }
  return knowledge;
}

/** Problems that would make the site wrong, as readable lines. */
export function validateKnowledge(knowledge, ids) {
  const problems = [];
  for (const id of ids) {
    const entry = knowledge.posts[id];
    if (!entry) problems.push(`${id}: no entry`);
    else if (!isGenre(entry.genre)) problems.push(`${id}: unknown genre "${entry.genre}"`);
  }
  for (const [id, entry] of Object.entries(knowledge.posts)) {
    if (entry.series && !knowledge.series?.[entry.series]) problems.push(`${id}: unknown series "${entry.series}"`);
    if (entry.series && !Number.isFinite(entry.part)) problems.push(`${id}: series without a part number`);
    for (const kind of TAG_KINDS) {
      for (const tag of entry[kind] || []) {
        if (!knowledge.labels[kind]?.[tag]) problems.push(`${id}: no label for ${kind} "${tag}"`);
      }
    }
  }
  return problems;
}

// Genre for an unreviewed post, from the concepts found in it; the first match wins.
const GENRE_HINTS = [
  ['events', ['events', 'awards']],
  ['parenting', ['parenting', 'children', 'school', 'education']],
  ['books', ['books', 'reading']],
  ['culture', ['devotion', 'temples', 'krishna', 'shiva', 'devi', 'ramayana', 'mahabharata', 'bhakti-literature', 'festivals']],
];

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * A new part of a serial: the series name near the start, then its number. Punctuation and spacing
 * inside the name vary between parts, so only the letters have to line up.
 */
export function findSeries(text, series = {}) {
  const opening = String(text || '').normalize('NFC').slice(0, 200);
  for (const [id, { match = [] }] of Object.entries(series)) {
    for (const name of match) {
      const words = name.normalize('NFC').split(/\s+/).map(escapeRe).join('[^\\p{L}\\p{M}\\p{N}]*');
      const found = opening.match(new RegExp(`${words}[^0-9]{0,40}?([0-9]{1,3})`, 'iu'));
      if (found) return { series: id, part: Number(found[1]) };
    }
  }
  return {};
}

/** Word matching against the labels already in use: a stand-in until subagents read the post. */
export function autoTag(text, labels, series) {
  const haystack = fold(text);
  const out = { genre: 'other', type: 'note', summary: '', auto: true };
  for (const kind of TAG_KINDS) {
    out[kind] = Object.entries(labels[kind] || {})
      .map(([id, { en, ta }]) => {
        const english = en ? haystack.match(new RegExp(`(?<![a-z])${escapeRe(fold(en))}(?![a-z])`, 'g'))?.length || 0 : 0;
        // Tamil endings join on to the word, so a plain substring is the right match there.
        const tamil = ta ? haystack.split(fold(ta)).length - 1 : 0;
        return [id, english + tamil];
      })
      .filter(([, n]) => n > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, LIMITS[kind])
      .map(([id]) => id);
  }
  out.genre = GENRE_HINTS.find(([, ids]) => ids.some((id) => out.concepts.includes(id)))?.[0] || 'other';
  return { ...out, ...findSeries(text, series) };
}
