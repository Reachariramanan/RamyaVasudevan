import { Link } from 'react-router-dom';
import Reveal from '../components/Reveal.jsx';
import LatestCarousel from '../components/LatestCarousel.jsx';
import { GalleryItem } from '../components/Lightbox.jsx';
import { ExtLink, APPLE_PODCASTS } from '../components/ExtLink.jsx';
import usePageMeta from '../hooks/usePageMeta.js';

const BOOKS = [
  { id: 'aranganodu', title: 'Aranganodu Pozhudhugal', label: 'Aranganodu Pozhudhugal', cover: 'aranganodu', meta: 'Literature · spirituality · Srirangam' },
  { id: 'avalum-naanum', title: 'Avalum Naanum', label: 'Avalum Naanum', cover: 'avalum-naanum', meta: 'Two-part Tamil literary work' },
  { id: 'suki', title: 'Suki', label: 'Suki · சுகி', cover: 'suki', meta: 'Children’s literature · 2026' },
];

export default function Home() {
  usePageMeta({
    title: 'Ramya Vasudevan — Storyteller, Author & Under the Tree',
    description:
      'Ramya Vasudevan is a Tamil storyteller, author and digital literary curator, best known for Under the Tree — an audio storytelling practice spanning Tamil literature, spirituality, children’s stories and books.',
    bodyClass: 'home-page',
  });

  return (
    <>
      <section className="page-hero home-hero" aria-labelledby="home-title">
        <div className="shell hero-grid home-hero-grid">
          <Reveal className="home-hero-copy">
            <p className="eyebrow">Tamil storyteller · Author · Founder, Under the Tree</p>
            <h1 id="home-title">Stories read deeply. <em>Told aloud.</em> Carried forward.</h1>
            <p className="lede">Ramya Vasudevan is a Chennai-based storyteller and author whose work moves between Tamil literature, spirituality, children’s storytelling, books, classrooms and public conversations. Through <strong>Under the Tree</strong>, she has built a sustained audio practice that brings stories and ideas from the page into everyday listening.</p>
            <div className="actions home-actions">
              <Link className="button button-primary" to="/under-the-tree">Discover Under the Tree</Link>
              <Link className="button" to="/books">Explore her books</Link>
            </div>
            <div className="home-listen-link">
              <span aria-hidden="true">▶</span>
              <ExtLink href={APPLE_PODCASTS}>Listen to the podcast on Apple Podcasts ↗</ExtLink>
            </div>
          </Reveal>

          <Reveal as="figure" className="home-portrait-wrap">
            <div className="paint-frame home-portrait">
              <span className="tape a" aria-hidden="true"></span><span className="tape b" aria-hidden="true"></span>
              <img src="/assets/images/ramya-vasudevan-storyteller-author.webp" width="1145" height="1374" fetchPriority="high" alt="Painterly portrait of Ramya Vasudevan reading beside a studio microphone" />
            </div>
            <figcaption><strong>Writer. Reader. Storyteller.</strong><span>Books become voice; voice leads listeners back to books.</span></figcaption>
          </Reveal>
        </div>
      </section>

      <LatestCarousel />

      <section className="identity-strip" aria-label="Ramya Vasudevan at a glance">
        <div className="shell identity-grid">
          <div><span className="identity-mark">2019</span><p>Under the Tree begins as a recurring story-sharing practice.</p></div>
          <div><span className="identity-mark">2,500+</span><p>audio stories donated to Sevalaya’s Digital Audio Library in 2025.</p></div>
          <div><span className="identity-mark">Books</span><p>spiritual writing, literary work, self-development and children’s literature.</p></div>
          <div><span className="identity-mark">Daily</span><p>Apple Podcasts lists Under the Tree as an actively updated Tamil storytelling feed.</p></div>
        </div>
      </section>

      <section className="section shell" aria-labelledby="work-title">
        <div className="section-head">
          <div><p className="section-kicker">Her work</p><h2 id="work-title">One practice, many forms.</h2></div>
          <p>Reading is the starting point. Narration, writing, teaching, archives and public dialogue are the different ways the work travels.</p>
        </div>
        <div className="card-grid home-pillar-grid">
          <Reveal as="article" className="card">
            <span className="tag">01 · Storytelling</span>
            <h3>Under the Tree</h3>
            <p>Tamil short fiction, spiritual texts, epic literature, self-development, translated ideas, temple traditions and stories for children — shaped for listening.</p>
            <Link className="arrow" to="/under-the-tree">Enter the audio world ↗</Link>
          </Reveal>
          <Reveal as="article" className="card">
            <span className="tag">02 · Authorship</span>
            <h3>Books & essays</h3>
            <p>From Lalitha Sahasranamam commentary and spiritual biography to literary writing, self-development, Srirangam reflections and children’s fiction.</p>
            <Link className="arrow" to="/books">Visit the bookshelf ↗</Link>
          </Reveal>
          <Reveal as="article" className="card">
            <span className="tag">03 · Education</span>
            <h3>Stories that teach</h3>
            <p>Teaching, workshops, mentoring and children’s education sit alongside her storytelling — with audio also used to widen access to reading.</p>
            <Link className="arrow" to="/impact">See education & impact ↗</Link>
          </Reveal>
        </div>
      </section>

      <section className="feature-band">
        <div className="shell feature-split">
          <Reveal className="feature-image">
            <img src="/assets/images/pastel-storyteller-at-the-studio-microphone.webp" width="1200" height="750" loading="lazy" alt="Painterly scene of a storyteller recording at a microphone" />
            <span className="feature-label">Under the Tree · story as daily practice</span>
          </Reveal>
          <Reveal className="feature-copy">
            <p className="section-kicker">The voice behind the archive</p>
            <h2>A story a day became a living library.</h2>
            <p>What began in a school-friends WhatsApp group grew into a multi-platform storytelling archive. Ramya reads widely, makes notes, checks difficult references, condenses material for audio and records in a conversational style designed to preserve the emotional pull of the original.</p>
            <p>Her repertoire stretches from Tamil masters and contemporary writers to Ramayana, Lalitha Sahasranamam, Ramana Maharshi, temples, children’s stories and global non-fiction.</p>
            <div className="actions"><Link className="button button-teal" to="/under-the-tree">How Under the Tree works</Link><Link className="text-link" to="/media">Listen & watch ↗</Link></div>
          </Reveal>
        </div>
      </section>

      <section className="quote-band">
        <Reveal className="shell quote-card">
          <blockquote>“There is no friend quite like a book — it keeps giving.”</blockquote>
          <div className="tamil" lang="ta">“புத்தகம் மாதிரி ஒரு நல்ல நண்பனே கிடையாது… நமக்கு கொடுத்துக்கிட்டே இருக்கும்.”</div>
          <cite>Ramya Vasudevan · from a long-form interview on reading and storytelling</cite>
        </Reveal>
      </section>

      <section className="section shell" aria-labelledby="books-preview-title">
        <div className="section-head">
          <div><p className="section-kicker">On the page</p><h2 id="books-preview-title">Books written by Ramya.</h2></div>
          <p>Her bibliography crosses spirituality, literary reflection, self-development and children’s writing.</p>
        </div>
        <div className="home-book-row">
          {BOOKS.map((book) => (
            <Reveal as={Link} key={book.id} className="book-preview" to={`/books#${book.id}`} aria-label={`Read about ${book.title}`}>
              <img src={`/assets/book-covers/${book.cover}.svg`} loading="lazy" alt={`Illustrated title card for ${book.title}`} />
              <span><b>{book.label}</b><small>{book.meta}</small></span>
            </Reveal>
          ))}
        </div>
        <div className="actions centered-actions"><Link className="button button-primary" to="/books">See all books & writing</Link></div>
      </section>

      <section className="impact-home">
        <div className="shell impact-home-grid">
          <Reveal className="impact-home-copy">
            <p className="section-kicker">Stories in public life</p>
            <h2>From headphones to libraries and classrooms.</h2>
            <p>Her recordings have travelled beyond podcast feeds into public-library and school settings. In July 2025, Sevalaya opened a Digital Audio Library with 2,500 stories donated by Ramya, intended for students, teachers, elders and other listeners.</p>
            <div className="actions"><Link className="button button-teal" to="/impact">Explore impact & recognition</Link></div>
          </Reveal>
          <Reveal className="impact-note">
            <span className="impact-big">2,500</span>
            <strong>audio stories</strong>
            <p>donated free of cost to Sevalaya’s Digital Audio Library at Kasuva.</p>
          </Reveal>
        </div>
      </section>

      <section className="section shell" aria-labelledby="gallery-title">
        <div className="section-head">
          <div><p className="section-kicker">Visual journal</p><h2 id="gallery-title">Books, microphones, rooms and conversations.</h2></div>
          <p>A painterly gallery follows the many environments in which reading and storytelling take shape.</p>
        </div>
        <div className="gallery-grid home-gallery">
          <GalleryItem lazy size="tall" src="/assets/images/pastel-bookstore-author-talk.webp" caption="Books and public conversation" alt="Painterly author talk at a bookstore" label="Books · conversation" />
          <GalleryItem lazy src="/assets/images/cozy-pastel-study-with-radha-krishna-art.webp" caption="Reading and research" alt="Painterly study interior with books" label="Read · research" />
          <GalleryItem lazy src="/assets/images/oil-pastel-speech-at-the-podium.webp" caption="Public speaking and literary talks" alt="Painterly public talk at a podium" label="Speak · share" />
          <GalleryItem lazy size="wide" src="/assets/images/pastel-rooftop-conversation-beside-frangipani.webp" caption="Conversation beyond the formal stage" alt="Painterly rooftop conversation beside flowers" label="Conversation · community" />
        </div>
        <div className="actions"><Link className="button" to="/gallery">Open the gallery</Link></div>
      </section>

      <section className="cta">
        <div className="shell cta-card">
          <div><h2>Begin with a story.</h2><p>Listen to Under the Tree, browse the books, or follow the journey from reading and teaching to a growing audio archive.</p></div>
          <div className="actions"><Link className="button button-primary" to="/under-the-tree">Explore Under the Tree</Link><Link className="button" to="/about">Meet Ramya</Link></div>
        </div>
      </section>
    </>
  );
}
