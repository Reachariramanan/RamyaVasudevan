import { useState } from 'react';
import { Link } from 'react-router-dom';
import PageHero from '../components/PageHero.jsx';
import Reveal from '../components/Reveal.jsx';
import { ExtLink } from '../components/ExtLink.jsx';
import usePageMeta from '../hooks/usePageMeta.js';

const FILTERS = [
  ['all', 'All'],
  ['spiritual', 'Spiritual'],
  ['literary', 'Literary'],
  ['children', 'Children'],
  ['self', 'Self-development'],
];

const ARANGANODU_URL =
  'https://www.zerodegreepublishing.com/products/aranganodu-pozhudhugal-%E0%AE%85%E0%AE%B0%E0%AE%99%E0%AF%8D%E0%AE%95%E0%AE%A9%E0%AF%8B%E0%AE%9F%E0%AF%81-%E0%AE%AA%E0%AF%8A%E0%AE%B4%E0%AF%81%E0%AE%A4%E0%AF%81%E0%AE%95%E0%AE%B3%E0%AF%8D-ramya-vasudevan-%E0%AE%B0%E0%AE%AE%E0%AF%8D%E0%AE%AF%E0%AE%BE-%E0%AE%B5%E0%AE%BE%E0%AE%9A%E0%AF%81%E0%AE%A4%E0%AF%87%E0%AE%B5%E0%AE%A9%E0%AF%8D';

const BOOKS = [
  {
    cover: 'lalitha', categories: ['spiritual'], meta: 'Sakta theology / exegesis',
    title: 'Lalitha Sahasranamam Vilakka Urai', tamil: 'லலிதா சஹஸ்ரநாமம் விளக்க உரை',
    text: 'Suriyan Pathippagam. The dossier documents Parts 1 & 2; current bookseller listings also show a Part 3.',
    link: { href: 'https://routemybook.com/products_details/lalitha-sahasranamam-vilakka-urai-part-1-1-16592', label: 'Part 1 ↗' },
  },
  {
    cover: 'yogi', categories: ['spiritual'], meta: 'Spiritual biography',
    title: 'Biography of Yogi Ramsuratkumar', tamil: 'யோகி ராம்சுரத்குமார்',
    text: 'Documented in research profiles and Dinamalar; the work is accompanied by public lecture / satsang activity.',
  },
  {
    cover: 'alt-control-create', categories: ['self'], meta: 'Self-development / applied psychology',
    title: 'Alt, Control = Create',
    text: 'A self-development work using computing-key metaphors for mindset, self-mastery and emotional regulation.',
  },
  {
    id: 'aranganodu', cover: 'aranganodu', categories: ['literary', 'spiritual'], meta: 'Tamil literature / spirituality / Srirangam',
    title: 'Aranganodu Pozhudhugal', tamil: 'அரங்கனோடு பொழுதுகள்',
    text: 'A book rooted in Srirangam, temple memory and lived devotion; Zero Degree Publishing lists Ramya Vasudevan as author under the Ezhuthu Pirasuram imprint.',
    link: { href: ARANGANODU_URL, label: 'Publisher ↗' },
  },
  {
    id: 'avalum-naanum', cover: 'avalum-naanum', categories: ['literary', 'spiritual'], meta: 'Tamil literary / spiritual work',
    title: 'Avalum Naanum — Parts I & II', tamil: 'அவளும் நானும்',
    text: 'Yaavarum lists the work as a two-part bundle; a February 2026 Shruti TV Literature event covers its launch.',
    link: { href: 'https://yaavarum.com/products/avalumnaanumbundle', label: 'Publisher ↗' },
  },
  {
    id: 'suki', cover: 'suki', categories: ['children'], meta: 'Children’s literature',
    title: 'Suki', tamil: 'சுகி',
    text: 'Zero Degree Publishing lists the 2026 children’s book under the Kamarkat imprint; the dossier records 108 pages and ISBN 9789395731089.',
    link: { href: 'https://www.zerodegreepublishing.com/products/suki', label: 'Publisher ↗' },
  },
];

export default function Books() {
  usePageMeta({
    title: 'Books — Ramya Vasudevan',
    description: 'Books and serialized writing by Ramya Vasudevan.',
  });
  const [filter, setFilter] = useState('all');

  return (
    <>
      <PageHero
        eyebrow="Books · columns · authored work"
        title={<>A separate shelf for <em>her own writing.</em></>}
        lede="The books page distinguishes authored titles from narrated works by other writers — an important editorial choice for a storyteller whose audio archive is much larger than her bibliography."
        actions={<><Link className="button button-primary" to="/media">See book-launch video</Link><Link className="button" to="/sources">Check source notes</Link></>}
        note="Illustrated title cards are used as visual identifiers; publisher editions may use different cover artwork."
        image="/assets/images/pastel-bookstore-author-talk.webp"
        imageAlt="Painterly portrait of Ramya Vasudevan"
      />

      <section className="section shell">
        <div className="section-head">
          <div><p className="section-kicker">Bibliography</p><h2>Books documented in the dossier.</h2></div>
          <p>Filter by domain. Where an official or retailer page was verified, a source link is provided.</p>
        </div>
        <div className="filter-bar">
          {FILTERS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={filter === key ? 'filter-btn active' : 'filter-btn'}
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="books-grid">
          {BOOKS.map((book) => {
            const hidden = filter !== 'all' && !book.categories.includes(filter);
            return (
              <Reveal as="article" key={book.title} id={book.id} className={hidden ? 'book hidden' : 'book'}>
                <img src={`/assets/book-covers/${book.cover}.svg`} alt={`Illustrated title card for ${book.title}`} />
                <div>
                  <div className="meta">{book.meta}</div>
                  <h3>{book.title}</h3>
                  {book.tamil && <div className="tamil-title" lang="ta">{book.tamil}</div>}
                  <p>{book.text}</p>
                  <div className="links">
                    {book.link
                      ? <ExtLink className="chip" href={book.link.href}>{book.link.label}</ExtLink>
                      : <span className="chip">Dossier-documented</span>}
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      <section className="section shell">
        <div className="split">
          <div>
            <p className="section-kicker">Serialized writing</p>
            <h2><i>Endrendrum Anbudan</i> / என்றென்றும் அன்புடன்</h2>
            <p className="lede">The research dossier recommends treating this as an ongoing article / column series rather than assuming it is a standalone book.</p>
            <p>It began publicly in August 2025 and continued into 2026 with pieces on focus, happiness, anger, fear, responsibility and learning. The site therefore gives it its own “writing in progress” area instead of squeezing it into the bookshelf.</p>
            <div className="actions"><ExtLink className="button button-teal" href="https://daily.navinavirutcham.in/?p=30056">Read the first instalment ↗</ExtLink><ExtLink className="button" href="https://m.dinakaran.com/article/News_Detail/10156247">2026 example ↗</ExtLink></div>
          </div>
          <aside className="paper-note">
            <h3>Research note</h3>
            <p>A public Tamil author page lists <i>Endrendrum Anbudan</i> as a 2026 book, but the dossier preserves the more cautious classification because the directly verified evidence supports an ongoing series. That distinction is retained here.</p>
          </aside>
        </div>
      </section>

      <section className="quote-band">
        <div className="shell quote-card">
          <blockquote>“When I read a book, I want to share it with someone.”</blockquote>
          <div className="tamil" lang="ta">“நான் எந்த புத்தகத்தை வாசிச்சாலும் இதை யார்கிட்டயாவது பகிர்ந்துக்கணும்ங்கிறது எனக்கு ரொம்ப ஆசையா இருக்கும்.”</div>
          <cite>English rendering from a long-form interview · around 00:54</cite>
        </div>
      </section>
    </>
  );
}
