import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Reveal from '../components/Reveal.jsx';
import Pager from '../components/Pager.jsx';
import { archive, loadCatalogue } from '../lib/archive.js';
import usePageMeta from '../hooks/usePageMeta.js';
import { GENRES, genreLabel } from '../data/genres.js';
import { browsePage, refsPage, filterRows, pageCount, refOf, fold } from '../data/archive.js';

export const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

const PAGE_SIZE = 12;
const TOPIC_GROUPS = [['concepts', 'Themes'], ['people', 'People'], ['works', 'Books & works'], ['places', 'Places']];

function SeriesCards({ list, onOpen }) {
  return (
    <ul className="series-grid">
      {list.map((s) => (
        <li key={s.id}>
          <button type="button" className="playlist-card" onClick={() => onOpen(s.id)} title={s.about}>
            {s.cover ? <img src={s.cover} alt="" loading="lazy" decoding="async" /> : <span className="playlist-blank" />}
            <strong>{s.ta}</strong>
            <small>{s.en} · {s.count} parts</small>
          </button>
        </li>
      ))}
    </ul>
  );
}

const extraRows = (extra) => extra.map((p) => [refOf(p.date, p.slug), p.genre, [], fold([p.title, p.excerpt, ...p.tags].join(' '))]);

export default function Blog() {
  usePageMeta({
    title: 'Blog — Ramya Vasudevan',
    description: 'Essays, reflections and notes on reading, storytelling and books by Ramya Vasudevan.',
  });
  const [params, setParams] = useSearchParams();
  const genre = GENRES.find((g) => g.id === params.get('genre'))?.id || '';
  const tag = params.get('tag') || '';
  const q = params.get('q') || '';
  const page = Number(params.get('page')) || 1;
  const series = params.get('series') || '';
  const tab = series || params.get('view') === 'series' ? 'series' : 'posts';

  const [catalogue, setCatalogue] = useState(null);
  const [view, setView] = useState(null);
  const [failed, setFailed] = useState(false);
  const [text, setText] = useState(q);
  const top = useRef(null);
  const [parts, setParts] = useState(null); // the open series: { id, list }

  useEffect(() => {
    loadCatalogue().then(setCatalogue).catch(() => setFailed(true));
  }, []);

  // What the list on screen was loaded for. Until it matches what is asked for, say it is loading
  // rather than showing the previous list under the new filter's name.
  const wanted = JSON.stringify([q, tag, genre, page]);
  const loading = !!view && view.wanted !== wanted;

  useEffect(() => {
    if (!series) return undefined;
    let live = true;
    archive.series(series)
      .then((list) => live && setParts({ id: series, list }))
      .catch(() => live && setParts({ id: series, list: [] }));
    return () => { live = false; };
  }, [series]);

  useEffect(() => {
    if (!catalogue || tab === 'series') return undefined;
    let live = true;
    const { months, extra } = catalogue;
    const common = { months, extra, page, size: PAGE_SIZE, loadMonth: archive.month };
    (async () => {
      if (!q && !tag) return browsePage({ ...common, genre });
      const index = await archive.search().catch(() => ({ rows: [], labels: {} }));
      const refs = filterRows([...index.rows, ...extraRows(extra)], { q, tag, genre });
      return { ...(await refsPage({ ...common, refs })), tagLabel: index.labels[tag]?.[0] };
    })()
      .then((v) => live && (setView({ ...v, wanted }), setFailed(false)))
      .catch(() => live && setFailed(true));
    return () => { live = false; };
  }, [catalogue, tab, q, tag, genre, page]);

  // Changing a filter starts again from the first page.
  const show = (next, keepPage = false) => {
    const all = { genre, tag, q, page: keepPage ? page : 1, ...next };
    setParams(Object.fromEntries(Object.entries(all).filter(([k, v]) => v && !(k === 'page' && v === 1))), { replace: true });
  };

  // Search as she types, once the typing pauses.
  useEffect(() => {
    if (text.trim() === q) return undefined;
    const timer = setTimeout(() => show({ q: text.trim() }), 300);
    return () => clearTimeout(timer);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => setText((t) => (t.trim() === q ? t : q)), [q]);

  const turn = (n) => {
    show({ page: n }, true);
    top.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const used = catalogue
    ? GENRES.filter((g) => catalogue.months.some((m) => m.genres[g.id]) || catalogue.extra.some((p) => p.genre === g.id))
    : [];
  const empty = catalogue && !catalogue.months.length && !catalogue.extra.length;
  const filtered = genre || tag || q;
  const playlist = series ? catalogue?.series.find((s) => s.id === series) : null;
  // Real history entries, so the Back button returns from a series to where she was.
  const open = (next) => {
    setText('');
    setParams(next);
    top.current?.scrollIntoView();
  };
  const openSeries = (id) => open({ series: id });
  const allSeries = catalogue?.series || [];
  const shownSeries = genre ? allSeries.filter((s) => s.genre === genre) : allSeries;
  const list = parts?.id === series ? parts.list : null;
  const tagLabel = catalogue?.topTags.find((t) => t.key === tag)?.en || view?.tagLabel || tag.split(':')[1];

  const chip = (key, label, on, onClick, title) => (
    <button key={key} type="button" className={on ? 'genre-chip on' : 'genre-chip'} aria-pressed={on} onClick={onClick} title={title}>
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

      <section className="section shell blog-list" ref={top}>
        {failed && <p className="notice">The blog could not be loaded just now. Please try again in a moment.</p>}
        {!failed && (tab === 'posts' ? view === null : !catalogue) && <p className="notice" aria-live="polite">Loading…</p>}
        {empty && <p className="notice">The first post is on its way. Please check back soon.</p>}

        {allSeries.length > 0 && (
          <nav className="blog-tabs" aria-label="Ways to read">
            <button type="button" className={tab === 'posts' ? 'on' : ''} aria-current={tab === 'posts' ? 'page' : undefined} onClick={() => open({})}>All posts</button>
            <button type="button" className={tab === 'series' ? 'on' : ''} aria-current={tab === 'series' ? 'page' : undefined} onClick={() => open({ view: 'series' })}>Series ({allSeries.length})</button>
          </nav>
        )}

        {tab === 'series' && !series && catalogue && <SeriesCards list={allSeries} onOpen={openSeries} />}

        {series && catalogue && (
          <div className="playlist-head">
            <button type="button" className="link-button" onClick={() => open({ view: 'series' })}>← All series</button>
            {playlist ? (
              <>
                <h2>{playlist.ta}</h2>
                <p><strong>{playlist.en}</strong>{playlist.about ? ` — ${playlist.about}` : ''}</p>
                {list?.length > 0 && (
                  <p className="actions">
                    <Link className="button button-primary" to={`/blog/${list[0].slug}`}>Start from part {list[0].part}</Link>
                    <Link className="button" to={`/blog/${list.at(-1).slug}`}>Latest: part {list.at(-1).part}</Link>
                  </p>
                )}
              </>
            ) : <p className="notice">That series is not here.</p>}
            {playlist && !list && <p className="notice" role="status">Loading…</p>}
            {playlist && list?.length === 0 && <p className="notice">The parts could not be loaded just now. Please try again.</p>}
          </div>
        )}
        {series && playlist && list?.length > 0 && (
          <ol className="part-list">
            {list.map((p) => (
              <li key={p.slug}>
                <Link to={`/blog/${p.slug}`}>
                  <span className="part-number">{p.part}</span>
                  <span className="part-line">{p.line || `Part ${p.part}`}<small>{formatDate(p.date)}</small></span>
                </Link>
              </li>
            ))}
          </ol>
        )}

        {tab === 'posts' && !tag && !q && page === 1 && shownSeries.length > 0 && (
          <div className="playlists">
            <h2>{genre ? `Series in ${genreLabel(genre)}` : 'Series'}</h2>
            <SeriesCards list={shownSeries} onOpen={openSeries} />
          </div>
        )}

        {catalogue && !empty && tab === 'posts' && (
          <div className="blog-tools">
            <input type="search" className="blog-search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search posts — தேடுக" aria-label="Search posts" />
            {used.length > 0 && (
              <div className="genre-chips" role="group" aria-label="Filter posts by genre">
                {chip('all', 'All', !genre, () => show({ genre: '' }))}
                {used.map((g) => chip(g.id, g.label, genre === g.id, () => show({ genre: g.id })))}
              </div>
            )}
            {catalogue.topTags.length > 0 && (
              <details className="topics">
                <summary>Browse by theme, person or book</summary>
                {TOPIC_GROUPS.map(([kind, heading]) => {
                  const tags = catalogue.topTags.filter((t) => t.key.startsWith(`${kind}:`));
                  return tags.length > 0 && (
                    <div className="genre-chips topic-chips" role="group" aria-label={heading} key={kind}>
                      <strong>{heading}</strong>
                      {tags.map((t) => chip(t.key, `${t.en} (${t.count})`, tag === t.key, () => show({ tag: tag === t.key ? '' : t.key }), t.ta))}
                    </div>
                  );
                })}
              </details>
            )}
            {loading && !failed && <p className="result-line" role="status">Loading…</p>}
            {filtered && view && !loading && (
              <p className="result-line" aria-live="polite">
                {view.total} {view.total === 1 ? 'post' : 'posts'}
                {tag && <> about <strong>{tagLabel}</strong></>}
                {q && <> matching “{q}”</>}
                {genre && <> in {genreLabel(genre)}</>}
                {' · '}<button type="button" className="link-button" onClick={() => { setText(''); setParams({}, { replace: true }); }}>Show all posts</button>
              </p>
            )}
          </div>
        )}

        {tab === 'posts' && view?.items.length > 0 && (
          <div className={loading ? 'card-grid blog-grid is-loading' : 'card-grid blog-grid'} aria-busy={loading}>
            {view.items.map((p) => (
              <Reveal as="article" className="card post-card" key={p.slug}>
                {p.cover && (
                  <Link to={`/blog/${p.slug}`} tabIndex={-1} aria-hidden="true">
                    <img className="post-cover" src={p.cover} alt="" loading="lazy" decoding="async" />
                  </Link>
                )}
                <span className="tag">{genreLabel(p.genre)} · {formatDate(p.date)} · {p.minutes} min read</span>
                {p.series && (
                  <button type="button" className="series-badge" onClick={() => openSeries(p.series.id)}>
                    ▤ {p.series.ta} · {p.series.part}
                  </button>
                )}
                <h3><Link to={`/blog/${p.slug}`}>{p.title}</Link></h3>
                {p.excerpt && <p>{p.excerpt}</p>}
                <Link className="arrow" to={`/blog/${p.slug}`}>Read the post ↗</Link>
              </Reveal>
            ))}
          </div>
        )}
        {tab === 'posts' && view && <Pager page={view.page} pages={pageCount(view.total, PAGE_SIZE)} onPage={turn} label="Pages of posts" />}
      </section>
    </>
  );
}
