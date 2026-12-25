// Posts are plain Markdown files with a YAML header. Keeping this format simple is what
// makes the content portable: any static-site generator or CMS can read it.
import YAML from 'yaml';

const FENCE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

export function parsePost(text) {
  const m = FENCE.exec(text || '');
  if (!m) return { meta: {}, body: String(text || '') };
  let meta = {};
  try {
    meta = YAML.parse(m[1]) ?? {};
  } catch {
    meta = {};
  }
  if (typeof meta !== 'object' || Array.isArray(meta)) meta = {};
  // stringifyPost adds one blank line after the header and one newline at the end; undo both
  return { meta, body: m[2].replace(/^\r?\n/, '').replace(/\r?\n$/, '') };
}

export function stringifyPost(meta, body) {
  const header = YAML.stringify(meta, { lineWidth: 0 }).trimEnd();
  return `---\n${header}\n---\n\n${String(body || '').trim()}\n`;
}
