// Turns the plain text of a social post into blog fields. Pure functions, unit-tested.

const URL_SPLIT = /(https?:\/\/[^\s<>]*[^\s<>.,;:!?'")\]}])/g;
const HASHTAG = /(?<![\p{L}\p{N}_])#([\p{L}\p{M}\p{N}_]+)/gu;

export const normalize = (text) => String(text || '').replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').trim();

function escapeLine(line) {
  const escaped = line
    .split(URL_SPLIT)
    .map((part, i) => (i % 2
      ? `<${part}>` // autolink: stays clickable, and a lone YouTube link still becomes a player
      : part.replace(/[\\`*_[\]<>~]/g, '\\$&').replace(/&(?=#?\w+;)/g, '\\&')))
    .join('');
  return escaped
    .replace(/^([#+=-])/, '\\$1') // would start a heading, list or rule
    .replace(/^(\d{1,9})([.)])(?=\s|$)/, '$1\\$2');
}

/** Plain text to Markdown that reads the same: blank lines split paragraphs, single newlines stay. */
export function toMarkdown(text) {
  return normalize(text)
    .split(/\n\s*\n/)
    .map((para) => para.split('\n').map((l) => l.trim()).filter(Boolean).map(escapeLine).join('\\\n'))
    .filter(Boolean)
    .join('\n\n');
}

/** Cut at a word boundary, never through a Tamil letter and its vowel sign. */
export function shorten(text, max) {
  const chars = [...new Intl.Segmenter('ta', { granularity: 'grapheme' }).segment(text)].map((s) => s.segment);
  if (chars.length <= max) return text;
  const cut = chars.slice(0, max).join('');
  const space = cut.lastIndexOf(' ');
  return `${(space > cut.length / 2 ? cut.slice(0, space) : cut).replace(/[\s,;:–—-]+$/, '')}…`;
}

const plain = (line) => line.replace(URL_SPLIT, ' ').replace(HASHTAG, ' ').replace(/\s+/g, ' ').trim();

export function makeTitle(text, date, platform = 'Facebook') {
  const line = normalize(text).split('\n').map(plain).find((l) => /[\p{L}\p{N}]/u.test(l));
  if (!line) {
    const day = new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });
    return `${platform} post, ${day}`;
  }
  const sentence = line.match(/^.{12,80}?[.!?](?=\s|$)/)?.[0];
  return shorten(sentence ? sentence.replace(/\.$/, '') : line, 80);
}

export const makeExcerpt = (text) => shorten(plain(normalize(text).replace(/\n+/g, ' ')), 200);

export const hashtags = (text) =>
  [...new Set([...normalize(text).replace(URL_SPLIT, ' ').matchAll(HASHTAG)].map((m) => m[1].slice(0, 40)))].slice(0, 10);
