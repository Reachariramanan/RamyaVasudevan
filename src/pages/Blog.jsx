import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Reveal from '../components/Reveal.jsx';
import { content } from '../lib/api.js';
import usePageMeta from '../hooks/usePageMeta.js';
import { GENRES, genreOf, genreLabel } from '../data/genres.js';

export const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

export default function Blog() {
  usePageMeta({
    title: 'Blog — Ramya Vasudevan',
    description: 'Essays, reflections and notes on reading, storytelling and books by Ramya Vasudevan.',
  });
  const [posts, setPosts] = useState(null);
  const [failed, setFailed] = useState(false);
  const [params, setParams] = useSearchParams();

  useEffect(() => {
    content.posts().then(setPosts).catch(() => setFailed(true));
  }, []);

  // Only offer genres that have posts; no chips at all until something has been given a genre.
  const used = posts?.some((p) => p.genre) ? GENRES.filter((g) => posts.some((p) => genreOf(p) === g.id)) : [];
  const genre = used.find((g) => g.id === params.get('genre'))?.id || '';
  const shown = genre ? posts.filter((p) => genreOf(p) === genre) : posts;
  const chip = (id, label) => (
    <button key={id} type="button" className={genre === id ? 'genre-chip on' : 'genre-chip'} aria-pressed={genre === id} onClick={() => setParams(id ? { genre: id } : {}, { replace: true })}>
      {label}
    </button>
  );

  return (
    <>
      <section className="page-hero">
        <div className="shell">
          <p className="eyebrow">Essays · reflections · notes</p>
          <h1>From the <em>writing desk.</em></h1>
          <p className="lede">Thoughts on reading, storytelling and the books and voices that shape this work — written by Ramya herself.</p>
        </div>
      </section>

      <section className="section shell">
        {failed && <p className="notice">The blog could not be loaded just now. Please try again in a moment.</p>}
        {!failed && posts === null && <p className="notice" aria-live="polite">Loading…</p>}
        {posts?.length === 0 && <p className="notice">The first post is on its way. Please check back soon.</p>}
        {used.length > 0 && (
          <div className="genre-chips" role="group" aria-label="Filter posts by genre">
            {chip('', 'All')}
            {used.map((g) => chip(g.id, g.label))}
          </div>
        )}
        {posts?.length > 0 && (
          <div className="card-grid blog-grid">
            {shown.map((p) => (
              <Reveal as="article" className="card post-card" key={p.slug}>
                {p.cover && (
                  <Link to={`/blog/${p.slug}`} tabIndex={-1} aria-hidden="true">
                    <img className="post-cover" src={p.cover} alt="" loading="lazy" />
                  </Link>
                )}
                <span className="tag">{p.genre ? `${genreLabel(p.genre)} · ` : ''}{formatDate(p.date)} · {p.readingMinutes} min read</span>
                <h3><Link to={`/blog/${p.slug}`}>{p.title}</Link></h3>
                {p.excerpt && <p>{p.excerpt}</p>}
                {p.tags?.length > 0 && <p className="post-tags">{p.tags.map((t) => `#${t}`).join('  ')}</p>}
                <Link className="arrow" to={`/blog/${p.slug}`}>Read the post ↗</Link>
              </Reveal>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
