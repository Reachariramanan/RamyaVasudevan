import { describe, it, expect } from 'vitest';
import { cleanSettings, cleanMediaList, cleanFeatured, isReadableBackground } from './site.js';
import { SWATCHES } from '../../src/themes/swatches.js';
import { isReadableBackground as browserCheck } from '../../src/lib/siteTheme.js';

describe('site settings', () => {
  it('accepts light colours and refuses dark or malformed ones', () => {
    expect(cleanSettings({ background: '#F2DFB9' }).background).toBe('#f2dfb9');
    expect(cleanSettings({ background: '#101010' }).background).toBe('');
    expect(cleanSettings({ background: 'red' }).background).toBe('');
    expect(cleanSettings({ background: '#fff' }).background).toBe('');
  });

  it('agrees with the browser check and allows every swatch on offer', () => {
    for (const s of SWATCHES) expect(isReadableBackground(s.hex), s.name).toBe(true);
    for (const hex of ['#000000', '#101010', '#336655', '#ffffff', '#f2dfb9', '#d0a050', '#c0c0c0']) {
      expect(isReadableBackground(hex), hex).toBe(browserCheck(hex));
    }
  });
});

describe('media and featured lists', () => {
  it('drops non-http links and untitled items', () => {
    const out = cleanMediaList([
      { id: 'good-1', type: 'talk', title: 'Fine', url: 'https://youtu.be/abc' },
      { id: 'bad-js', title: 'x', url: 'javascript:alert(1)' },
      { id: 'no-title', url: 'https://example.com' },
    ]);
    expect(out.map((i) => i.id)).toEqual(['good-1']);
  });

  it('caps pinned items at 12', () => {
    const many = Array.from({ length: 20 }, (_, i) => ({ kind: 'post', ref: `p${i}` }));
    expect(cleanFeatured(many)).toHaveLength(12);
  });
});
