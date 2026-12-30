// npm run archive: rebuild public/archive from the posts saved on this computer and the knowledge
// file. Reads and writes local files only.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { root } from '../scripts/load-env.mjs';
import { loadPosts } from './_lib/saved.mjs';
import { localDir, pictureName } from './_lib/local.mjs';
import { buildArchive } from './_lib/archive.mjs';
import { emptyKnowledge, validateKnowledge } from './_lib/knowledge.mjs';
import { pictureConverter } from './_lib/pictures.mjs';

const knowledgeFile = (source) => join(root, 'scrapers', 'knowledge', `${source}.json`);

export async function archive(source = 'fb') {
  const file = knowledgeFile(source);
  const knowledge = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : emptyKnowledge();

  const folder = join(localDir(source), 'images');
  const saved = new Map((existsSync(folder) ? readdirSync(folder) : []).map((f) => [f.slice(0, f.lastIndexOf('.')), join(folder, f)]));

  const converter = pictureConverter();
  let result;
  try {
    result = await buildArchive({
      posts: loadPosts(source),
      knowledge,
      outDir: join(root, 'public', 'archive'),
      pictureFile: (url) => saved.get(pictureName(url)),
      convert: converter.convert,
    });
  } finally {
    await converter.close();
  }

  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(knowledge, null, 1)}\n`);

  console.log(`\nArchive: ${result.posts} posts, ${result.pictures} picture files; ${result.written} data files changed, ${result.removed} removed.`);
  for (const w of result.warnings) console.log(`  warning: ${w}`);
  if (result.autoTagged.length) {
    console.log(`  ${result.autoTagged.length} new post(s) tagged by word matching. Ask Claude Code to categorise them properly.`);
  }
  const problems = validateKnowledge(knowledge, []);
  for (const p of problems.slice(0, 10)) console.log(`  knowledge file: ${p}`);
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  archive(process.argv[2]).catch((e) => {
    console.error(`\nFailed: ${e.message}`);
    process.exitCode = 1;
  });
}
