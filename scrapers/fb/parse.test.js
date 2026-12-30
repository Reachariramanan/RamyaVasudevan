import { describe, it, expect } from 'vitest';
import { parseGraphql, parseHtmlJson, collectStories, rejectReason, toPost } from './parse.mjs';

const ME = '100000000000001';

// Invented data, shaped like a Comet timeline response.
const story = ({ id, actor = ME, text = 'My own words', audience = 'Public', time = 1760000000, shared, photos = [] }) => ({
  __typename: 'Story',
  post_id: id,
  comet_sections: {
    content: {
      story: {
        message: text === null ? null : { text },
        actors: [{ __typename: 'User', id: actor }],
        attachments: photos.map((p) => ({ styles: { attachment: { media: { __typename: 'Photo', id: p.id, photo_image: { uri: p.small, width: 200 }, viewer_image: { uri: p.big, width: 1600 } } } } })),
        ...(shared ? { attached_story: shared } : {}),
      },
    },
    context_layout: { story: { comet_sections: { metadata: [{ story: { creation_time: time, url: `https://www.facebook.com/someone/posts/pfbid${id}` } }, { story: { privacy_scope: { description: audience } } }] } } },
    feedback: { story: { comments: [{ actors: [{ id: '999' }], message: { text: 'a comment' }, creation_time: 1 }] } },
  },
});

const read = (...nodes) => {
  const map = new Map();
  collectStories([{ data: { timeline: { edges: nodes.map((node) => ({ node })) } } }], map);
  return map;
};

describe('reading Facebook JSON', () => {
  it('extracts her text, date, link and largest pictures, never the comments', () => {
    const photo = { id: 'p1', small: 'https://scontent.x.fbcdn.net/s.jpg', big: 'https://scontent.x.fbcdn.net/b.jpg' };
    const s = read(story({ id: '12345678901', photos: [photo] })).get('12345678901');
    expect(rejectReason(s, ME)).toBe('');
    expect(toPost(s, ME)).toEqual({
      id: '12345678901',
      url: 'https://www.facebook.com/someone/posts/pfbid12345678901',
      createdAt: '2025-10-09T08:53:20.000Z',
      text: 'My own words',
      images: ['https://scontent.x.fbcdn.net/b.jpg'],
      isShare: false,
    });
  });

  it('does not take the words, author or pictures of a post she reshared', () => {
    const shared = story({ id: '22222222222', actor: '555', text: 'somebody else wrote this', photos: [{ id: 'z', small: 'https://a.fbcdn.net/1', big: 'https://a.fbcdn.net/2' }] });
    const map = read(story({ id: '33333333333', text: null, shared }));
    expect([...map.keys()]).toEqual(['33333333333']);
    expect(map.get('33333333333')).toMatchObject({ text: '', isShare: true, actorId: ME });
    expect(map.get('33333333333').photos.size).toBe(0);
  });

  it('merges a post that arrives in two pieces', () => {
    const map = read({ post_id: '44444444444', actors: [{ id: ME }], message: { text: 'first piece' } });
    expect(rejectReason(map.get('44444444444'), ME)).toBe('incomplete');
    collectStories([{ post_id: '44444444444', creation_time: 1760000000, comet_sections: { x: { privacy_scope: { description: 'Public' } } } }], map);
    expect(rejectReason(map.get('44444444444'), ME)).toBe('');
    expect(map.get('44444444444').text).toBe('first piece');
  });

  it('accepts only her own, clearly public posts', () => {
    const map = read(
      story({ id: '10000000001', actor: '555' }),
      story({ id: '10000000002', audience: 'Friends' }),
      story({ id: '10000000003', audience: '' }),
    );
    expect([...map.values()].map((s) => rejectReason(s, ME))).toEqual(['written by someone else', 'not public', 'audience unknown']);
  });

  it('builds a fallback link and drops pictures not served by Facebook', () => {
    const s = read({ post_id: '55555555555', creation_time: 1, actors: [{ id: ME }] }).get('55555555555');
    s.photos.set('evil', { uri: 'https://evil.example/x.jpg', width: 1 });
    expect(toPost(s, ME)).toMatchObject({ url: `https://www.facebook.com/${ME}/posts/55555555555`, images: [] });
  });

  it('reads line-delimited responses and JSON embedded in the page', () => {
    expect(parseGraphql('for (;;);{"a":1}\r\nnot json\r\n{"b":2}')).toEqual([{ a: 1 }, { b: 2 }]);
    expect(parseHtmlJson('<script type="application/json" data-sjs>{"c":3}</script><script>x()</script>')).toEqual([{ c: 3 }]);
  });
});
