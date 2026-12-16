import { Link } from 'react-router-dom';
import PageHero from '../components/PageHero.jsx';
import usePageMeta from '../hooks/usePageMeta.js';

const TIMELINE = [
  ['Early career', 'Media & teaching', 'Public institutional profiles say she began with Doordarshan, taught at her alma mater, and created / headed an Events Management department at Loyola College.'],
  ['Later', 'Consulting, training & mentoring', 'Her experience spans corporate and educational consulting, BTL / ATL activity strategy, product launches, conferences, workshops, concerts, short-film and documentary work, creative advertising, media-presentation training and mentoring.'],
  ['Enterprise', 'We Entertainments & Vivikta / Viviktha Naturals', 'Institutional profiles identify her as founder of We Entertainments and Viviktha Naturals; the supplied profiles use the spelling Vivikta. The latter is described around bee nurturing, honey and non-chemical personal-care traditions.'],
  ['2019 →', 'Under the Tree', 'An informal school-friends WhatsApp narration becomes the defining long-running audio-storytelling project.'],
  ['2025–26', 'Authorship expands', <>New books, children’s writing and the <i>Endrendrum Anbudan</i> periodical series broaden the public profile beyond narration.</>],
  ['2026', 'Corporate storytelling & programme work', 'Her public professional profile describes her as a corporate storyteller and strategic program manager and lists experience with IITM Pravartak Technologies Foundation; the dossier treats this as self-reported profile data.'],
];

export default function About() {
  usePageMeta({
    title: 'About — Ramya Vasudevan',
    description: 'Biography, education and professional chronology of Ramya Vasudevan.',
  });

  return (
    <>
      <PageHero
        eyebrow="Biography · learning · professional life"
        title={<>A reader first. <em>Then a voice.</em></>}
        lede="Her public profile crosses literature, teaching, events, communications, entrepreneurship and strategic programme work. The site keeps that breadth visible instead of compressing it into a single job title."
        actions={<><Link className="button button-primary" to="/under-the-tree">How Under the Tree began</Link><Link className="button" to="/impact">Awards & impact</Link></>}
        note="Professional details follow documented public sources and the research dossier, with disputed points phrased conservatively."
        image="/assets/images/pastel-portrait-in-a-cozy-study.webp"
        imageAlt="Painterly portrait of Ramya Vasudevan"
      />

      <section className="section shell">
        <div className="split">
          <div>
            <p className="section-kicker">Early reading</p>
            <h2>From colourful comics to a wider literary sea.</h2>
            <p className="lede">Her reading memory starts with Tinkle / Poonthalir, Amar Chitra Katha, Chacha Chaudhary, Chandamama and Champak, then moves through Balakumaran, Sujatha, Sivasankari and into a broader Tamil literary repertoire.</p>
            <p>In a long-form interview, she describes Balakumaran as a turning point and later names La Sa Ra, Thi. Janakiraman, Vannadhasan, Vannanilavan, Jeyamohan, Puthumaipithan, Dilip Kumar, Prabanjan and others as part of a widening reading journey.</p>
          </div>
          <aside className="paper-note">
            <h3>Education</h3>
            <ul>
              <li><b>1997–2000:</b> B.Sc. Physics, Holy Cross College, Tiruchirappalli.</li>
              <li><b>Early 2000s:</b> postgraduate Visual Communication / PGDVC at Loyola College, Chennai; the public professional profile lists 2002–2003.</li>
            </ul>
          </aside>
        </div>
      </section>

      <section className="section shell">
        <div className="section-head">
          <div><p className="section-kicker">Chronology</p><h2>A working life that keeps changing shape.</h2></div>
          <p>These milestones deliberately separate documented institutional roles from self-reported current-profile information.</p>
        </div>
        <div className="timeline">
          {TIMELINE.map(([time, heading, body]) => (
            <div className="timeline-item" key={heading}>
              <time>{time}</time>
              <div className="timeline-body"><h3>{heading}</h3><p>{body}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section className="section shell">
        <div className="split">
          <div className="paint-frame"><img src="/assets/images/pastel-study-with-sherlock-holmes.webp" alt="Painterly reading-room image" /></div>
          <div>
            <p className="section-kicker">Reading philosophy</p>
            <h2>Stories are not summaries; they are invitations back to books.</h2>
            <p className="lede">Her interviews repeatedly return to the idea that narration should preserve the emotional weight of a story while still encouraging the listener to seek out the original book.</p>
            <p>That is why authors and source texts remain visible throughout the site: book spines, reading tables, publisher links and credits stay visible rather than disappearing behind a personal-brand biography.</p>
          </div>
        </div>
      </section>
    </>
  );
}
