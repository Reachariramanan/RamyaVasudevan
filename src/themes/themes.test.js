import { describe, it, expect } from 'vitest';
import { THEMES, borderSvg, themeById, DEFAULT_THEME } from './blogThemes.js';
import { contrastRatio, readableInk, passesBodyContrast, shade } from '../lib/contrast.js';
import { youtubeId } from '../lib/youtube.js';
import { SWATCHES } from './swatches.js';
import { isReadableBackground } from '../lib/siteTheme.js';

describe('blog themes', () => {
  it('has exactly ten, with unique ids and both English and Tamil names', () => {
    expect(THEMES).toHaveLength(10);
    expect(new Set(THEMES.map((t) => t.id)).size).toBe(10);
    for (const t of THEMES) {
      expect(t.id).toMatch(/^[a-z0-9-]{1,40}$/); // must pass the server's theme-id check
      expect(t.name).toBeTruthy();
      expect(t.tamil).toMatch(/[\u0B80-\u0BFF]/);
    }
  });

  it('keeps post text readable on every theme (ink 7:1, accent 4.5:1)', () => {
    for (const t of THEMES) {
      expect(contrastRatio(t.paper, t.ink), `${t.id} ink`).toBeGreaterThanOrEqual(7);
      expect(contrastRatio(t.paper, t.accent), `${t.id} accent`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('draws a well-formed 144x144 border with 8 cells for each theme', () => {
    for (const t of THEMES) {
      const svg = borderSvg(t);
      expect(svg.startsWith('<svg')).toBe(true);
      expect(svg.endsWith('</svg>')).toBe(true);
      expect(svg).toContain('viewBox="0 0 144 144"');
      expect(svg.match(/<rect width="48" height="48"/g)).toHaveLength(8);
      expect(svg).not.toMatch(/undefined|NaN/);
      // every opening tag we generate is closed or self-closed
      const opens = (svg.match(/<(g|svg)[ >]/g) || []).length;
      const closes = (svg.match(/<\/(g|svg)>/g) || []).length;
      expect(opens).toBe(closes);
    }
  });

  it('falls back to the default theme for unknown ids', () => {
    expect(themeById('nope').id).toBe(DEFAULT_THEME);
    expect(themeById('mayil').id).toBe('mayil');
  });
});

describe('contrast helpers', () => {
  it('computes known WCAG ratios', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 1);
  });
  it('picks dark ink on light backgrounds and light ink on dark ones', () => {
    expect(readableInk('#f2dfb9')).toBe('#1f302d');
    expect(readableInk('#5e1424')).toBe('#fff7e4');
    for (const bg of ['#f2dfb9', '#5e1424', '#1b3a8a', '#fff4d6', '#2f7a3d']) expect(passesBodyContrast(bg, readableInk(bg))).toBe(true);
  });
  it('lightens and darkens', () => {
    expect(shade('#000000', 0.5)).toBe('#808080');
    expect(shade('#ffffff', -0.5)).toBe('#808080');
    expect(shade('not-a-colour', 0.5)).toBe('not-a-colour');
  });
});

describe('background swatches', () => {
  it('every offered colour keeps body text readable and is accepted by the guard', () => {
    expect(SWATCHES.length).toBeGreaterThanOrEqual(8);
    for (const s of SWATCHES) {
      expect(isReadableBackground(s.hex), s.name).toBe(true);
      expect(s.tamil).toMatch(/[\u0B80-\u0BFF]/);
    }
  });
  it('rejects dark or malformed colours', () => {
    for (const bad of ['#1b3a8a', '#000000', 'red', '#fff', '']) expect(isReadableBackground(bad)).toBe(false);
  });
});

describe('youtubeId (browser copy)', () => {
  it('matches the server rules', () => {
    expect(youtubeId('https://youtu.be/umt11vICOFk')).toBe('umt11vICOFk');
    expect(youtubeId('https://youtube.com.evil.com/watch?v=umt11vICOFk')).toBeNull();
  });
});
