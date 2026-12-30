// The one list of blog genres, used by the site and by the API.
export const GENRES = [
  { id: 'stories', label: 'Stories' },
  { id: 'books', label: 'Books & Reading' },
  { id: 'reflections', label: 'Reflections' },
  { id: 'parenting', label: 'Parenting & Children' },
  { id: 'culture', label: 'Culture & Devotion' },
  { id: 'events', label: 'Events & News' },
  { id: 'other', label: 'Other' },
];

export const isGenre = (id) => GENRES.some((g) => g.id === id);

/** Posts without a genre are filed under Other. */
export const genreOf = (post) => (isGenre(post?.genre) ? post.genre : 'other');
export const genreLabel = (id) => GENRES.find((g) => g.id === id)?.label || 'Other';
