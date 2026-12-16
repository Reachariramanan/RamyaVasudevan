import { Link } from 'react-router-dom';
import PageHero from '../components/PageHero.jsx';
import usePageMeta from '../hooks/usePageMeta.js';

const RECOGNITION = [
  ['2022', 'Siruvani Vasagar Maiyam — special appreciation', 'At the Nanjil Nadan Award 2022 event, she was announced for special appreciation as a storyteller of 1,000+ stories. The dossier warns not to mislabel this as the main Nanjil Nadan Award.'],
  ['Jul 2025', 'Sevalaya — chief guest & memento', 'She inaugurated the Digital Audio Library at Kasuva; Sevalaya records a memento. This is an institutional honour, not a competitive award.'],
  ['Nov 2025', 'Paavai Awards ’25 — Tamil storytelling recognition', 'Paavai Educational Institutions lists her among Tamil Literary Honorary awardees for Tamil storytelling; her public post names the recognition “Tamizh Kathai Solli Viruthu”.'],
];

export default function Impact() {
  usePageMeta({
    title: 'Impact & Recognition — Ramya Vasudevan',
    description: 'Libraries, education, social impact and awards connected to Ramya Vasudevan.',
  });

  return (
    <>
      <PageHero
        eyebrow="Libraries · education · recognition"
        title={<>A voice that <em>travels beyond the feed.</em></>}
        lede="The strongest social-impact thread in the research is access: audio stories placed in libraries and schools, children’s education conversations, and large-scale free donation of the archive."
        actions={<><Link className="button button-primary" to="/gallery">See event imagery</Link><Link className="button" to="/sources">Verify sources</Link></>}
        note="Recognitions are presented by their documented form — appreciation, institutional honour and competitive award are kept distinct."
        image="/assets/images/pastel-lecture-at-the-podium.webp"
        imageAlt="Painterly portrait of Ramya Vasudevan"
      />

      <section className="section shell">
        <div className="section-head">
          <div><p className="section-kicker">Libraries & access</p><h2>Stories placed where people can simply listen.</h2></div>
          <p>Institution names vary by source and date, so this page presents them as multiple reported access points rather than a single definitive pair.</p>
        </div>
        <div className="card-grid">
          <article className="card"><span className="tag">Public libraries</span><h3>Chennai / Tamil Nadu repositories</h3><p>Public profiles and institutional reports document 900+ Tamil short-story recordings placed in public institutions, with references to Anna Centenary Library, Ashok Nagar Library and Connemara Public Library across different sources.</p></article>
          <article className="card"><span className="tag">Sevalaya · Jul 2025</span><h3>2,500-story Digital Audio Library</h3><p>Sevalaya reports that she inaugurated a Digital Audio Library at Kasuva and donated the complete 2,500-story collection free of cost, with more than 2,400 potential beneficiaries.</p></article>
          <article className="card"><span className="tag">Accessibility</span><h3>For people who cannot easily read</h3><p>Profiles mention children, older adults, people with limited time and visually impaired listeners among the audiences who benefit from audio storytelling.</p></article>
        </div>
      </section>

      <section className="section shell">
        <div className="section-head">
          <div><p className="section-kicker">Recognition</p><h2>Three different kinds of honour.</h2></div>
          <p>Labels matter: appreciation, chief-guest honour and literary award are not the same thing.</p>
        </div>
        <div className="timeline">
          {RECOGNITION.map(([time, heading, body]) => (
            <div className="timeline-item" key={heading}>
              <time>{time}</time>
              <div className="timeline-body"><h3>{heading}</h3><p>{body}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section className="quote-band">
        <div className="shell quote-card">
          <blockquote>“Everyone loves stories. When we listen, our imagination expands.”</blockquote>
          <cite>Sevalaya’s 2025 Digital Audio Library report paraphrases the larger educational idea: listening can lead back to reading and storytelling.</cite>
        </div>
      </section>

      <section className="section shell">
        <div className="split">
          <div>
            <p className="section-kicker">Education</p>
            <h2>From narration to learning design.</h2>
            <p className="lede">Asha Chennai’s July 2022 meeting minutes record her exploring opportunities in children’s education, particularly retelling stories in Tamil.</p>
            <p>The wider dossier also documents workshops, teaching, mentoring, media-presentation training and classroom / corporate communication work — useful context for a website that presents education as an active practice rather than a side note.</p>
          </div>
          <aside className="paper-note">
            <h3>For schools & libraries</h3>
            <p>The documented work already connects storytelling with children’s education, library access and listening-based learning — a natural foundation for workshops, curated audio and reading-promotion programmes.</p>
          </aside>
        </div>
      </section>
    </>
  );
}
