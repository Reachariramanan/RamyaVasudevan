import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { content } from '../lib/api.js';
import { DEFAULT_MEDIA, MEDIA_LABELS } from '../data/defaultMedia.js';
import { formatDate } from '../pages/Blog.jsx';

const MAX_SLIDES = 8;
const byDateDesc = (a, b) => (b.date ? new Date(b.date).getTime() : 0) - (a.date ? new Date(a.date).getTime() : 0);

/** Pinned items first (in her order), then the newest posts and talks. */
export function buildSlides(posts, media, featured) {
  const all = [
    ...posts.map((p) => ({ key: `post:${p.slug}`, kind: 'post', title: p.title, sub: 'Blog', date: p.date, image: p.cover, href: `/blog/${p.slug}`, text: p.excerpt })),
    ...media.map((m) => ({ key: `media:${m.id}`, kind: 'media', title: m.title, sub: MEDIA_LABELS[m.type] || 'Video', date: m.date, image: m.thumb, href: m.url, text: m.source })),
  ];
  const byKey = new Map(all.map((s) => [s.key, s]));
  const pinned = featured.map((f) => byKey.get(`${f.kind}:${f.ref}`)).filter(Boolean);
  const rest = all.filter((s) => !pinned.includes(s)).sort(byDateDesc);
  return [...pinned, ...rest].slice(0, MAX_SLIDES);
}

export default function LatestCarousel() {
  const [slides, setSlides] = useState([]);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const track = useRef(null);
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    Promise.allSettled([content.posts(), content.media(), content.featured()]).then(([p, m, f]) => {
      const posts = p.status === 'fulfilled' ? p.value : [];
      const mediaList = m.status === 'fulfilled' && m.value.length ? m.value : DEFAULT_MEDIA;
      setSlides(buildSlides(posts, mediaList, f.status === 'fulfilled' ? f.value : []));
    });
  }, []);

  const go = useCallback((index) => {
    const el = track.current;
    if (!el || !el.children.length) return;
    const i = (index + el.children.length) % el.children.length;
    el.scrollTo({ left: el.children[i].offsetLeft - el.children[0].offsetLeft, behavior: reduced ? 'auto' : 'smooth' });
  }, [reduced]);

  const onScroll = () => {
    const el = track.current;
    if (!el || !el.children.length) return;
    const step = el.children[1] ? el.children[1].offsetLeft - el.children[0].offsetLeft : el.clientWidth;
    setActive(Math.round(el.scrollLeft / step));
  };

  // Gentle auto-advance; always pausable, and off for people who prefer reduced motion.
  useEffect(() => {
    if (reduced || paused || hover || slides.length < 2) return undefined;
    const t = setInterval(() => go(active + 1), 6000);
    return () => clearInterval(t);
  }, [reduced, paused, hover, slides.length, active, go]);

  if (slides.length === 0) return null;

  return (
    <section
      id="latest"
      className="latest"
      aria-roledescription="carousel"
      aria-label="Latest from Ramya"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
    >
      <div className="shell">
        <div className="latest-head">
          <div><p className="section-kicker">Latest</p><h2>New from Ramya</h2></div>
          <div className="latest-controls">
            {!reduced && <button type="button" onClick={() => setPaused((v) => !v)} aria-pressed={paused}>{paused ? '▶ Play' : '❚❚ Pause'}</button>}
            <button type="button" onClick={() => go(active - 1)} aria-label="Previous">←</button>
            <button type="button" onClick={() => go(active + 1)} aria-label="Next">→</button>
          </div>
        </div>

        <ul className="latest-track" ref={track} onScroll={onScroll} tabIndex={0} aria-live={paused || hover ? 'polite' : 'off'}>
          {slides.map((s, i) => {
            const inner = (
              <>
                <span className="latest-img" style={s.image ? { backgroundImage: `url("${s.image}")` } : undefined} aria-hidden="true">
                  {s.kind === 'media' && <span className="play">▶</span>}
                </span>
                <span className="latest-body">
                  <span className="tag">{s.sub}{s.date ? ` · ${formatDate(s.date)}` : ''}</span>
                  <strong>{s.title}</strong>
                  {s.text && <small>{s.text}</small>}
                </span>
              </>
            );
            return (
              <li key={s.key} className="latest-slide" aria-roledescription="slide" aria-label={`${i + 1} of ${slides.length}`}>
                {s.kind === 'post'
                  ? <Link to={s.href}>{inner}</Link>
                  : <a href={s.href} target="_blank" rel="noopener noreferrer">{inner}</a>}
              </li>
            );
          })}
        </ul>

        <div className="latest-dots" role="group" aria-label="Choose slide">
          {slides.map((s, i) => <button key={s.key} type="button" className={i === active ? 'on' : ''} aria-label={`Slide ${i + 1}`} aria-current={i === active} onClick={() => go(i)} />)}
        </div>
      </div>
    </section>
  );
}
