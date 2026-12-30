import { describe, it, expect } from 'vitest';
import { genreOf, genreLabel } from './genres.js';
import { cleanSource } from './sources.js';
import { cleanMeta, indexEntry } from '../../api/_lib/posts.js';

describe('genres and sources', () => {
  it('keeps only listed genres and files the rest under Other', () => {
    expect(cleanMeta({ genre: 'stories' }).genre).toBe('stories');
    expect(cleanMeta({ genre: '<x>' }).genre).toBe('');
    expect(genreOf({})).toBe('other');
    expect(genreLabel('books')).toBe('Books & Reading');
  });

  it('accepts only https links on the platform’s own domain', () => {
    const ok = { platform: 'facebook', url: 'https://www.facebook.com/a/posts/1' };
    expect(cleanSource(ok)).toEqual(ok);
    for (const url of ['http://www.facebook.com/a', 'https://facebook.com.evil.example/a', 'https://evilfacebook.com/a', 'javascript:alert(1)']) {
      expect(cleanSource({ platform: 'facebook', url })).toBeNull();
    }
    expect(cleanSource({ platform: 'constructor', url: ok.url })).toBeNull();
  });

  it('carries genre and source into the public index', () => {
    const source = { platform: 'facebook', url: 'https://www.facebook.com/a/posts/1' };
    const meta = cleanMeta({ title: 'T', genre: 'events', source, publishAt: '2026-10-01T00:00:00Z' });
    expect(indexEntry('t', meta, 'body')).toMatchObject({ genre: 'events', source, date: '2026-10-01T00:00:00.000Z' });
    expect(cleanMeta({})).not.toHaveProperty('source');
  });
});
