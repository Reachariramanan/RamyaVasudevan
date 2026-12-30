import { describe, it, expect } from 'vitest';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { exportPosts, fetchSavedFirst } from './local.mjs';

const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const post = { id: '1234567890', url: 'https://www.facebook.com/x/posts/1', createdAt: '2026-12-12T10:00:00.000Z', text: 'அன்புடன்\n\n*as written*', images: ['https://a.fbcdn.net/v/99_n.jpg?sig=one'] };

describe('local copy', () => {
  it('writes a readable file and each picture once, and reuses them for a later upload', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'local-'));
    let downloads = 0;
    const fetchImpl = async () => { downloads++; return { ok: true, arrayBuffer: async () => png }; };
    await exportPosts([post], dir, fetchImpl);
    await exportPosts([{ ...post, images: ['https://a.fbcdn.net/v/99_n.jpg?sig=two'] }], dir, fetchImpl);
    expect(downloads).toBe(1);
    expect(readdirSync(join(dir, 'images'))).toEqual(['99_n.png']);
    const file = readFileSync(join(dir, '2026-12-12-1234567890.md'), 'utf8');
    expect(file).toContain('source: https://www.facebook.com/x/posts/1');
    expect(file).toContain('- images/99_n.png');
    expect(file).toContain('அன்புடன்\n\n*as written*');
    const expired = async () => ({ ok: false, status: 403 });
    const res = await fetchSavedFirst(dir, expired)('https://a.fbcdn.net/v/99_n.jpg?sig=three');
    expect(Buffer.from(await res.arrayBuffer())).toEqual(png);
    await exportPosts([{ ...post, id: '2', createdAt: '2026-05-23T20:00:00.000Z', images: [] }], dir, fetchImpl);
    expect(readdirSync(dir)).toContain('2026-05-24-2.md');
    rmSync(dir, { recursive: true });
  });
});
