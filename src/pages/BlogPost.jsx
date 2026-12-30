import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import BlogFrame from '../components/BlogFrame.jsx';
import Markdown from '../components/Markdown.jsx';
import { content, ApiError } from '../lib/api.js';
import { archive } from '../lib/archive.js';
import { isArchiveSlug } from '../data/archive.js';
import { formatDate } from './Blog.jsx';
import usePageMeta from '../hooks/usePageMeta.js';
import { genreLabel } from '../data/genres.js';
import { SOURCES } from '../data/sources.js';

export default function BlogPost() {
  const { slug } = useParams();
  const [post, setPost] = useState(null);
  const [state, setState] = useState('loading'); // loading | ready | missing | error
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let live = true;
    setState('loading');
    (isArchiveSlug(slug) ? archive.post(slug) : content.post(slug))
      .then((p) => live && (setPost(p), setState('ready')))
      .catch((e) => live && setState(e instanceof ApiError && e.status === 404 ? 'missing' : 'error'));
    return () => { live = false; };
  }, [slug]);

  usePageMeta({
    title: post ? `${post.meta.title} — Ramya Vasudevan` : 'Blog — Ramya Vasudevan',
    description: post?.meta.excerpt || 'A post by Ramya Vasudevan.',
  });

  if (state === 'loading') return <section className="section shell"><p className="notice" aria-live="polite">Loading…</p></section>;
  if (state !== 'ready') {
    return (
      <section className="page-hero">
        <div className="shell">
          <p className="eyebrow">{state === 'missing' ? '404 · post not found' : 'Something went wrong'}</p>
          <h1>{state === 'missing' ? <>This post <em>isn’t here.</em></> : <>Please <em>try again.</em></>}</h1>
          <div className="actions"><Link className="button button-primary" to="/blog">Back to the blog</Link></div>
        </div>
      </section>
    );
  }

  const { meta, body } = post;
  const url = `${window.location.origin}/blog/${post.slug}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard unavailable */ }
  };

  return (
    <section className="section shell post-page">
      <p className="post-back"><Link to="/blog">← All posts</Link></p>
      <BlogFrame themeId={meta.theme}>
        <header className="post-head">
          <p className="post-meta">
            {meta.genre && <><Link to={`/blog?genre=${meta.genre}`}>{genreLabel(meta.genre)}</Link> · </>}
            {formatDate(meta.date)}{meta.tags?.length ? ` · ${meta.tags.map((t) => `#${t}`).join(' ')}` : ''}
          </p>
          <h1>{meta.title}</h1>
          {meta.series && (
            <p className="post-series">
              <Link to={`/blog?series=${meta.series.id}`} title={meta.series.en}>▤ {meta.series.ta}</Link> · part {meta.series.part}
              {post.series?.prev && <> · <Link to={`/blog/${post.series.prev.slug}`}>‹ Previous</Link></>}
              {post.series?.next && <> · <Link to={`/blog/${post.series.next.slug}`}>Next ›</Link></>}
            </p>
          )}
        </header>
        {meta.cover && <img className="post-hero-img" src={meta.cover} alt="" />}
        <div className="post-body"><Markdown>{body}</Markdown></div>
        {meta.topics?.length > 0 && (
          <p className="post-topics">
            {meta.topics.map((t) => <Link key={t.key} to={`/blog?tag=${encodeURIComponent(t.key)}`} title={t.ta || undefined}>{t.en}</Link>)}
          </p>
        )}
        {SOURCES[meta.source?.platform] && (
          <p className="post-source">
            Source: {SOURCES[meta.source.platform].label} ·{' '}
            <a href={meta.source.url} target="_blank" rel="noopener noreferrer">View original post ↗</a>
          </p>
        )}
        {post.series && (
          <nav className="series-nav" aria-label="Parts of this series">
            {post.series.prev ? <Link to={`/blog/${post.series.prev.slug}`}>‹ Part {post.series.prev.part}</Link> : <span />}
            <Link to={`/blog?series=${meta.series.id}`}>All {post.series.count} parts</Link>
            {post.series.next ? <Link to={`/blog/${post.series.next.slug}`}>Part {post.series.next.part} ›</Link> : <span />}
          </nav>
        )}
        <footer className="post-foot">
          <a className="button" href={`https://wa.me/?text=${encodeURIComponent(`${meta.title} ${url}`)}`} target="_blank" rel="noopener noreferrer">Share on WhatsApp ↗</a>
          <button type="button" className="button" onClick={copy}>{copied ? 'Link copied ✓' : 'Copy link'}</button>
        </footer>
      </BlogFrame>
      {post.related?.length > 0 && (
        <aside className="related-posts">
          <h2>Related posts</h2>
          <ul>
            {post.related.map((r) => <li key={r.slug}><Link to={`/blog/${r.slug}`}>{r.title}</Link> <span>{formatDate(r.date)}</span></li>)}
          </ul>
        </aside>
      )}
    </section>
  );
}
