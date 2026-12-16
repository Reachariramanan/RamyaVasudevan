import { Link } from 'react-router-dom';
import PageHero from '../components/PageHero.jsx';
import Reveal from '../components/Reveal.jsx';
import { ExtLink, APPLE_PODCASTS, UNDER_THE_TREE } from '../components/ExtLink.jsx';
import usePageMeta from '../hooks/usePageMeta.js';

const WEEK = [
  ['Monday', 'Self-development & resilience'],
  ['Tuesday', 'Advaita, Ramana Maharshi & self-inquiry'],
  ['Wednesday', 'Applied self-development & problem-solving'],
  ['Thursday', 'Epic literature, Rama, Ramayana & dharma'],
  ['Friday', 'Psychological / value-centred Tamil fiction'],
  ['Saturday', 'Global literature and Tamil summaries of English non-fiction'],
  ['Sunday', 'Sakta exegesis, Lalitha Sahasranamam & Goddess traditions'],
];

export default function UnderTheTree() {
  usePageMeta({
    title: 'Under the Tree — Ramya Vasudevan',
    description: 'Under the Tree storytelling project, workflow, themes and listening links.',
  });

  return (
    <>
      <PageHero
        eyebrow="2019 → today · audio storytelling"
        title={<>Under the Tree: <em>a daily listening habit.</em></>}
        lede="What began as a story shared to school friends grew into a recurring audio practice spanning Tamil short fiction, spiritual and epic traditions, self-development, global non-fiction, temples, children’s stories and more."
        actions={<><ExtLink className="button button-primary" href={UNDER_THE_TREE}>Visit the official site ↗</ExtLink><ExtLink className="button" href={APPLE_PODCASTS}>Open Apple Podcasts ↗</ExtLink></>}
        note="External links open the official Under the Tree site and current podcast listing."
        image="/assets/images/cozy-pastel-study-with-radha-krishna-art.webp"
        imageAlt="Painterly portrait of Ramya Vasudevan"
      />

      <section className="section shell">
        <Reveal className="stat-strip">
          <div className="stat"><strong>2019</strong><span>informal story-sharing begins</span></div>
          <div className="stat"><strong>2,500+</strong><span>audio stories reported donated to Sevalaya in July 2025</span></div>
          <div className="stat"><strong>2k+</strong><span>episodes indexed on podcast platforms in 2026; not identical to the full corpus</span></div>
          <div className="stat"><strong>Daily</strong><span>Apple Podcasts currently describes the show as updated daily</span></div>
        </Reveal>
      </section>

      <section className="section shell">
        <div className="section-head">
          <div><p className="section-kicker">How it works</p><h2>A reading-to-audio ritual.</h2></div>
          <p>The dossier describes a disciplined practice: read widely, make notes, verify difficult points, condense, narrate, distribute — then archive carefully to avoid repetition.</p>
        </div>
        <div className="card-grid">
          <article className="card"><span className="tag">Read</span><h3>Across several shelves</h3><p>Tamil literary fiction, spiritual texts, epic literature, applied self-development, English non-fiction, temple traditions and children’s material.</p></article>
          <article className="card"><span className="tag">Shape</span><h3>10–20 minute listening</h3><p>Sources describe material being condensed into approachable audio segments, often prepared for morning delivery.</p></article>
          <article className="card"><span className="tag">Share</span><h3>Multi-platform circulation</h3><p>WhatsApp, Telegram, podcast platforms, Facebook and YouTube have all been part of the distribution ecosystem.</p></article>
        </div>
      </section>

      <section className="section shell">
        <p className="section-kicker">Weekly architecture</p>
        <h2>Seven days, seven tonal doors.</h2>
        <div className="week-grid">
          {WEEK.map(([day, theme]) => (
            <div className="day" key={day}><b>{day}</b><small>{theme}</small></div>
          ))}
        </div>
      </section>

      <section className="quote-band">
        <div className="shell quote-card">
          <blockquote>“For many people, my voice is more familiar than my face.”</blockquote>
          <div className="tamil" lang="ta">“என் முகம் தெரியறதை விட என்னோட குரல் நிறைய பேருக்கு ரொம்ப பரிச்சயமான ஒரு குரலா இருக்கு.”</div>
          <cite>English rendering from a long-form interview · around 09:43</cite>
        </div>
      </section>

      <section className="section shell">
        <div className="section-head">
          <div><p className="section-kicker">Series & strands</p><h2>What listeners can encounter.</h2></div>
          <p>This is a representative map of documented strands rather than an exhaustive episode index.</p>
        </div>
        <div className="card-grid">
          <article className="card"><span className="tag">Tamil literature</span><h3>Author-centred storytelling</h3><p>Balakumaran, Sujatha, Sivasankari, La Sa Ra, Thi. Janakiraman, Vannadhasan, Vannanilavan, Ku. Pa. Rajagopalan, Puthumaipithan, Dilip Kumar, Prabanjan, Jeyamohan and others appear across the documented repertoire.</p></article>
          <article className="card"><span className="tag">Children</span><h3>Under the Tree Kutties</h3><p>Panchatantra-type material and serialized children’s literature such as Jeyamohan’s <i>Pani Manithan</i>, alongside later children’s authorship.</p></article>
          <article className="card"><span className="tag">Spiritual</span><h3>Long-form devotional series</h3><p>Lalitha Sahasranamam, Ramana Maharshi and Aksharamanamalai, Ramayana-related material, Yogi Ramsuratkumar, Bhagavatham, Temples of India / Divyadesam and Kurukshetra.</p></article>
        </div>
      </section>

      <section className="section shell">
        <div className="split">
          <div>
            <p className="section-kicker">Access & model</p>
            <h2>Ad-free in spirit, donation-supported in practice.</h2>
            <p className="lede">The research distinguishes between platform advertising and voluntary support. Profiles emphasize her reluctance to interrupt stories with ads; the official site now maintains a donation page to support maintenance, reach and operating costs.</p>
            <div className="actions"><ExtLink className="button button-teal" href="https://underthetree.me/donate-now/">Official donation page ↗</ExtLink><Link className="button" to="/impact">Libraries & social impact</Link></div>
          </div>
          <aside className="paper-note">
            <h3>Metric note</h3>
            <p>8,000+ audience, 2.8 lakh streams, 200,000+ reach, 2,500+ donated stories and 2k+ podcast episodes are different measures from different dates. They are kept as separate, dated measures rather than combined into one total.</p>
          </aside>
        </div>
      </section>
    </>
  );
}
