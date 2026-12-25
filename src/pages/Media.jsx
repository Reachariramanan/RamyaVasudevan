import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHero from '../components/PageHero.jsx';
import { ExtLink, APPLE_PODCASTS, UNDER_THE_TREE } from '../components/ExtLink.jsx';
import { content } from '../lib/api.js';
import { youtubeId } from '../lib/youtube.js';
import { DEFAULT_MEDIA, MEDIA_LABELS } from '../data/defaultMedia.js';
import usePageMeta from '../hooks/usePageMeta.js';

const WATCH_TYPES = ['interview', 'speech', 'talk', 'video'];
const FILTERS = [['all', 'All'], ['interview', 'Interviews'], ['speech', 'Speeches'], ['talk', 'Talks & events'], ['video', 'Videos']];
const newestFirst = (a, b) => (b.date ? new Date(b.date).getTime() : 0) - (a.date ? new Date(a.date).getTime() : 0);

export default function Media() {
  usePageMeta({
    title: 'Listen & Watch — Ramya Vasudevan',
    description: 'Interviews, speeches, talks, podcast and press links for Ramya Vasudevan.',
  });

  const [items, setItems] = useState(DEFAULT_MEDIA);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    content.media().then((list) => { if (list.length) setItems(list); }).catch(() => {});
  }, []);

  const watch = items.filter((i) => WATCH_TYPES.includes(i.type)).sort(newestFirst);
  const press = items.filter((i) => i.type === 'press').sort(newestFirst);
  const shown = watch.filter((i) => filter === 'all' || i.type === filter);

  return (
    <>
      <PageHero
        eyebrow="Interviews · speeches · podcast · press"
        title={<>Let the archive <em>speak.</em></>}
        lede="Every interview, speech and talk in one place: real video thumbnails, direct listening links and press cards with short context notes instead of a wall of URLs."
        actions={<><ExtLink className="button button-primary" href={APPLE_PODCASTS}>Listen on Apple Podcasts ↗</ExtLink><ExtLink className="button" href={UNDER_THE_TREE}>Under the Tree website ↗</ExtLink></>}
        note="New interviews and talks are added here as they happen."
        image="/assets/images/oil-pastel-speech-at-the-podium.webp"
        imageAlt="Painterly portrait of Ramya Vasudevan"
      />

      <section className="section shell">
        <div className="section-head">
          <div><p className="section-kicker">Watch</p><h2>Interviews, speeches &amp; talks.</h2></div>
          <p>Thumbnails come straight from YouTube, so each card opens the original video.</p>
        </div>
        <div className="filter-bar" role="group" aria-label="Filter videos">
          {FILTERS.map(([key, label]) => (
            <button key={key} type="button" className={filter === key ? 'filter-btn active' : 'filter-btn'} aria-pressed={filter === key} onClick={() => setFilter(key)}>{label}</button>
          ))}
        </div>
        {shown.length === 0 && <p className="notice">Nothing in this group yet.</p>}
        <div className="media-grid">
          {shown.map((i) => {
            const id = youtubeId(i.url);
            const thumb = i.thumb || (id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : '');
            return (
              <article className="media-card" key={i.id}>
                {thumb && (
                  <div className="media-thumb">
                    <img loading="lazy" src={thumb} alt={`Thumbnail for ${i.title}`} />
                    <span className="play">▶</span>
                  </div>
                )}
                <div className="media-body">
                  <span className="tag">{MEDIA_LABELS[i.type]}{i.source ? ` · ${i.source}` : ''}</span>
                  <h3>{i.title}</h3>
                  {i.description && <p>{i.description}</p>}
                  <ExtLink href={i.url}>{id ? 'Watch on YouTube ↗' : 'Open ↗'}</ExtLink>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="section shell">
        <div className="section-head">
          <div><p className="section-kicker">Listen</p><h2>Podcast & series.</h2></div>
          <p>The ongoing feed is still active in 2026 and is the most useful single link for visitors who want to start listening immediately.</p>
        </div>
        <div className="card-grid">
          <article className="card"><span className="tag">Apple Podcasts</span><h3>Tamil Short Stories — Under the Tree</h3><p>Apple Podcasts lists the show as updated daily, active 2020–2026, with more than two thousand indexed episodes.</p><ExtLink className="arrow" href={APPLE_PODCASTS}>Open feed ↗</ExtLink></article>
          <article className="card"><span className="tag">Official website</span><h3>Under the Tree</h3><p>The official site carries recent episodes, older series, an About page, donation information and embedded listening links.</p><ExtLink className="arrow" href={UNDER_THE_TREE}>Visit site ↗</ExtLink></article>
          <article className="card"><span className="tag">Episode map</span><h3>Temples · Lalitha · Ramana · stories</h3><p>Current podcast indexing shows a mixture of Tamil short fiction, spiritual series, book summaries and temple / Divyadesam episodes.</p><Link className="arrow" to="/under-the-tree">See the content map ↗</Link></article>
        </div>
      </section>

      {press.length > 0 && (
        <section className="section shell">
          <div className="section-head">
            <div><p className="section-kicker">Read / press</p><h2>Profiles, interviews & public records.</h2></div>
            <p>The core web sources for going deeper without turning the main pages into footnote-heavy research documents.</p>
          </div>
          <div className="media-grid">
            {press.map((i) => (
              <article className="media-card" key={i.id}>
                <div className="media-body">
                  <span className="tag">{i.source || 'Press'}</span>
                  <h3>{i.title}</h3>
                  {i.description && <p>{i.description}</p>}
                  <ExtLink href={i.url}>Read ↗</ExtLink>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
