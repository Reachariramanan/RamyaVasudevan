import { describe, it, expect } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ReactMarkdown from 'react-markdown';
import { toMarkdown, makeTitle, makeExcerpt, hashtags, shorten } from './text.mjs';

const render = (md) => renderToStaticMarkup(createElement(ReactMarkdown, null, md));
const visible = (html) => html.replace(/<br\/>\n?/g, '\n').replace(/<\/p>\n<p>/g, '\n\n').replace(/<[^>]+>/g, '')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, '&');

describe('plain text to Markdown', () => {
  it('keeps paragraphs, line breaks and every Markdown-looking character as written', () => {
    const text = '# not a heading\n- not a list\n1. not ordered\n> not a quote\n*stars* _under_ [brackets] <tag> a&amp;b ~x~ `tick` back\\slash\n\n---\n+ plus\n= equals';
    const html = render(toMarkdown(text));
    expect(html).not.toMatch(/<(h\d|ul|ol|li|blockquote|em|strong|hr|code|pre|del)\b/);
    expect(visible(html)).toBe(text);
  });

  it('handles Tamil and Windows line endings, and drops stray indentation', () => {
    const html = render(toMarkdown('அன்புடன் ஒரு கதை.\r\n    இரண்டாம் வரி\r\n\r\n\r\nமூன்றாவது பத்தி'));
    expect(visible(html)).toBe('அன்புடன் ஒரு கதை.\nஇரண்டாம் வரி\n\nமூன்றாவது பத்தி');
    expect(html).not.toContain('<pre');
  });

  it('turns links into links without swallowing the punctuation after them', () => {
    const html = render(toMarkdown('See https://youtu.be/abc_def-123, then (https://example.org/a_b).'));
    expect(html).toContain('href="https://youtu.be/abc_def-123"');
    expect(html).toContain('href="https://example.org/a_b"');
    expect(visible(html)).toBe('See https://youtu.be/abc_def-123, then (https://example.org/a_b).');
  });
});

describe('titles, summaries and tags', () => {
  it('uses the first sentence of the first real line', () => {
    expect(makeTitle('#stories ✨\nThe banyan tree remembers. Every child who sat under it left a tale.', '2026-01-02T00:00:00Z'))
      .toBe('The banyan tree remembers');
  });
  it('falls back to the date when there are no words', () => {
    expect(makeTitle('❤️ https://example.org #tag', '2026-12-01T20:00:00Z')).toBe('Facebook post, 2 December 2026');
  });
  it('shortens at a word boundary and never splits a Tamil letter', () => {
    const tamil = 'கதைகள்'.repeat(40);
    const cut = shorten(tamil, 10);
    expect(tamil.startsWith(cut.slice(0, -1))).toBe(true);
    expect(tamil.slice(cut.length - 1)).not.toMatch(/^\p{M}/u); // the next character is not a stranded vowel sign
    expect(shorten('one two three four', 12)).toBe('one two…');
  });
  it('collects hashtags in any script, once, ignoring link fragments', () => {
    expect(hashtags('#Reading #தமிழ் text #Reading https://x.org/#section')).toEqual(['Reading', 'தமிழ்']);
    expect(makeExcerpt('Hello\nworld #tag https://x.org')).toBe('Hello world');
  });
});
