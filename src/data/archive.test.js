import { describe, it, expect } from 'vitest';
import { indiaDay, refOf, refSlug, pageSegments, filterRows, browsePage, refsPage, picturePage, isArchiveSlug } from './archive.js';

const card = (slug, date, genre = 'books', pictures = 0) => ({
  slug, date, genre, images: Array.from({ length: pictures }, (_, i) => ({ src: `${slug}-${i}`, thumb: `${slug}-${i}t` })),
});
const files = {
  '2024-03': [card('fb-30001', '2024-03-20T10:00:00Z', 'books', 2), card('fb-30002', '2024-03-02T10:00:00Z', 'culture')],
  '2024-01': [card('fb-10001', '2024-01-15T10:00:00Z', 'books', 1), card('fb-10002', '2024-01-05T10:00:00Z', 'books')],
};
const months = [
  { m: '2024-03', count: 2, pictures: 2, genres: { books: 1, culture: 1 } },
  { m: '2024-01', count: 2, pictures: 1, genres: { books: 2 } },
];
const extra = [card('written', '2024-02-10T10:00:00Z', 'books', 1)];

const loader = () => {
  const asked = [];
  return { asked, loadMonth: async (m) => (asked.push(m), files[m]) };
};

describe('dates and refs', () => {
  it('files a late-evening UTC post under the next day in India', () => {
    expect(indiaDay('2024-03-31T20:00:00Z')).toBe('2024-04-01');
    expect(refSlug(refOf('2024-03-01T00:00:00Z', 'fb-30001'))).toBe('fb-30001');
  });
  it('accepts only archive slugs as file names', () => {
    expect(isArchiveSlug('fb-123456')).toBe(true);
    for (const bad of ['fb-../x', 'my-post', 'fb-12/34']) expect(isArchiveSlug(bad)).toBe(false);
  });
});

describe('paging', () => {
  it('takes only the months that fall on the page', () => {
    const buckets = [{ m: 'c', count: 2 }, { m: 'b', count: 1 }, { m: 'a', count: 2 }];
    expect(pageSegments(buckets, 1, 2)).toEqual([{ m: 'c', from: 0, to: 2 }]);
    expect(pageSegments(buckets, 2, 2)).toEqual([{ m: 'b', from: 0, to: 1 }, { m: 'a', from: 0, to: 1 }]);
  });

  it('mixes written posts in by date and downloads nothing it does not show', async () => {
    const first = loader();
    const one = await browsePage({ months, extra, page: 1, size: 2, ...first });
    expect(one.items.map((p) => p.slug)).toEqual(['fb-30001', 'fb-30002']);
    expect(one.total).toBe(5);
    expect(first.asked).toEqual(['2024-03']);

    const two = await browsePage({ months, extra, page: 2, size: 2, ...loader() });
    expect(two.items.map((p) => p.slug)).toEqual(['written', 'fb-10001']);
  });

  it('pages within one genre and pulls a page number that is too high back', async () => {
    const view = await browsePage({ months, extra, genre: 'culture', page: 9, size: 2, ...loader() });
    expect(view.items.map((p) => p.slug)).toEqual(['fb-30002']);
    expect(view.page).toBe(1);
  });

  it('shows search results in the order of the refs', async () => {
    const refs = [refOf('2024-02-10T10:00:00Z', 'written'), refOf('2024-01-05T10:00:00Z', 'fb-10002')];
    const view = await refsPage({ refs, months, extra, page: 1, size: 5, ...loader() });
    expect(view.items.map((p) => p.slug)).toEqual(['written', 'fb-10002']);
  });

  it('pages the pictures', async () => {
    const view = await picturePage({ months, extra, page: 2, size: 2, ...loader() });
    expect(view.total).toBe(4);
    expect(view.items.map((p) => p.src)).toEqual(['written-0', 'fb-10001-0']);
  });
});

describe('search and tags', () => {
  const rows = [
    ['2024-01-01:a', 'books', ['people:kalki'], 'a book by kalki கல்கி'],
    ['2024-02-01:b', 'culture', ['concepts:temples'], 'temple festival'],
  ];
  it('matches every word, in either script', () => {
    expect(filterRows(rows, { q: 'Kalki BOOK' })).toEqual(['2024-01-01:a']);
    expect(filterRows(rows, { q: 'கல்கி' })).toEqual(['2024-01-01:a']);
    expect(filterRows(rows, { q: 'kalki temple' })).toEqual([]);
  });
  it('narrows by tag and genre, newest first', () => {
    expect(filterRows(rows, {})).toEqual(['2024-02-01:b', '2024-01-01:a']);
    expect(filterRows(rows, { tag: 'people:kalki' })).toEqual(['2024-01-01:a']);
    expect(filterRows(rows, { tag: 'people:kalki', genre: 'culture' })).toEqual([]);
  });
});
