import { Link } from 'react-router-dom';
import PageHero from '../components/PageHero.jsx';
import { ExtLink, LINKEDIN, UNDER_THE_TREE } from '../components/ExtLink.jsx';
import usePageMeta from '../hooks/usePageMeta.js';

export default function Contact() {
  usePageMeta({
    title: 'Contact — Ramya Vasudevan',
    description: 'Public contact and collaboration routes for storyteller and author Ramya Vasudevan.',
  });

  return (
    <>
      <PageHero
        eyebrow="Talks · storytelling · books · collaborations"
        title={<>Continue the <em>conversation.</em></>}
        lede="For storytelling sessions, literary conversations, education initiatives, speaking engagements and professional collaborations, use Ramya’s public channels below."
        actions={<><ExtLink className="button button-primary" href={LINKEDIN}>Connect on LinkedIn ↗</ExtLink><ExtLink className="button" href={UNDER_THE_TREE}>Visit Under the Tree ↗</ExtLink></>}
        image="/assets/images/pastel-rooftop-conversation-beside-frangipani.webp"
        imageAlt="Painterly conversation scene"
      />

      <section className="section shell">
        <div className="card-grid">
          <article className="card"><span className="tag">Speaking & storytelling</span><h3>Invite Ramya</h3><p>For literary events, storytelling sessions, panels, lectures and public conversations, connect through her public professional profile.</p><ExtLink className="arrow" href={LINKEDIN}>Professional profile ↗</ExtLink></article>
          <article className="card"><span className="tag">Under the Tree</span><h3>Listen, subscribe & support</h3><p>Explore the storytelling project, current episodes, background and support options through the official Under the Tree website.</p><ExtLink className="arrow" href={UNDER_THE_TREE}>Under the Tree ↗</ExtLink></article>
          <article className="card"><span className="tag">Books</span><h3>Publishing & author events</h3><p>Publisher links and verified book pages are collected with each title on the Books page.</p><Link className="arrow" to="/books">Explore the books ↗</Link></article>
        </div>
      </section>

      <section className="quote-band">
        <div className="shell quote-card">
          <blockquote>Stories begin in books, but they become relationships when they are shared.</blockquote>
          <cite>A guiding idea across Ramya’s work in narration, teaching and public conversation.</cite>
        </div>
      </section>
    </>
  );
}
