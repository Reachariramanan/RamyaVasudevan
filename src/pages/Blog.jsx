import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Reveal from '../components/Reveal.jsx';
import { content } from '../lib/api.js';
import usePageMeta from '../hooks/usePageMeta.js';

export const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

export default function Blog() {
  usePageMeta({
    title: 'Blog — Ramya Vasudevan',
    description: 'Essays, reflections and notes on reading, storytelling and books by Ramya Vasudevan.',
  });
  const [posts, setPosts] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    content.posts().then(setPosts).catch(() => setFailed(true));
  }, []);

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
        {posts?.length > 0 && (
          <div className="card-grid blog-grid">
            {posts.map((p) => (
              <Reveal as="article" className="card post-card" key={p.slug}>
                {p.cover && (
                  <Link to={`/blog/${p.slug}`} tabIndex={-1} aria-hidden="true">
                    <img className="post-cover" src={p.cover} alt="" loading="lazy" />
                  </Link>
                )}
                <span className="tag">{formatDate(p.date)} · {p.readingMinutes} min read</span>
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
