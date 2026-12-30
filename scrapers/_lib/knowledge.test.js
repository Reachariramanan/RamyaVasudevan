import { describe, it, expect } from 'vitest';
import { mergeBatches, validateKnowledge, autoTag, findSeries } from './knowledge.mjs';

const batch = {
  labels: {
    concepts: { books: { en: 'Books', ta: 'புத்தகம்' }, reading: { en: 'Reading', ta: 'வாசிப்பு' } },
    people: { ramanujar: { en: 'Ramanuja', ta: 'ராமானுஜர்' } },
  },
  posts: { 1: { genre: 'books', type: 'review', concepts: ['books', 'reading', 'misc'], people: ['ramanujar'], summary: 'About a book.' } },
};

describe('mergeBatches', () => {
  it('renames and drops tags by alias and keeps their labels', () => {
    const k = mergeBatches([batch], { 'people:ramanujar': 'ramanuja', 'concepts:misc': '' });
    expect(k.posts[1].people).toEqual(['ramanuja']);
    expect(k.posts[1].concepts).toEqual(['books', 'reading']);
    expect(k.labels.people.ramanuja.en).toBe('Ramanuja');
    expect(validateKnowledge(k, ['1'])).toEqual([]);
  });

  it('files a name once, as the person rather than the theme', () => {
    const k = mergeBatches([{
      labels: { concepts: { krishna: { en: 'Krishna' } }, people: { krishna: { en: 'Krishna' } } },
      posts: { 1: { genre: 'culture', concepts: ['krishna'] }, 2: { genre: 'culture', concepts: ['krishna'], people: ['krishna'] } },
    }]);
    expect(k.posts[1]).toMatchObject({ concepts: [], people: ['krishna'] });
    expect(k.posts[2]).toMatchObject({ concepts: [], people: ['krishna'] });
    expect(validateKnowledge(k, ['1', '2'])).toEqual([]);
  });

  it('reports missing entries and unlabelled tags', () => {
    const k = mergeBatches([batch]);
    expect(validateKnowledge(k, ['1', '2'])).toEqual(['2: no entry', '1: no label for concepts "misc"']);
  });
});

describe('autoTag', () => {
  const labels = mergeBatches([batch]).labels;
  it('finds tags in either script and picks a genre from them', () => {
    expect(autoTag('இன்று ஒரு புத்தகம் படித்தேன்', labels)).toMatchObject({ concepts: ['books'], genre: 'books', auto: true });
    expect(autoTag('Reading with Ramanuja', labels)).toMatchObject({ concepts: ['reading'], people: ['ramanujar'] });
  });
  it('does not match inside another English word', () => {
    expect(autoTag('a bookshelf and some spreadingness', labels).concepts).toEqual([]);
  });
});

describe('findSeries', () => {
  const series = { kolur: { match: ['திருக்கோளூர் பெண் பிள்ளை'] }, suki: { match: ['சுகி'] } };
  it('reads the part number whatever the spacing and punctuation', () => {
    expect(findSeries('திருக்கோளூர் பெண்பிள்ளை ரகசியம் - 51', series)).toEqual({ series: 'kolur', part: 51 });
    expect(findSeries('*சுகி* …-18', series)).toEqual({ series: 'suki', part: 18 });
  });
  it('needs a number beside the name', () => {
    expect(findSeries('சுகி வந்தாள்', series)).toEqual({});
  });
});
